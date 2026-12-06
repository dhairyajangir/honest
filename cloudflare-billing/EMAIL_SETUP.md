# License email

The billing Worker sends the license key with Cloudflare Email Service, from `hello@beinghonest.here` to the checkout email. There is no Gmail OAuth client and no Gmail secret. Leave `DODO_ENV` as `test`.

Workers Free can send only to verified destination addresses. Buyer inboxes need the Workers Paid plan.

## One-time

1. In the Cloudflare dashboard, open **Compute → Email Service → Email Sending → Onboard Domain** and choose `beinghonest.here`. Accept the DNS records Cloudflare adds (bounce MX, SPF, DKIM, and DMARC if you do not already have one). Wait until the domain shows as ready to send.
2. From `cloudflare-billing/`:

```bash
npx wrangler d1 execute honest-billing --remote --file=schema.sql
npx wrangler deploy
```

`schema.sql` is safe to re-run. It creates `license_emails` if that table is missing. The deploy publishes the `EMAIL` binding, which may send only as `hello@beinghonest.here`.

3. Buy a test-mode plan with an inbox you can open. One payment should produce one email. A repeated webhook for that same license must not send another. `npx wrangler tail` prints `Skipping license email: EMAIL binding is not configured.` when the binding is missing, and `Failed to send license email:` when Email Service rejects the message (domain not onboarded yet is the usual cause). The webhook still returns 200.
