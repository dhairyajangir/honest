// Site form routes (enterprise, support) and error-log intake/listing.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import { clientIp, json, MAX_FORM_BODY_BYTES, readJsonLimited } from '../http.js';
import { isThrottled } from '../rate-limit.js';
import { escapeHtml, sendGmailMessage } from '../email.js';

async function handleEnterprise(request, env) {
  const parsed = await readJsonLimited(request, MAX_FORM_BODY_BYTES);
  if (parsed.tooLarge) return json({ error: 'Request payload is too large' }, 413);
  if (await isThrottled(env, `enterprise:${clientIp(request)}`, 8)) {
    return json({ error: 'Too many requests. Try again in a little while.' }, 429);
  }
  const body = parsed.body;
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Valid email is required' }, 400);
  }
  const teamSize = String(body.teamSize || '').slice(0, 64);
  const message = String(body.message || '').slice(0, 2000);
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('INSERT INTO enterprise_requests (email, team_size, message, created_at) VALUES (?, ?, ?, ?)')
    .bind(email, teamSize, message, now)
    .run();
  return json({ ok: true, message: 'Request received. We will reach out shortly.' });
}

async function handleSupport(request, env) {
  const parsed = await readJsonLimited(request, MAX_FORM_BODY_BYTES);
  if (parsed.tooLarge) return json({ error: 'Request payload is too large' }, 413);
  if (await isThrottled(env, `support:${clientIp(request)}`, 8)) {
    return json({ error: 'Too many requests. Try again in a little while.' }, 429);
  }
  const body = parsed.body;
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Valid email is required' }, 400);
  }
  const subject = (typeof body.subject === 'string' ? body.subject.trim() : '').slice(0, 140) || 'Support Request';
  const message = (typeof body.message === 'string' ? body.message.trim() : '').slice(0, 2000);
  if (!message) {
    return json({ error: 'Please describe your issue' }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('INSERT INTO enterprise_requests (email, team_size, message, created_at) VALUES (?, ?, ?, ?)')
    .bind(email, `support: ${subject}`.slice(0, 64), message, now)
    .run();

  const forwarded = await sendGmailMessage(env, {
    to: 'hello@beinghonest.here',
    replyTo: email,
    from: 'HONEST Support <hello@beinghonest.here>',
    subject: `[HONEST Support] ${subject}`,
    text: `From: ${email}\nSubject: ${subject}\n\n${message}`,
    html: `<div style="font-family: -apple-system, sans-serif; color: #111;"><p><strong>From:</strong> ${escapeHtml(email)}</p><p><strong>Subject:</strong> ${escapeHtml(subject)}</p><pre style="white-space: pre-wrap; font-family: inherit;">${escapeHtml(message)}</pre></div>`,
  });
  if (!forwarded.sent) console.error('[billing] Failed to forward support email:', forwarded.reason);

  return json({ ok: true, message: 'Message received — we will reply to your email shortly.' });
}

const MAX_ERROR_BODY_BYTES = 32 * 1024;

function redactErrorText(input) {
  return String(input || '')
    .replace(/HONEST-[A-Z0-9-]+/gi, 'HONEST-[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{10,}|gsk_[A-Za-z0-9_-]{8,}|xai-[A-Za-z0-9_-]{8,}|dodo_(?:live|test)_[A-Za-z0-9._-]+|whsec_[A-Za-z0-9+/=_-]+)\b/g, '[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

async function handleErrorReport(request, env) {
  if (await isThrottled(env, `error:${clientIp(request)}`, 30)) {
    return json({ error: 'Too many requests. Try again in a little while.' }, 429);
  }
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_ERROR_BODY_BYTES) {
    return json({ error: 'Error payload too large' }, 413);
  }
  const rawBody = await request.text();
  if (rawBody.length > MAX_ERROR_BODY_BYTES) {
    return json({ error: 'Error payload too large' }, 413);
  }
  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const source = redactErrorText(body?.source || 'unknown').trim().slice(0, 64) || 'unknown';
  const message = redactErrorText(body?.message || '').trim().slice(0, 1000);
  if (!message) {
    return json({ error: 'Error message is required' }, 400);
  }
  const appVersion = String(body?.appVersion || '').trim().slice(0, 32);
  const platform = String(body?.platform || '').trim().slice(0, 32);
  const arch = String(body?.arch || '').trim().slice(0, 32);
  const stack = redactErrorText(body?.stack || '').trim().slice(0, 4000);
  const context = redactErrorText(typeof body?.context === 'string' ? body.context : JSON.stringify(body?.context || '')).slice(0, 1000);
  const now = Math.floor(Date.now() / 1000);

  await env.DB.prepare(
    'INSERT INTO error_logs (app_version, platform, arch, source, message, stack, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(appVersion, platform, arch, source, message, stack, context, now)
    .run();

  return json({ ok: true });
}

async function tokenEquals(presented, expected) {
  const enc = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(presented))),
    crypto.subtle.digest('SHA-256', enc.encode(String(expected))),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function handleErrorList(request, url, env) {
  if (!env.ADMIN_ERRORS_TOKEN) {
    return json({ error: 'Error log endpoint not configured' }, 503);
  }
  const auth = request.headers.get('Authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!(await tokenEquals(token, env.ADMIN_ERRORS_TOKEN))) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit') || 100), 500));
  const { results } = await env.DB.prepare(
    'SELECT id, app_version, platform, arch, source, message, stack, context, created_at FROM error_logs ORDER BY id DESC LIMIT ?'
  )
    .bind(limit)
    .all();
  return json({ count: results?.length || 0, errors: results || [] });
}

export {
  handleEnterprise,
  handleSupport,
  MAX_ERROR_BODY_BYTES,
  redactErrorText,
  handleErrorReport,
  tokenEquals,
  handleErrorList,
};
