# Billing Worker schema & migrations

The billing Worker (`src/index.js`) stores its data in a Cloudflare D1
database. This note records how the schema is managed today and the
convention to use for future changes. It does not change any schema.

## Current state

- `schema.sql` in this directory is the full current schema, written as
  `CREATE TABLE IF NOT EXISTS` statements. It is safe to re-apply, but it
  cannot express changes to a table that already exists (adding, renaming
  or dropping a column, changing a constraint).
- There is no migrations directory and no migration runner. At least one
  table (`webhook_receipts`) is also created by the Worker on first use if
  it is missing, so a fresh database can drift from `schema.sql` if the two
  are not kept in sync.
- Tables: `licenses`, `usage_logs`, `payment_links`, `enterprise_requests`,
  `license_emails`, `license_resend_attempts`, `error_logs`,
  `webhook_receipts`.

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
   `0001_add_licenses_cancelled_at.sql`, containing only the incremental
   change (`ALTER TABLE ...`, `CREATE INDEX ...`). Never edit an applied
   migration; write a new one instead.
2. Make each migration idempotent where SQLite allows it
   (`IF NOT EXISTS` / `IF EXISTS`), and keep it small enough to reason
   about in one review.
3. Update `schema.sql` in the same change so a fresh database created from
   it matches a migrated one.
4. Apply migrations manually against D1 before deploying Worker code that
   depends on them, and note the applied number and date in the pull
   request. Worker code must keep working against the previous schema
   until the migration is applied, or the deploy order must be stated
   explicitly.
5. Renames/drops of the `stripe_*` columns, if ever done, follow the same
   steps plus a Worker change that reads/writes the new names, deployed
   only after the migration has been applied.
