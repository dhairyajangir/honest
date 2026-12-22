// No Access-Control-Allow-Origin here: the non-site routes (webhook,
// license verify, AI proxy, error intake) are called server-to-server or
// from the Electron main process, neither of which needs CORS. Browser
// pages on beinghonest.here get the allowlisted headers from
// siteCorsHeaders() via applySiteCors(). A wildcard would let any website
// read these responses in a visitor's browser.
const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Pages on beinghonest.here. The Electron app calls /api/license/verify,
// /api/ai/proxy, and /api/errors from the main process, which sends no Origin.
const SITE_ORIGINS = new Set(['https://beinghonest.here', 'https://www.beinghonest.here']);
const SITE_BROWSER_PATHS = new Set([
  '/api/checkout',
  '/api/checkout/session',
  '/api/license/resend',
  '/api/enterprise',
  '/api/support',
]);

function siteCorsHeaders(request) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  const origin = request.headers.get('Origin');
  if (origin && SITE_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

function applySiteCors(response, request) {
  const headers = new Headers(response.headers);
  headers.delete('Access-Control-Allow-Origin');
  for (const [key, value] of Object.entries(siteCorsHeaders(request))) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS, ...CORS_HEADERS },
  });
}

function generateLicenseKey() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    if (i > 0 && i % 4 === 0) out += '-';
    out += chars[bytes[i] % chars.length];
  }
  return `HONEST-${out}`;
}

function getDodoBase(env) {
  return env.DODO_ENV === 'test' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
}

async function dodoRequest(env, method, path, body = null) {
  if (!env.DODO_API_KEY) {
    throw new Error('DODO_API_KEY is not configured');
  }
  const init = {
    method,
    headers: {
      Authorization: `Bearer ${env.DODO_API_KEY}`,
      'Content-Type': 'application/json',
    },
  };
  if (body && method !== 'GET') {
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${getDodoBase(env)}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Dodo Payments error (${res.status})`);
  }
  return data;
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function verifyStandardWebhook(rawBody, headers, secret) {
  if (!secret) return false;
  const whId = headers.get('webhook-id');
  const whTs = headers.get('webhook-timestamp');
  const whSig = headers.get('webhook-signature');
  if (!whId || !whTs || !whSig) return false;

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(whTs));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;

  const rawSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  let keyBytes;
  try {
    keyBytes = base64ToBytes(rawSecret);
  } catch {
    return false;
  }
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const enc = new TextEncoder();
  const mac = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(`${whId}.${whTs}.${rawBody}`));
  const expected = bytesToBase64(new Uint8Array(mac));

  const signatures = whSig.split(' ').map(s => s.split(',')[1]).filter(Boolean);
  return signatures.some(sig => {
    if (sig.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
      diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
    }
    return diff === 0;
  });
}

const LICENSE_LOOKUP_SQL =
  'SELECT license_key, plan, status, monthly_limit, used_this_period, period_start, period_end, stripe_customer_id, stripe_subscription_id, stripe_session_id, email FROM licenses WHERE stripe_subscription_id = ? OR stripe_session_id = ?';

const LICENSE_KEY_RE = /^HONEST-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
const MAX_WEBHOOK_BODY_BYTES = 1024 * 1024;
const MAX_FORM_BODY_BYTES = 32 * 1024;

function normalizeLicenseKey(value) {
  return String(value || '').trim().toUpperCase();
}

function isAllowedCheckoutUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' && (host === 'dodopayments.com' || host.endsWith('.dodopayments.com'));
  } catch {
    return false;
  }
}

function checkoutPlanConfig(env, plan) {
  if (plan === 'pro') {
    return { plan: 'pro', productId: env.DODO_PRODUCT_PRO, limit: Number(env.PRO_LIMIT || 1000) };
  }
  if (plan === 'starter') {
    return { plan: 'starter', productId: env.DODO_PRODUCT_STARTER, limit: Number(env.STARTER_LIMIT || 150) };
  }
  return null;
}

function collectBillingIds(data) {
  const ids = [];
  const push = value => {
    if (typeof value === 'string' && value.trim()) ids.push(value.trim());
  };
  push(data?.subscription_id);
  if (Array.isArray(data?.subscription_ids)) data.subscription_ids.forEach(push);
  push(data?.payment_id);
  push(data?.checkout_session_id);
  return [...new Set(ids)];
}

function productIdsFromPayload(data) {
  const ids = [];
  if (typeof data?.product_id === 'string' && data.product_id.trim()) ids.push(data.product_id.trim());
  if (Array.isArray(data?.product_cart)) {
    for (const item of data.product_cart) {
      if (item && typeof item.product_id === 'string' && item.product_id.trim()) ids.push(item.product_id.trim());
    }
  }
  return [...new Set(ids)];
}

// Plan comes only from the Dodo product id. Checkout metadata is not a plan:
// a paid event with no matching product must not become Starter.
function resolvePlanFromProduct(env, data) {
  const products = productIdsFromPayload(data);
  if (products.length === 0) return null;
  const proId = env.DODO_PRODUCT_PRO || '';
  const starterId = env.DODO_PRODUCT_STARTER || '';
  let plan = null;
  for (const id of products) {
    let matched = null;
    if (proId && id === proId) matched = 'pro';
    else if (starterId && id === starterId) matched = 'starter';
    else return null;
    if (plan && plan !== matched) return null;
    plan = matched;
  }
  if (!plan) return null;
  return {
    plan,
    limit: plan === 'pro' ? Number(env.PRO_LIMIT || 1000) : Number(env.STARTER_LIMIT || 150),
  };
}

function parseDodoTimestamp(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1000;
    return Math.floor(ms / 1000);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) return parseDodoTimestamp(Number(trimmed));
    const ms = Date.parse(trimmed);
    if (Number.isFinite(ms)) return Math.floor(ms / 1000);
  }
  return null;
}

function customerOf(data) {
  return {
    id: data?.customer?.customer_id || data?.customer_id || '',
    email: data?.customer?.email || data?.customer_email || '',
  };
}

function isConstraintError(err) {
  const msg = String(err?.message || err || '');
  if (/UNIQUE constraint failed/i.test(msg)) return true;
  return Boolean(err?.cause && isConstraintError(err.cause));
}

async function findLicenseById(env, id) {
  if (!id) return null;
  return env.DB.prepare(LICENSE_LOOKUP_SQL).bind(id, id).first();
}

async function findLicense(env, ids) {
  for (const id of ids) {
    const row = await findLicenseById(env, id);
    if (row) return row;
  }
  return null;
}

async function linkedSubscriptionId(env, paymentId) {
  if (!paymentId) return '';
  try {
    const link = await env.DB.prepare('SELECT subscription_id FROM payment_links WHERE payment_id = ?').bind(paymentId).first();
    return link?.subscription_id || '';
  } catch (err) {
    console.error('[billing] payment_links is missing. Apply cloudflare-billing/schema.sql before taking live payments.', err?.message || err);
    return '';
  }
}

async function linkedPaymentId(env, subscriptionId) {
  if (!subscriptionId) return '';
  try {
    const link = await env.DB.prepare('SELECT payment_id FROM payment_links WHERE subscription_id = ?').bind(subscriptionId).first();
    return link?.payment_id || '';
  } catch (err) {
    console.error('[billing] payment_links is missing. Apply cloudflare-billing/schema.sql before taking live payments.', err?.message || err);
    return '';
  }
}

async function findLicenseForEvent(env, data) {
  const direct = await findLicense(env, collectBillingIds(data));
  if (direct) return direct;
  const paymentId = typeof data?.payment_id === 'string' ? data.payment_id.trim() : '';
  const subscriptionId = await linkedSubscriptionId(env, paymentId);
  if (!subscriptionId) return null;
  return findLicenseById(env, subscriptionId);
}

async function rememberPaymentLink(env, data) {
  const paymentId = typeof data?.payment_id === 'string' ? data.payment_id.trim() : '';
  if (!paymentId) return;
  const subscriptionId = typeof data?.subscription_id === 'string' ? data.subscription_id.trim() : '';
  const now = Math.floor(Date.now() / 1000);
  try {
    await env.DB.prepare(
      `INSERT INTO payment_links (payment_id, subscription_id, created_at) VALUES (?, ?, ?)
       ON CONFLICT(payment_id) DO UPDATE SET subscription_id = excluded.subscription_id`
    )
      .bind(paymentId, subscriptionId || null, now)
      .run();
  } catch (err) {
    console.error('[billing] Could not record payment_id for later refunds. Apply cloudflare-billing/schema.sql.', err?.message || err);
  }
}

async function attachPaymentId(env, row, paymentId) {
  if (!row || !paymentId || paymentId === row.stripe_subscription_id || row.stripe_session_id === paymentId) return row;
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('UPDATE licenses SET stripe_session_id = ?, updated_at = ? WHERE license_key = ?')
    .bind(paymentId, now, row.license_key)
    .run();
  return { ...row, stripe_session_id: paymentId, updated_at: now };
}

async function provisionActiveLicense(env, data) {
  const status = String(data?.status || 'active').toLowerCase();
  if (status === 'pending') {
    console.error('[billing] Not provisioning a pending Dodo subscription.', {
      subscription_id: data?.subscription_id || null,
    });
    return { ok: false, reason: 'pending' };
  }

  const plan = resolvePlanFromProduct(env, data);
  if (!plan) {
    console.error('[billing] Refusing to provision: Dodo product does not match DODO_PRODUCT_STARTER or DODO_PRODUCT_PRO.', {
      product_id: data?.product_id || null,
      subscription_id: data?.subscription_id || null,
      payment_id: data?.payment_id || null,
    });
    return { ok: false, reason: 'unknown_product' };
  }

  const periodEnd = parseDodoTimestamp(data?.next_billing_date);
  if (!periodEnd) {
    console.error('[billing] Refusing to provision: Dodo payload has no next_billing_date. Not using a 30-day guess.', {
      subscription_id: data?.subscription_id || null,
    });
    return { ok: false, reason: 'missing_period_end' };
  }

  const ids = collectBillingIds(data);
  const subscriptionId = (typeof data?.subscription_id === 'string' && data.subscription_id.trim()) || ids[0] || '';
  if (!subscriptionId) return { ok: false, reason: 'missing_subscription' };

  const paymentId =
    (typeof data?.payment_id === 'string' && data.payment_id.trim()) || (await linkedPaymentId(env, subscriptionId)) || '';
  const now = Math.floor(Date.now() / 1000);
  const existing = await findLicense(env, ids.length ? ids : [subscriptionId]);
  const periodStart =
    parseDodoTimestamp(data?.previous_billing_date) || existing?.period_start || parseDodoTimestamp(data?.created_at) || now;
  const customer = customerOf(data);
  const sessionId = paymentId && paymentId !== subscriptionId ? paymentId : existing?.stripe_session_id || null;

  if (existing) {
    await env.DB.prepare(
      `UPDATE licenses SET plan = ?, status = 'active', monthly_limit = ?, period_start = ?, period_end = ?, stripe_subscription_id = ?, stripe_session_id = ?, updated_at = ? WHERE license_key = ?`
    )
      .bind(plan.plan, plan.limit, periodStart, periodEnd, existing.stripe_subscription_id || subscriptionId, sessionId, now, existing.license_key)
      .run();
    const activated = {
      ...existing,
      plan: plan.plan,
      status: 'active',
      monthly_limit: plan.limit,
      period_start: periodStart,
      period_end: periodEnd,
      stripe_subscription_id: existing.stripe_subscription_id || subscriptionId,
      stripe_session_id: sessionId,
      email: (typeof customer.email === 'string' && customer.email.trim()) || existing.email,
    };
    await deliverLicenseEmail(env, activated);
    return { ok: true, created: false, license: activated };
  }

  const licenseKey = generateLicenseKey();
  try {
    await env.DB.prepare(
      `INSERT INTO licenses (license_key, stripe_customer_id, stripe_subscription_id, stripe_session_id, email, plan, status, monthly_limit, used_this_period, period_start, period_end, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?, ?)`
    )
      .bind(
        licenseKey,
        customer.id || null,
        subscriptionId,
        sessionId,
        customer.email,
        plan.plan,
        plan.limit,
        periodStart,
        periodEnd,
        now,
        now
      )
      .run();
  } catch (err) {
    if (!isConstraintError(err)) throw err;
    const raced = await findLicense(env, [subscriptionId, paymentId].filter(Boolean));
    if (!raced) throw err;
    return provisionActiveLicense(env, data);
  }

  const newLicense = {
    license_key: licenseKey,
    plan: plan.plan,
    status: 'active',
    monthly_limit: plan.limit,
    used_this_period: 0,
    period_start: periodStart,
    period_end: periodEnd,
    stripe_subscription_id: subscriptionId,
    stripe_session_id: sessionId,
    email: customer.email,
  };

  await deliverLicenseEmail(env, newLicense);

  return {
    ok: true,
    created: true,
    license: newLicense,
  };
}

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
    'Keep this email for your records. Need help? Reply to hello@beinghonest.here.',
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
      <p style="font-size: 12px; color: #71717a; margin: 0;">Questions? Reply to <a href="mailto:hello@beinghonest.here" style="color: #a1a1aa;">hello@beinghonest.here</a>.</p>
    </div>
  `.trim();
  return { subject, text, html };
}

const GMAIL_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const GMAIL_FROM = 'HONEST <hello@beinghonest.here>';
const GMAIL_REPLY_TO = 'hello@beinghonest.here';
const RESEND_MESSAGE = "If a license exists for that email, we've sent it.";
const RESEND_LIMIT = 3;
const RESEND_WINDOW_SEC = 60 * 60;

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

function clientIp(request) {
  // Cloudflare sets CF-Connecting-IP. X-Forwarded-For is client-controlled and
  // must not be used to bucket rate limits.
  const cf = request.headers.get('CF-Connecting-IP');
  if (cf && cf.trim() && !/[\r\n]/.test(cf)) return cf.trim().slice(0, 64);
  return 'unknown';
}

const RATE_WINDOW_SEC = 60 * 60;

async function consumeRateLimit(env, bucket, limit, windowSec = RATE_WINDOW_SEC) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSec;
  const row = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM license_resend_attempts WHERE bucket = ? AND created_at > ?'
  )
    .bind(bucket, windowStart)
    .first();
  if (Number(row?.n || 0) >= limit) return true;
  await env.DB.prepare('INSERT INTO license_resend_attempts (bucket, created_at) VALUES (?, ?)').bind(bucket, now).run();
  await env.DB.prepare('DELETE FROM license_resend_attempts WHERE created_at <= ?').bind(windowStart).run();
  return false;
}

// Missing rate-limit table fails open so a schema lag cannot take checkout or support offline.
async function isThrottled(env, bucket, limit) {
  try {
    return await consumeRateLimit(env, bucket, limit, RATE_WINDOW_SEC);
  } catch (err) {
    console.error('[billing] Rate limit check failed.', err?.message || err);
    return false;
  }
}

async function readJsonLimited(request, maxBytes) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > maxBytes) return { tooLarge: true, body: {} };
  const raw = await request.text();
  if (raw.length > maxBytes) return { tooLarge: true, body: {} };
  try {
    return { tooLarge: false, body: raw ? JSON.parse(raw) : {} };
  } catch {
    return { tooLarge: false, body: {} };
  }
}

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

function licenseResponse(row) {
  return {
    licenseKey: row.license_key,
    plan: row.plan,
    status: row.status,
    limit: row.monthly_limit,
    used: row.used_this_period,
    remaining: Math.max(0, row.monthly_limit - row.used_this_period),
    periodEnd: row.period_end,
  };
}

async function handleCheckout(request, env) {
  const parsed = await readJsonLimited(request, MAX_FORM_BODY_BYTES);
  if (parsed.tooLarge) return json({ error: 'Request payload is too large' }, 413);
  if (await isThrottled(env, `checkout:${clientIp(request)}`, 30)) {
    return json({ error: 'Too many requests. Try again in a little while.' }, 429);
  }
  const body = parsed.body;
  const cfg = checkoutPlanConfig(env, body.plan);
  if (!cfg) {
    return json({ error: 'Unknown plan. Choose starter or pro.' }, 400);
  }
  if (!cfg.productId) {
    return json({ error: `Dodo product ID for plan "${cfg.plan}" is not configured.` }, 500);
  }
  const siteUrl = (env.SITE_URL || 'https://beinghonest.here').replace(/\/$/, '');
  const session = await dodoRequest(env, 'POST', '/checkouts', {
    product_cart: [{ product_id: cfg.productId, quantity: 1 }],
    return_url: `${siteUrl}/success.html`,
    metadata: { plan: cfg.plan },
  });
  if (!isAllowedCheckoutUrl(session.checkout_url)) {
    console.error('[billing] Refusing a Dodo checkout URL that is not an https dodopayments.com address.');
    return json({ error: 'Checkout could not be started' }, 502);
  }
  return json({ url: session.checkout_url, sessionId: session.session_id });
}

const FAILED_STATUSES = new Set(['failed', 'cancelled', 'canceled', 'expired', 'on_hold', 'declined']);

async function handleCheckoutLookup(url, env) {
  const refId = url.searchParams.get('subscription_id') || url.searchParams.get('payment_id') || url.searchParams.get('session_id');
  if (!refId) return json({ error: 'Missing subscription_id or payment_id' }, 400);

  let row = await findLicenseById(env, refId);
  if (row && FAILED_STATUSES.has(String(row.status || '').toLowerCase())) {
    return json({ error: 'Payment failed or subscription is inactive. Please try again.', paymentStatus: row.status }, 402);
  }

  if (!row && env.DODO_API_KEY && refId.startsWith('sub_')) {
    const sub = await dodoRequest(env, 'GET', `/subscriptions/${encodeURIComponent(refId)}`).catch(err => {
      console.error('[billing] Dodo subscription lookup failed.', err?.message || err);
      return null;
    });
    const subStatus = String(sub?.status || '').toLowerCase();
    if (sub && FAILED_STATUSES.has(subStatus)) {
      return json({ error: 'Payment failed or was not completed. Please try again.', paymentStatus: subStatus }, 402);
    }
    if (sub && subStatus === 'pending') {
      console.error('[billing] Not provisioning a pending Dodo subscription.', { subscription_id: refId });
    } else if (sub && subStatus === 'active') {
      const result = await provisionActiveLicense(env, sub);
      if (result.ok) row = result.license;
    }
  }

  if (!row && env.DODO_API_KEY && refId.startsWith('pay_')) {
    const pay = await dodoRequest(env, 'GET', `/payments/${encodeURIComponent(refId)}`).catch(err => {
      console.error('[billing] Dodo payment lookup failed.', err?.message || err);
      return null;
    });
    const payStatus = String(pay?.status || '').toLowerCase();
    if (pay && FAILED_STATUSES.has(payStatus)) {
      return json({ error: 'Payment failed or was declined. Please try again.', paymentStatus: payStatus }, 402);
    }
  }

  if (!row) {
    return json({ error: 'License not ready yet. Please refresh in a few seconds.' }, 404);
  }

  return json(licenseResponse(row));
}

const SUSPEND_STATUS = {
  'subscription.cancelled': 'canceled',
  'subscription.expired': 'expired',
  'subscription.failed': 'failed',
  'subscription.on_hold': 'on_hold',
  'subscription.past_due': 'past_due',
  'subscription.paused': 'paused',
  'payment.failed': 'past_due',
};

async function setLicenseStatus(env, data, status) {
  const row = await findLicenseForEvent(env, data);
  if (!row) {
    console.error(`[billing] ${status} event did not match a license.`, { ids: collectBillingIds(data) });
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('UPDATE licenses SET status = ?, updated_at = ? WHERE license_key = ?').bind(status, now, row.license_key).run();
  return { ...row, status, updated_at: now };
}

async function claimWebhookDelivery(env, webhookId) {
  const now = Math.floor(Date.now() / 1000);
  const write = async () => {
    await env.DB.prepare('DELETE FROM webhook_receipts WHERE received_at < ?').bind(now - 24 * 60 * 60).run();
    try {
      await env.DB.prepare('INSERT INTO webhook_receipts (webhook_id, received_at) VALUES (?, ?)').bind(webhookId, now).run();
      return true;
    } catch (err) {
      if (isConstraintError(err)) return false;
      throw err;
    }
  };
  try {
    return await write();
  } catch (err) {
    if (!/no such table/i.test(String(err?.message || err))) throw err;
    await env.DB.prepare(
      'CREATE TABLE IF NOT EXISTS webhook_receipts (webhook_id TEXT PRIMARY KEY, received_at INTEGER NOT NULL)'
    ).run();
    return write();
  }
}

async function releaseWebhookDelivery(env, webhookId) {
  try {
    await env.DB.prepare('DELETE FROM webhook_receipts WHERE webhook_id = ?').bind(webhookId).run();
  } catch (err) {
    console.error('[billing] Could not release a webhook id after a failed delivery.', err?.message || err);
  }
}

async function handleWebhook(request, env) {
  if (!env.DODO_WEBHOOK_SECRET) {
    console.error('[billing] DODO_WEBHOOK_SECRET is not set. Refusing the webhook until the Cloudflare secret is configured.');
    return json({ error: 'Webhook secret is not configured' }, 500);
  }

  const declared = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > MAX_WEBHOOK_BODY_BYTES) {
    return json({ error: 'Payload too large' }, 413);
  }
  const rawBody = await request.text();
  if (rawBody.length > MAX_WEBHOOK_BODY_BYTES) {
    return json({ error: 'Payload too large' }, 413);
  }
  const valid = await verifyStandardWebhook(rawBody, request.headers, env.DODO_WEBHOOK_SECRET);
  if (!valid) {
    return json({ error: 'Invalid Dodo webhook signature' }, 401);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const webhookId = request.headers.get('webhook-id');
  let claimed = false;
  try {
    claimed = await claimWebhookDelivery(env, webhookId);
  } catch (err) {
    console.error('[billing] Webhook replay store failed. Refusing the event.', err?.message || err);
    return json({ error: 'Webhook could not be recorded' }, 500);
  }
  if (!claimed) return json({ received: true, duplicate: true });

  try {
    return await dispatchWebhookEvent(env, event);
  } catch (err) {
    await releaseWebhookDelivery(env, webhookId);
    throw err;
  }
}

async function dispatchWebhookEvent(env, event) {
  const data = event.data || {};
  const now = Math.floor(Date.now() / 1000);

  if (event.type === 'payment.succeeded') {
    await rememberPaymentLink(env, data);
    const existing = await findLicenseForEvent(env, data);
    if (existing) {
      const paymentId = typeof data.payment_id === 'string' ? data.payment_id.trim() : '';
      const row = await attachPaymentId(env, existing, paymentId);
      const customer = customerOf(data);
      await deliverLicenseEmail(env, {
        ...row,
        email: (typeof customer.email === 'string' && customer.email.trim()) || row.email,
      });
      return json({ received: true, created: false, licenseKey: row.license_key });
    }
    const plan = resolvePlanFromProduct(env, data);
    if (!plan) {
      console.log('[billing] payment.succeeded has no configured product. Not creating a license; waiting for subscription.active.', {
        payment_id: data.payment_id || null,
        subscription_id: data.subscription_id || null,
      });
      return json({ received: true, deferred: true });
    }
    const result = await provisionActiveLicense(env, { ...data, status: data.status || 'active' });
    if (!result.ok) return json({ received: true, error: result.reason });
    return json({ received: true, created: result.created, licenseKey: result.license.license_key });
  }

  if (event.type === 'subscription.active') {
    const result = await provisionActiveLicense(env, data);
    if (!result.ok) return json({ received: true, error: result.reason });
    return json({ received: true, created: result.created, licenseKey: result.license.license_key });
  }

  if (event.type === 'subscription.renewed') {
    const row = await findLicenseForEvent(env, data);
    const periodEnd = parseDodoTimestamp(data.next_billing_date);
    if (!row) {
      console.error('[billing] subscription.renewed did not match a license.', { subscription_id: data.subscription_id || null });
      return json({ received: true, error: 'license_not_found' });
    }
    if (!periodEnd) {
      console.error('[billing] subscription.renewed is missing next_billing_date. Usage was not reset and period_end was left unchanged.', {
        subscription_id: data.subscription_id || null,
      });
      return json({ received: true, error: 'missing_period_end' });
    }
    const periodStart = parseDodoTimestamp(data.previous_billing_date) || now;
    await env.DB.prepare(
      `UPDATE licenses SET status = 'active', used_this_period = 0, period_start = ?, period_end = ?, updated_at = ? WHERE license_key = ?`
    )
      .bind(periodStart, periodEnd, now, row.license_key)
      .run();
    return json({ received: true, licenseKey: row.license_key, periodEnd });
  }

  if (event.type === 'subscription.plan_changed') {
    const plan = resolvePlanFromProduct(env, data);
    const row = await findLicenseForEvent(env, data);
    if (!row) {
      console.error('[billing] subscription.plan_changed did not match a license.', { subscription_id: data.subscription_id || null });
      return json({ received: true, error: 'license_not_found' });
    }
    if (!plan) {
      console.error('[billing] subscription.plan_changed product does not match a configured plan. Leaving the current cap.', {
        product_id: data.product_id || null,
        subscription_id: data.subscription_id || null,
      });
      return json({ received: true, error: 'unknown_product' });
    }
    const periodEnd = parseDodoTimestamp(data.next_billing_date) || row.period_end;
    await env.DB.prepare('UPDATE licenses SET plan = ?, monthly_limit = ?, period_end = ?, updated_at = ? WHERE license_key = ?')
      .bind(plan.plan, plan.limit, periodEnd, now, row.license_key)
      .run();
    return json({ received: true, licenseKey: row.license_key, plan: plan.plan, limit: plan.limit });
  }

  if (event.type === 'subscription.unpaused') {
    const row = await findLicenseForEvent(env, data);
    if (!row) {
      console.error('[billing] subscription.unpaused did not match a license.', { subscription_id: data.subscription_id || null });
      return json({ received: true, error: 'license_not_found' });
    }
    const periodEnd = parseDodoTimestamp(data.next_billing_date) || row.period_end;
    await env.DB.prepare(`UPDATE licenses SET status = 'active', period_end = ?, updated_at = ? WHERE license_key = ?`)
      .bind(periodEnd, now, row.license_key)
      .run();
    return json({ received: true, licenseKey: row.license_key });
  }

  if (event.type === 'refund.succeeded') {
    await rememberPaymentLink(env, data);
    if (data.is_partial === true) {
      console.error('[billing] Partial refund left the license active.', { payment_id: data.payment_id || null, refund_id: data.refund_id || null });
      return json({ received: true, partialRefund: true });
    }
    const row = await setLicenseStatus(env, data, 'canceled');
    return json({ received: true, revoked: Boolean(row), licenseKey: row?.license_key || null });
  }

  if (SUSPEND_STATUS[event.type]) {
    const row = await setLicenseStatus(env, data, SUSPEND_STATUS[event.type]);
    return json({ received: true, status: SUSPEND_STATUS[event.type], licenseKey: row?.license_key || null });
  }

  return json({ received: true });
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

const MAX_PROXY_BODY_BYTES = 512 * 1024;

const ALLOWED_CHAT_ROLES = new Set(['system', 'user', 'assistant']);

function isChatMessage(message) {
  return Boolean(
    message &&
      typeof message === 'object' &&
      typeof message.role === 'string' &&
      ALLOWED_CHAT_ROLES.has(message.role) &&
      typeof message.content === 'string'
  );
}

async function refundProxyUse(env, licenseKey) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `UPDATE licenses SET used_this_period = MAX(used_this_period - 1, 0), updated_at = ? WHERE license_key = ?`
  )
    .bind(now, licenseKey)
    .run();
}

async function handleAiProxy(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const key = normalizeLicenseKey(auth.replace(/^Bearer\s+/i, ''));
  if (!key || !LICENSE_KEY_RE.test(key)) return json({ error: 'License key required' }, 401);

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PROXY_BODY_BYTES) {
    return json({ error: 'Request payload is too large' }, 413);
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_PROXY_BODY_BYTES) {
    return json({ error: 'Request payload is too large' }, 413);
  }

  let payload = null;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = null;
  }
  if (!payload || !Array.isArray(payload.messages) || payload.messages.length === 0 || payload.messages.length > 40) {
    return json({ error: 'Invalid AI request payload' }, 400);
  }
  if (!payload.messages.every(isChatMessage)) {
    return json({ error: 'Invalid AI request payload' }, 400);
  }

  if (!env.DEEPSEEK_API_KEY) {
    return json({ error: 'Server AI key not configured' }, 500);
  }

  const row = await env.DB.prepare(
    'SELECT license_key, plan, status, monthly_limit, used_this_period FROM licenses WHERE license_key = ?'
  )
    .bind(key)
    .first();

  if (!row) return json({ error: 'Invalid license key' }, 403);
  if (row.status !== 'active') return json({ error: `Subscription is ${row.status}. Renew at beinghonest.here.` }, 402);
  if (row.used_this_period >= row.monthly_limit) {
    return json({ error: `Monthly cap reached (${row.used_this_period}/${row.monthly_limit}). Upgrade or wait for next billing cycle.` }, 429);
  }

  const now = Math.floor(Date.now() / 1000);
  const upd = await env.DB.prepare(
    `UPDATE licenses SET used_this_period = used_this_period + 1, updated_at = ?
     WHERE license_key = ? AND status = 'active' AND used_this_period < monthly_limit`
  )
    .bind(now, key)
    .run();

  if (!upd.meta?.changes) {
    return json({ error: 'Monthly cap reached.' }, 429);
  }

  const isProTier = row.plan === 'pro' || row.plan === 'enterprise';
  const requestedModel = payload.model === 'deepseek-reasoner' && isProTier ? 'deepseek-reasoner' : 'deepseek-chat';
  const rawMaxTokens = Number(payload.max_tokens);
  const maxTokens = Math.max(1, Math.min(Number.isFinite(rawMaxTokens) ? rawMaxTokens : 2048, isProTier ? 4096 : 2048));
  const rawTemp = Number(payload.temperature);
  const temperature = Number.isFinite(rawTemp) ? Math.max(0, Math.min(2, rawTemp)) : 0.2;

  let upstream;
  try {
    upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: requestedModel,
        messages: payload.messages,
        temperature,
        max_tokens: maxTokens,
        // The desktop client sends stream:false. Buffering the body lets us
        // strip the server key if an upstream payload ever echoes it.
        stream: false,
      }),
    });
  } catch {
    await refundProxyUse(env, key);
    return json({ error: 'Upstream AI request failed' }, 502);
  }

  if (!upstream.ok) {
    await refundProxyUse(env, key);
    return json({ error: 'Upstream AI request failed' }, 502);
  }

  let responseText = await upstream.text();
  if (env.DEEPSEEK_API_KEY && responseText.includes(env.DEEPSEEK_API_KEY)) {
    responseText = responseText.split(env.DEEPSEEK_API_KEY).join('[REDACTED]');
  }
  try {
    await env.DB.prepare('INSERT INTO usage_logs (license_key, provider, model, created_at) VALUES (?, ?, ?, ?)')
      .bind(key, 'deepseek', requestedModel, now)
      .run();
  } catch (err) {
    console.error('[billing] Could not record AI usage. Apply cloudflare-billing/schema.sql.', err?.message || err);
  }

  const usedAfter = row.used_this_period + 1;
  const headers = new Headers(CORS_HEADERS);
  headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json');
  headers.set('X-Honest-Remaining', String(Math.max(0, row.monthly_limit - usedAfter)));
  headers.set('X-Honest-Plan', row.plan);
  return new Response(responseText, { status: upstream.status, headers });
}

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
  checkoutPlanConfig,
  resolvePlanFromProduct,
  parseDodoTimestamp,
  collectBillingIds,
  productIdsFromPayload,
  escapeHtml,
  renderLicenseEmail,
  buildRawMime,
  resetGmailTokenCache,
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const siteBrowser = SITE_BROWSER_PATHS.has(url.pathname);
    let response;
    try {
      if (request.method === 'OPTIONS') {
        response = new Response(null, { status: 204, headers: siteBrowser ? siteCorsHeaders(request) : CORS_HEADERS });
      } else if (url.pathname === '/api/health') response = json({ ok: true, provider: 'dodopayments' });
      else if (url.pathname === '/api/checkout' && request.method === 'POST') response = await handleCheckout(request, env);
      else if (url.pathname === '/api/checkout/session' && request.method === 'GET') response = await handleCheckoutLookup(url, env);
      else if (url.pathname === '/api/webhook' && request.method === 'POST') response = await handleWebhook(request, env);
      else if (url.pathname === '/api/license/verify' && request.method === 'POST') response = await handleVerify(request, env);
      else if (url.pathname === '/api/license/resend' && request.method === 'POST') response = await handleLicenseResend(request, env);
      else if (url.pathname === '/api/ai/proxy' && request.method === 'POST') response = await handleAiProxy(request, env);
      else if (url.pathname === '/api/enterprise' && request.method === 'POST') response = await handleEnterprise(request, env);
      else if (url.pathname === '/api/support' && request.method === 'POST') response = await handleSupport(request, env);
      else if (url.pathname === '/api/errors' && request.method === 'POST') response = await handleErrorReport(request, env);
      else if (url.pathname === '/api/errors' && request.method === 'GET') response = await handleErrorList(request, url, env);
      else response = json({ error: 'Not found' }, 404);
    } catch (err) {
      console.error('[billing] Unhandled worker error:', err);
      response = json({ error: 'Internal server error' }, 500);
    }
    // Site pages get an origin allowlist; other routes send no CORS origin.
    if (siteBrowser && url.pathname !== '/api/webhook') return applySiteCors(response, request);
    return response;
  },
};
