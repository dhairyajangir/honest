const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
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
  const keyBytes = base64ToBytes(rawSecret);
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

function getPlanConfig(env, plan) {
  if (plan === 'pro') {
    return {
      plan: 'pro',
      productId: env.DODO_PRODUCT_PRO,
      limit: Number(env.PRO_LIMIT || 1000),
    };
  }
  return {
    plan: 'starter',
    productId: env.DODO_PRODUCT_STARTER,
    limit: Number(env.STARTER_LIMIT || 150),
  };
}

async function provisionLicenseFromDodo(env, data, fallbackPlan = 'starter') {
  const now = Math.floor(Date.now() / 1000);
  const subId = data.subscription_id || data.payment_id || '';
  const customerId = data.customer?.customer_id || data.customer_id || '';
  const email = data.customer?.email || data.customer_email || '';
  const productId = data.product_id || data.product_cart?.[0]?.product_id || '';

  const planName =
    data.metadata?.plan === 'pro' || (env.DODO_PRODUCT_PRO && productId === env.DODO_PRODUCT_PRO)
      ? 'pro'
      : fallbackPlan;
  const cfg = getPlanConfig(env, planName);

  if (subId) {
    const existing = await env.DB.prepare(
      'SELECT license_key, plan, status, monthly_limit, used_this_period, period_end FROM licenses WHERE stripe_subscription_id = ? OR stripe_session_id = ?'
    )
      .bind(subId, subId)
      .first();
    if (existing) return existing;
  }

  const licenseKey = generateLicenseKey();
  const periodStart = now;
  const periodEnd = now + 30 * 86400;

  await env.DB.prepare(
    `INSERT INTO licenses (license_key, stripe_customer_id, stripe_subscription_id, stripe_session_id, email, plan, status, monthly_limit, used_this_period, period_start, period_end, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?, ?)`
  )
    .bind(
      licenseKey,
      customerId || null,
      subId || null,
      subId || null,
      email,
      cfg.plan,
      cfg.limit,
      periodStart,
      periodEnd,
      now,
      now
    )
    .run();

  return {
    license_key: licenseKey,
    plan: cfg.plan,
    status: 'active',
    monthly_limit: cfg.limit,
    used_this_period: 0,
    period_end: periodEnd,
  };
}

async function handleCheckout(request, env) {
  const body = await request.json().catch(() => ({}));
  const cfg = getPlanConfig(env, body.plan);
  if (!cfg.productId) {
    return json({ error: `Dodo product ID for plan "${cfg.plan}" is not configured.` }, 500);
  }
  const siteUrl = (env.SITE_URL || 'https://beinghonest.here').replace(/\/$/, '');
  const session = await dodoRequest(env, 'POST', '/checkouts', {
    product_cart: [{ product_id: cfg.productId, quantity: 1 }],
    return_url: `${siteUrl}/success.html`,
    metadata: { plan: cfg.plan },
  });
  return json({ url: session.checkout_url, sessionId: session.session_id });
}

async function handleCheckoutLookup(url, env) {
  const refId = url.searchParams.get('subscription_id') || url.searchParams.get('payment_id') || url.searchParams.get('session_id');
  if (!refId) return json({ error: 'Missing subscription_id or payment_id' }, 400);

  let row = await env.DB.prepare(
    'SELECT license_key, plan, status, monthly_limit, used_this_period, period_end, email FROM licenses WHERE stripe_subscription_id = ? OR stripe_session_id = ?'
  )
    .bind(refId, refId)
    .first();

  if (!row && env.DODO_API_KEY && refId.startsWith('sub_')) {
    const sub = await dodoRequest(env, 'GET', `/subscriptions/${encodeURIComponent(refId)}`).catch(() => null);
    if (sub && (sub.status === 'active' || sub.status === 'pending')) {
      row = await provisionLicenseFromDodo(env, sub);
    }
  }

  if (!row) {
    return json({ error: 'License not ready yet. Please refresh in a few seconds.' }, 404);
  }

  return json({
    licenseKey: row.license_key,
    plan: row.plan,
    status: row.status,
    limit: row.monthly_limit,
    used: row.used_this_period,
    remaining: Math.max(0, row.monthly_limit - row.used_this_period),
    periodEnd: row.period_end,
  });
}

async function handleWebhook(request, env) {
  const rawBody = await request.text();
  const valid = await verifyStandardWebhook(rawBody, request.headers, env.DODO_WEBHOOK_SECRET);
  if (!valid) {
    return json({ error: 'Invalid Dodo webhook signature' }, 401);
  }

  const event = JSON.parse(rawBody);
  const data = event.data || {};
  const now = Math.floor(Date.now() / 1000);
  const subId = data.subscription_id || data.payment_id || '';

  if (event.type === 'subscription.active' || event.type === 'payment.succeeded') {
    await provisionLicenseFromDodo(env, data);
  } else if (event.type === 'subscription.renewed' && subId) {
    await env.DB.prepare(
      `UPDATE licenses SET status = 'active', used_this_period = 0, period_start = ?, period_end = ?, updated_at = ?
       WHERE stripe_subscription_id = ?`
    )
      .bind(now, now + 30 * 86400, now, subId)
      .run();
  } else if (
    (event.type === 'subscription.cancelled' ||
      event.type === 'subscription.expired' ||
      event.type === 'subscription.on_hold' ||
      event.type === 'subscription.failed') &&
    subId
  ) {
    await env.DB.prepare(
      `UPDATE licenses SET status = 'canceled', updated_at = ? WHERE stripe_subscription_id = ?`
    )
      .bind(now, subId)
      .run();
  }

  return json({ received: true });
}

async function handleVerify(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const body = await request.json().catch(() => ({}));
  const key = (body.licenseKey || auth.replace(/^Bearer\s+/i, '')).trim().toUpperCase();
  if (!key) return json({ valid: false, error: 'Missing license key' }, 400);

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

function isChatMessage(message) {
  return Boolean(
    message &&
      typeof message === 'object' &&
      typeof message.role === 'string' &&
      message.role.length > 0 &&
      message.role.length <= 32 &&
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
  const key = auth.replace(/^Bearer\s+/i, '').trim().toUpperCase();
  if (!key) return json({ error: 'License key required' }, 401);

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
  const maxTokens = Math.min(Number(payload.max_tokens) || 2048, isProTier ? 4096 : 2048);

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
        temperature: payload.temperature ?? 0.2,
        max_tokens: maxTokens,
        stream: Boolean(payload.stream),
      }),
    });
  } catch {
    await refundProxyUse(env, key);
    return json({ error: 'Upstream AI request failed' }, 502);
  }

  if (!upstream.ok) {
    await refundProxyUse(env, key);
  } else {
    await env.DB.prepare('INSERT INTO usage_logs (license_key, provider, model, created_at) VALUES (?, ?, ?, ?)')
      .bind(key, 'deepseek', requestedModel, now)
      .run();
  }

  const usedAfter = upstream.ok ? row.used_this_period + 1 : row.used_this_period;
  const headers = new Headers(CORS_HEADERS);
  headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json');
  headers.set('X-Honest-Remaining', String(Math.max(0, row.monthly_limit - usedAfter)));
  headers.set('X-Honest-Plan', row.plan);
  return new Response(upstream.body, { status: upstream.status, headers });
}

async function handleEnterprise(request, env) {
  const body = await request.json().catch(() => ({}));
  const email = (body.email || '').trim();
  if (!email || !email.includes('@')) return json({ error: 'Valid email is required' }, 400);
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('INSERT INTO enterprise_requests (email, team_size, message, created_at) VALUES (?, ?, ?, ?)')
    .bind(email, String(body.teamSize || ''), String(body.message || ''), now)
    .run();
  return json({ ok: true, message: 'Request received. We will reach out shortly.' });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/health') return json({ ok: true, provider: 'dodopayments' });
      if (url.pathname === '/api/checkout' && request.method === 'POST') return await handleCheckout(request, env);
      if (url.pathname === '/api/checkout/session' && request.method === 'GET') return await handleCheckoutLookup(url, env);
      if (url.pathname === '/api/webhook' && request.method === 'POST') return await handleWebhook(request, env);
      if (url.pathname === '/api/license/verify' && request.method === 'POST') return await handleVerify(request, env);
      if (url.pathname === '/api/ai/proxy' && request.method === 'POST') return await handleAiProxy(request, env);
      if (url.pathname === '/api/enterprise' && request.method === 'POST') return await handleEnterprise(request, env);
      return json({ error: 'Not found' }, 404);
    } catch (err) {
      return json({ error: err.message || 'Internal error' }, 500);
    }
  },
};
