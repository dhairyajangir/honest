// License verify and resend routes.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import { clientIp, json, MAX_FORM_BODY_BYTES, readJsonLimited } from '../http.js';
import { redactLicense, sendLicenseEmail } from '../email.js';
import { LICENSE_KEY_RE, normalizeLicenseKey } from '../licenses.js';

const RESEND_MESSAGE = "If a license exists for that email, we've sent it.";

const RESEND_LIMIT = 3;

const RESEND_WINDOW_SEC = 60 * 60;

async function rememberResend(env, license, result) {
  const now = Math.floor(Date.now() / 1000);
  const email = typeof license.email === 'string' ? license.email.trim() : '';
  if (result.sent) {
    await env.DB.prepare(
      `INSERT INTO license_emails (license_key, email, sent_at, last_error, updated_at)
       VALUES (?, ?, ?, NULL, ?)
       ON CONFLICT(license_key) DO UPDATE SET
         email = excluded.email,
         sent_at = excluded.sent_at,
         last_error = NULL,
         updated_at = excluded.updated_at`
    )
      .bind(license.license_key, email, now, now)
      .run();
    return;
  }
  await env.DB.prepare(
    `INSERT INTO license_emails (license_key, email, sent_at, last_error, updated_at)
     VALUES (?, ?, NULL, ?, ?)
     ON CONFLICT(license_key) DO UPDATE SET
       email = excluded.email,
       last_error = excluded.last_error,
       updated_at = excluded.updated_at`
  )
    .bind(license.license_key, email, redactLicense(result.reason, license.license_key), now)
    .run();
}

async function resendIsLimited(env, email, ip) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - RESEND_WINDOW_SEC;
  const buckets = [`email:${email.toLowerCase()}`, `ip:${ip}`];
  for (const bucket of buckets) {
    const row = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM license_resend_attempts WHERE bucket = ? AND created_at > ?'
    )
      .bind(bucket, windowStart)
      .first();
    if (Number(row?.n || 0) >= RESEND_LIMIT) return true;
  }
  for (const bucket of buckets) {
    await env.DB.prepare('INSERT INTO license_resend_attempts (bucket, created_at) VALUES (?, ?)').bind(bucket, now).run();
  }
  await env.DB.prepare('DELETE FROM license_resend_attempts WHERE created_at <= ?').bind(windowStart).run();
  return false;
}

async function handleLicenseResend(request, env) {
  const parsed = await readJsonLimited(request, MAX_FORM_BODY_BYTES);
  if (parsed.tooLarge) return json({ error: 'Request payload is too large' }, 413);
  const body = parsed.body;
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || email.length > 254 || /[\r\n]/.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Valid email is required' }, 400);
  }

  try {
    if (await resendIsLimited(env, email, clientIp(request))) {
      return json({ error: 'Too many requests. Try again in a little while.' }, 429);
    }
  } catch (err) {
    console.error('[billing] License resend rate limit failed. Apply cloudflare-billing/schema.sql.', err?.message || err);
    return json({ message: RESEND_MESSAGE });
  }

  try {
    const found = await env.DB.prepare(
      `SELECT license_key, email, plan, status, monthly_limit FROM licenses WHERE lower(email) = lower(?) AND status = 'active'`
    )
      .bind(email)
      .all();
    for (const row of found?.results || []) {
      const to = typeof row.email === 'string' ? row.email.trim() : '';
      if (!to || to.toLowerCase() !== email.toLowerCase()) continue;
      const result = await sendLicenseEmail(env, row);
      try {
        await rememberResend(env, row, result);
      } catch (err) {
        console.error('[billing] Could not record license resend. Apply cloudflare-billing/schema.sql.', err?.message || err);
      }
    }
  } catch (err) {
    console.error('[billing] License resend failed.', redactLicense(err?.message || err, ''));
  }
  return json({ message: RESEND_MESSAGE });
}

async function handleVerify(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const parsed = await readJsonLimited(request, 4096);
  if (parsed.tooLarge) return json({ valid: false, error: 'Request payload is too large' }, 413);
  const body = parsed.body;
  const key = normalizeLicenseKey(body.licenseKey || auth.replace(/^Bearer\s+/i, ''));
  if (!key) return json({ valid: false, error: 'Missing license key' }, 400);
  if (!LICENSE_KEY_RE.test(key)) return json({ valid: false, error: 'Invalid license key' }, 400);

  const row = await env.DB.prepare(
    'SELECT license_key, plan, status, monthly_limit, used_this_period, period_end FROM licenses WHERE license_key = ?'
  )
    .bind(key)
    .first();

  if (!row) return json({ valid: false, error: 'Invalid license key' }, 404);

  const remaining = Math.max(0, row.monthly_limit - row.used_this_period);
  return json({
    valid: row.status === 'active' && remaining > 0,
    licenseKey: row.license_key,
    plan: row.plan,
    status: row.status,
    used: row.used_this_period,
    limit: row.monthly_limit,
    remaining,
    periodEnd: row.period_end,
  });
}

export {
  RESEND_MESSAGE,
  RESEND_LIMIT,
  RESEND_WINDOW_SEC,
  rememberResend,
  resendIsLimited,
  handleLicenseResend,
  handleVerify,
};
