// License email rendering and Gmail delivery (OAuth token cache, MIME building, send/claim bookkeeping).
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function redactLicense(message, licenseKey) {
  let text = String(message || 'send_failed');
  if (licenseKey) text = text.split(String(licenseKey)).join('[redacted]');
  return text.slice(0, 500);
}

function renderLicenseEmail(license, siteUrl) {
  const planLabel = String(license?.plan || 'starter').toUpperCase().trim();
  const limit = Number(license?.monthly_limit || 150);
  const key = String(license?.license_key || '');
  const safeSite = String(siteUrl || 'https://beinghonest.here').replace(/\/$/, '');
  const subject = `Your HONEST ${planLabel} License Key`;
  const text = [
    'Thank you for subscribing to HONEST.',
    '',
    `Your License Key: ${key}`,
    `Plan: ${planLabel} (${limit} AI requests / month)`,
    '',
    'How to activate:',
    `1. Download HONEST for macOS or Windows at ${safeSite}`,
    '2. Open HONEST and paste your license key into the License Key field.',
    '',
    'Keep this email for your records. Need help? Open a GitHub issue at https://github.com/dhairyajangir/honest/issues.',
  ].join('\n');
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #09090b; color: #f4f4f5; padding: 32px 24px; max-width: 560px; margin: 0 auto; border-radius: 12px;">
      <p style="font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #a1a1aa; margin: 0 0 10px;">HONEST LICENSE KEY</p>
      <h1 style="font-size: 24px; margin: 0 0 12px; color: #ffffff;">You're in.</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #d4d4d8; margin: 0 0 20px;">
        Thank you for subscribing to <strong>HONEST ${escapeHtml(planLabel)}</strong> (${escapeHtml(limit)} AI requests / month). Save this license key so you never lose access:
      </p>
      <div style="background: #111318; border: 1px solid #27272a; border-radius: 8px; padding: 16px 20px; text-align: center; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 20px; letter-spacing: 0.08em; color: #ffffff; margin: 0 0 20px;">
        ${escapeHtml(key)}
      </div>
      <p style="font-size: 13px; line-height: 1.6; color: #a1a1aa; margin: 0 0 16px;">
        Download the macOS or Windows app at <a href="${escapeHtml(safeSite)}" style="color: #e5ded1;">${escapeHtml(safeSite)}</a> and paste this key into the License Key field.
      </p>
      <p style="font-size: 12px; color: #71717a; margin: 0;">Questions? Open a <a href="https://github.com/dhairyajangir/honest/issues" style="color: #a1a1aa;">GitHub issue</a>.</p>
    </div>
  `.trim();
  return { subject, text, html };
}

const GMAIL_TOKEN_URL = 'https://oauth2.googleapis.com/token';

const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

const GMAIL_FROM = 'HONEST <hello@beinghonest.here>';

const GMAIL_REPLY_TO = 'hello@beinghonest.here';

const gmailTokenCache = { accessToken: '', expiresAt: 0 };

function resetGmailTokenCache() {
  gmailTokenCache.accessToken = '';
  gmailTokenCache.expiresAt = 0;
}

function gmailSecretsReady(env) {
  return Boolean(env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN);
}

function assertHeaderValue(value, name) {
  const text = String(value ?? '');
  if (/[\r\n]/.test(text)) {
    throw new Error(`Refusing ${name} header: value contains CR or LF`);
  }
  return text;
}

function encodeRfc2047(value) {
  const text = assertHeaderValue(value, 'header');
  if (/^[\t\x20-\x7E]*$/.test(text)) return text;
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `=?UTF-8?B?${btoa(bin)}?=`;
}

function formatFromHeader(from) {
  const raw = assertHeaderValue(from, 'From');
  const match = raw.match(/^(.*)<([^<>]+)>\s*$/);
  if (!match) return encodeRfc2047(raw);
  const name = match[1].trim();
  const addr = assertHeaderValue(match[2].trim(), 'From');
  if (!name) return addr;
  const encodedName = encodeRfc2047(name);
  if (encodedName.startsWith('=?')) return `${encodedName} <${addr}>`;
  if (/[",]/.test(encodedName)) return `"${encodedName.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}" <${addr}>`;
  return `${encodedName} <${addr}>`;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  const size = 0x8000;
  for (let i = 0; i < bytes.length; i += size) {
    bin += String.fromCharCode(...bytes.subarray(i, i + size));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function crlf(text) {
  return String(text ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '\r\n');
}

function buildRawMime({ to, subject, text, html, replyTo = GMAIL_REPLY_TO, from = GMAIL_FROM }) {
  const boundary = `b_${bytesToBase64Url(crypto.getRandomValues(new Uint8Array(18)))}`;
  const headers = [
    `From: ${formatFromHeader(from)}`,
    `To: ${assertHeaderValue(to, 'To')}`,
    `Reply-To: ${assertHeaderValue(replyTo, 'Reply-To')}`,
    `Subject: ${encodeRfc2047(assertHeaderValue(subject, 'Subject'))}`,
    `Date: ${new Date().toUTCString().replace(/GMT$/, '+0000')}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const parts = [
    ['text/plain', text],
    ['text/html', html],
  ].map(([type, body]) =>
    [`--${boundary}`, `Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: 8bit', '', crlf(body)].join('\r\n')
  );
  const raw = `${headers.join('\r\n')}\r\n\r\n${parts.join('\r\n')}\r\n--${boundary}--\r\n`;
  return bytesToBase64Url(new TextEncoder().encode(raw));
}

async function getGmailAccessToken(env) {
  const now = Date.now();
  if (gmailTokenCache.accessToken && gmailTokenCache.expiresAt - 60_000 > now) {
    return gmailTokenCache.accessToken;
  }
  const body = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID,
    client_secret: env.GMAIL_CLIENT_SECRET,
    refresh_token: env.GMAIL_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  });
  const res = await fetch(GMAIL_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    const detail = data.error_description || data.error || `Gmail token exchange failed (${res.status})`;
    throw new Error(String(detail).slice(0, 300));
  }
  const expiresIn = Number(data.expires_in);
  gmailTokenCache.accessToken = data.access_token;
  gmailTokenCache.expiresAt = now + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600) * 1000;
  return gmailTokenCache.accessToken;
}

async function sendGmailMessage(env, { to, subject, text, html, replyTo, from, licenseKey }) {
  if (!gmailSecretsReady(env)) {
    return { sent: false, reason: 'Gmail secrets are not configured' };
  }
  try {
    const raw = buildRawMime({ to, subject, text, html, replyTo, from });
    const token = await getGmailAccessToken(env);
    const res = await fetch(GMAIL_SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) resetGmailTokenCache();
    if (!res.ok) {
      const message = data?.error?.message || data?.error_description || `Gmail send failed (${res.status})`;
      throw new Error(message);
    }
    return { sent: true, messageId: data.id || null };
  } catch (err) {
    return { sent: false, reason: redactLicense(err?.message || err, licenseKey) };
  }
}

async function sendLicenseEmail(env, license) {
  const to = typeof license?.email === 'string' ? license.email.trim() : '';
  if (!to || /[\r\n]/.test(to) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { sent: false, reason: 'missing_customer_email' };
  }
  if (!gmailSecretsReady(env)) {
    return { sent: false, reason: 'Gmail secrets are not configured' };
  }
  const siteUrl = (env.SITE_URL || 'https://beinghonest.here').replace(/\/$/, '');
  const rendered = renderLicenseEmail(license, siteUrl);
  const result = await sendGmailMessage(env, {
    to,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
    replyTo: GMAIL_REPLY_TO,
    from: GMAIL_FROM,
    licenseKey: license?.license_key,
  });
  if (!result.sent) console.error('[billing] Failed to send license email:', result.reason);
  return result;
}

async function recordLicenseEmailError(env, licenseKey, message) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `UPDATE license_emails SET last_error = ?, updated_at = ? WHERE license_key = ? AND sent_at IS NULL`
  )
    .bind(redactLicense(message, licenseKey), now, licenseKey)
    .run();
}

// Claim the row before sending so two webhook deliveries cannot both send.
// A failed send clears the claim (last_error set, sent_at left null) so the next delivery retries.
async function deliverLicenseEmail(env, license) {
  const licenseKey = typeof license?.license_key === 'string' ? license.license_key : '';
  const email = typeof license?.email === 'string' ? license.email.trim() : '';
  if (!licenseKey) return;

  try {
    if (!email || /[\r\n]/.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error('[billing] Skipping license email: checkout email is missing or invalid.');
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT INTO license_emails (license_key, email, sent_at, last_error, updated_at)
       VALUES (?, ?, NULL, NULL, ?)
       ON CONFLICT(license_key) DO NOTHING`
    )
      .bind(licenseKey, email, now)
      .run();

    const row = await env.DB.prepare(
      'SELECT license_key, email, sent_at, last_error, updated_at FROM license_emails WHERE license_key = ?'
    )
      .bind(licenseKey)
      .first();
    if (row?.sent_at) return;

    const staleBefore = now - 120;
    const claim = await env.DB.prepare(
      `UPDATE license_emails
       SET email = ?, updated_at = ?, last_error = 'sending'
       WHERE license_key = ?
         AND sent_at IS NULL
         AND (last_error IS NULL OR last_error != 'sending' OR updated_at < ?)`
    )
      .bind(email, now, licenseKey, staleBefore)
      .run();
    if (!claim.meta?.changes) return;

    if (!gmailSecretsReady(env)) {
      console.error('[billing] Skipping license email: GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, or GMAIL_REFRESH_TOKEN is not set.');
      await recordLicenseEmailError(env, licenseKey, 'Gmail secrets are not configured');
      return;
    }

    const result = await sendLicenseEmail(env, { ...license, email });
    if (result.sent) {
      await env.DB.prepare(
        `UPDATE license_emails SET sent_at = ?, last_error = NULL, email = ?, updated_at = ? WHERE license_key = ?`
      )
        .bind(now, email, now, licenseKey)
        .run();
      return;
    }
    await recordLicenseEmailError(env, licenseKey, result.reason || 'send_failed');
  } catch (err) {
    const reason = redactLicense(err?.message || err, licenseKey);
    console.error('[billing] License email failed.', reason);
    try {
      await recordLicenseEmailError(env, licenseKey, reason);
    } catch (recordErr) {
      console.error(
        '[billing] Could not record license email error. Apply cloudflare-billing/schema.sql.',
        redactLicense(recordErr?.message || recordErr, licenseKey)
      );
    }
  }
}

export {
  escapeHtml,
  redactLicense,
  renderLicenseEmail,
  GMAIL_TOKEN_URL,
  GMAIL_SEND_URL,
  GMAIL_FROM,
  GMAIL_REPLY_TO,
  gmailTokenCache,
  resetGmailTokenCache,
  gmailSecretsReady,
  assertHeaderValue,
  encodeRfc2047,
  formatFromHeader,
  bytesToBase64Url,
  crlf,
  buildRawMime,
  getGmailAccessToken,
  sendGmailMessage,
  sendLicenseEmail,
  recordLicenseEmailError,
  deliverLicenseEmail,
};
