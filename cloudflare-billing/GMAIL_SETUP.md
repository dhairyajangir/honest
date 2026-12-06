# License email via Gmail

The billing Worker sends license keys with the Gmail API as `hello@beinghonest.here`. There is no Cloudflare Email binding. Leave `DODO_ENV` as `test`. Do not commit the client secret or refresh token.

## One-time

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project (or pick one owned by the Workspace).
2. Enable the **Gmail API** for that project.
3. Open **APIs & Services → OAuth consent screen**. Choose **Internal** (Workspace only) and set the app name to HONEST.
4. Create an **OAuth client ID** of type **Web application**. Add this authorized redirect URI and nothing else you don't need:

   `https://developers.google.com/oauthplayground`

5. Open the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground). Click the gear icon and turn on **Use your own OAuth credentials**. Paste the client ID and client secret.
6. In the scope box, enter `https://www.googleapis.com/auth/gmail.send`. Click **Authorize APIs** and sign in as `hello@beinghonest.here`.
7. Click **Exchange authorization code for tokens**. Copy the **refresh token** (not the short-lived access token).

## Deploy

From `cloudflare-billing/`:

```bash
npx wrangler secret put GMAIL_CLIENT_ID
npx wrangler secret put GMAIL_CLIENT_SECRET
npx wrangler secret put GMAIL_REFRESH_TOKEN
npx wrangler d1 execute honest-billing --remote --file=schema.sql
npx wrangler deploy
```

`schema.sql` is safe to re-run. It creates `license_emails` and `license_resend_attempts` if they are missing.

Buy a test-mode plan with an inbox you can open. One payment sends one email from `HONEST <hello@beinghonest.here>`. A repeated webhook for that license does not send another. `npx wrangler tail` prints `GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, or GMAIL_REFRESH_TOKEN is not set` when a secret is missing. The webhook still returns 200.

Lost keys: [https://beinghonest.here/license.html](https://beinghonest.here/license.html) posts to `POST /api/license/resend`. The reply is the same whether or not that email has a license. Three requests per hour per email and per IP.
