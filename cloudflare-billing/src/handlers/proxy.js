// Metered AI proxy route.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import { CORS_HEADERS, json } from '../http.js';
import { LICENSE_KEY_RE, normalizeLicenseKey } from '../licenses.js';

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

export {
  MAX_PROXY_BODY_BYTES,
  ALLOWED_CHAT_ROLES,
  isChatMessage,
  refundProxyUse,
  handleAiProxy,
};
