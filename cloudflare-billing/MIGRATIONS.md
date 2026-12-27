# Billing Worker schema & migrations

The billing Worker stores its data in a Cloudflare D1 database. The Worker
code is split by concern under `src/` (`index.js` is only route dispatch
plus the scheduled retention purge; see the header comment there for the
module map). This note records how the schema is managed, the convention
for future changes, and the data-retention policy.

## Current state

- `schema.sql` in this directory is the full current schema, written as
  `CREATE TABLE IF NOT EXISTS` statements. It is safe to re-apply, but it
  cannot express changes to a table that already exists (adding, renaming
  or dropping a column, changing a constraint).
- `migrations/0001_baseline.sql` is the baseline migration: it reproduces
  `schema.sql` statement-for-statement, so applying it to the existing
  production database is a no-op for the tables and only starts D1
  migration tracking; applying it to a fresh database creates the full
  current schema. `wrangler.jsonc` points `migrations_dir` at
  `migrations/`, so `wrangler d1 migrations apply` picks these files up.
  Until the baseline is applied, nothing changes in production; the first
  future `migrations apply` will run `0001` (a no-op) before any newer
  migration.
- At least one table (`webhook_receipts`) is also created by the Worker on
  first use if it is missing, so a fresh database can drift from
  `schema.sql` if the two are not kept in sync.
- Tables: `licenses`, `usage_logs`, `payment_links`, `enterprise_requests`,
  `license_emails`, `license_resend_attempts`, `error_logs`,
  `webhook_receipts`, `pageviews`.
- `migrations/0002_pageviews.sql` adds the `pageviews` table and its
  indexes. Apply it before deploying Worker code that inserts pageviews.

## The `database_id` in wrangler.jsonc

`wrangler.jsonc` contains the D1 `database_id`. That value is an
identifier, not a secret: it names the database the way a hostname names a
server, and knowing it grants no access — every D1 operation still
requires an authenticated Cloudflare account or API token with permission
on that account. Committing it is the normal Wrangler setup and is what
lets `wrangler deploy` and `wrangler d1 migrations apply` target the right
database without extra flags. Actual secrets (API keys, webhook secrets,
OAuth credentials) are not in this repo; they are Worker secrets set
through Cloudflare. Treat the id as internal configuration rather than
public marketing copy, but it does not need rotation or redaction if it
appears in a diff.

## Retention

- `error_logs`: rows older than 90 days are deleted by the Worker's
  scheduled handler (`src/retention.js`), run daily by the Cron Trigger in
  `wrangler.jsonc` (`17 3 * * *`, UTC). The delete is
  `DELETE FROM error_logs WHERE created_at < cutoff`, so a row exactly at
  the cutoff is kept; `idx_error_logs_created` covers the scan. These rows
  are diagnostic only — nothing reads them except the admin error-list
  route — so the purge cannot affect licensing, metering, or billing. A
  failed purge surfaces as a failed Cron invocation and does not affect
  the fetch routes.
- `pageviews`: cookie-free website analytics rows (path, external
  referrer host, country, region, city, device type). No IP addresses,
  cookies, full User-Agent strings, query parameters, or personal
  identifiers are stored. Rows older than 90 days are deleted by the same
  daily scheduled handler; a row exactly at the cutoff is kept.
  `idx_pageviews_created` covers the scan. Apply
  `migrations/0002_pageviews.sql` before deploying the Worker route that
  writes this table.
- `usage_logs`: deliberately **not** purged. Metering itself uses the
  `licenses.used_this_period` counter, so deleting old rows would not
  change anyone's cap — but `usage_logs` is the only per-call record
  (license, provider, model, time) available for billing disputes, abuse
  review, and provider-cost reconciliation, and no retention period for it
  has been agreed. Purging it needs an explicit owner decision on the
  period (and on whether aggregates should be kept); until then it grows
  by one small row per AI proxy call.
- `webhook_receipts` and `license_resend_attempts` already self-prune
  opportunistically in the request path (receipts older than a day,
  resend attempts outside their rate-limit window), so they need no
  scheduled purge.

## Legacy `stripe_*` column names

`licenses` still has `stripe_customer_id`, `stripe_subscription_id` and
`stripe_session_id`. These are legacy names from before the move to Dodo
Payments; the values stored in them today are Dodo identifiers:

- `stripe_customer_id` — the Dodo customer id from the webhook payload.
- `stripe_subscription_id` — the Dodo subscription id (unique; used to
  find the license for subscription and payment events).
- `stripe_session_id` — the Dodo payment id linked to the subscription,
  when it differs from the subscription id (unique).

Do not rename these columns casually: the Worker queries and updates them
by name, and a rename needs a coordinated Worker + schema change (see the
convention below). New code should treat the names as historical and say
so in a comment where it first touches them.

## Convention for future schema changes

1. Add a numbered file under `cloudflare-billing/migrations/`, e.g.
   `0003_add_licenses_cancelled_at.sql` (the next number after the
   migrations already there), containing only the incremental
   change (`ALTER TABLE ...`, `CREATE INDEX ...`). Never edit an applied
   migration; write a new one instead.
2. Make each migration idempotent where SQLite allows it
   (`IF NOT EXISTS` / `IF EXISTS`), and keep it small enough to reason
   about in one review.
3. Update `schema.sql` in the same change so a fresh database created from
   it matches a migrated one.
4. Apply migrations manually against D1 before deploying Worker code that
   depends on them (`wrangler d1 migrations apply` from this directory),
   and note the applied number and date in the pull request. Worker code
   must keep working against the previous schema until the migration is
   applied, or the deploy order must be stated explicitly.
5. Renames/drops of the `stripe_*` columns, if ever done, follow the same
   steps plus a Worker change that reads/writes the new names, deployed
   only after the migration has been applied.
