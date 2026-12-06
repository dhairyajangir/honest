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

async function stripeRequest(env, method, path, params = null) {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  const init = {
    method,
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
    },
  };
  if (params && method !== 'GET') {
    init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    init.body = new URLSearchParams(params).toString();
  }
  const res = await fetch(`https://api.stripe.com/v1${path}`, init);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Stripe error (${res.status})`);
  }
  return data;
}

async function verifyStripeSignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(
    sigHeader.split(',').map(p => {
      const idx = p.indexOf('=');
      return [p.slice(0, idx).trim(), p.slice(idx + 1).trim()];
    })
  );
  const timestamp = parts.t;
  const sig = parts.v1;
  if (!timestamp || !sig) return false;

  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${rawBody}`));
  const expected = Array.from(new Uint8Array(mac))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  }
  return diff === 0;
}

function getPlanConfig(env, plan) {
  if (plan === 'pro') {
    return {
      plan: 'pro',
      priceId: env.STRIPE_PRICE_PRO,
      limit: Number(env.PRO_LIMIT || 1000),
    };
  }
  return {
    plan: 'starter',
    priceId: env.STRIPE_PRICE_STARTER,
    limit: Number(env.STARTER_LIMIT || 150),
  };
}

async function provisionLicenseFromSession(env, session) {
  const now = Math.floor(Date.now() / 1000);
  const planName = session.metadata?.plan === 'pro' ? 'pro' : 'starter';
  const cfg = getPlanConfig(env, planName);

  const existing = await env.DB.prepare(
    'SELECT license_key, plan, status, monthly_limit, used_this_period, period_end FROM licenses WHERE stripe_session_id = ? OR stripe_subscription_id = ?'
  )
    .bind(session.id, session.subscription || '')
    .first();

  if (existing) return existing;

  const licenseKey = generateLicenseKey();
  const email = session.customer_details?.email || session.customer_email || '';
  const periodStart = now;
  const periodEnd = now + 30 * 86400;

  await env.DB.prepare(
    `INSERT INTO licenses (license_key, stripe_customer_id, stripe_subscription_id, stripe_session_id, email, plan, status, monthly_limit, used_this_period, period_start, period_end, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?, ?)`
  )
    .bind(
      licenseKey,
      session.customer || null,
      session.subscription || null,
      session.id,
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
  if (!cfg.priceId) {
    return json({ error: `Stripe price ID for plan "${cfg.plan}" is not configured.` }, 500);
  }
  const siteUrl = (env.SITE_URL || 'https://beinghonest.here').replace(/\/$/, '');
  const session = await stripeRequest(env, 'POST', '/checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': cfg.priceId,
    'line_items[0][quantity]': '1',
    success_url: `${siteUrl}/success.html?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/#pricing`,
    'metadata[plan]': cfg.plan,
    allow_promotion_codes: 'true',
  });
  return json({ url: session.url, sessionId: session.id });
}

async function handleCheckoutLookup(url, env) {
  const sessionId = url.searchParams.get('session_id');
  if (!sessionId) return json({ error: 'Missing session_id' }, 400);

  let row = await env.DB.prepare(
    'SELECT license_key, plan, status, monthly_limit, used_this_period, period_end, email FROM licenses WHERE stripe_session_id = ?'
  )
    .bind(sessionId)
    .first();

  if (!row && env.STRIPE_SECRET_KEY) {
    const session = await stripeRequest(env, 'GET', `/checkout/sessions/${encodeURIComponent(sessionId)}`);
    if (session && session.payment_status === 'paid') {
      row = await provisionLicenseFromSession(env, session);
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
  const sig = request.headers.get('Stripe-Signature');
  const valid = await verifyStripeSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return json({ error: 'Invalid Stripe signature' }, 400);
  }

  const event = JSON.parse(rawBody);
  const now = Math.floor(Date.now() / 1000);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    if (session.payment_status === 'paid') {
      await provisionLicenseFromSession(env, session);
    }
  } else if (event.type === 'invoice.paid') {
    const invoice = event.data.object;
    if (invoice.subscription) {
      const line = invoice.lines?.data?.[0];
      const periodStart = line?.period?.start || now;
      const periodEnd = line?.period?.end || now + 30 * 86400;
      await env.DB.prepare(
        `UPDATE licenses SET status = 'active', used_this_period = 0, period_start = ?, period_end = ?, updated_at = ?
         WHERE stripe_subscription_id = ?`
      )
        .bind(periodStart, periodEnd, now, invoice.subscription)
        .run();
    }
  } else if (event.type === 'customer.subscription.updated') {
    const sub = event.data.object;
    const status = sub.status === 'active' || sub.status === 'trialing' ? 'active' : sub.status;
    await env.DB.prepare(
      `UPDATE licenses SET status = ?, period_end = ?, updated_at = ? WHERE stripe_subscription_id = ?`
    )
      .bind(status, sub.current_period_end || now + 30 * 86400, now, sub.id)
      .run();
  } else if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object;
    await env.DB.prepare(
      `UPDATE licenses SET status = 'canceled', updated_at = ? WHERE stripe_subscription_id = ?`
    )
      .bind(now, sub.id)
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

async function handleAiProxy(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const key = auth.replace(/^Bearer\s+/i, '').trim().toUpperCase();
  if (!key) return json({ error: 'License key required' }, 401);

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

  const payload = await request.json().catch(() => null);
  if (!payload || !Array.isArray(payload.messages)) {
    return json({ error: 'Invalid AI request payload' }, 400);
  }

  // Atomically reserve 1 unit of quota before calling upstream AI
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

  if (!env.DEEPSEEK_API_KEY) {
    return json({ error: 'Server AI key not configured' }, 500);
  }

  const model = payload.model || 'deepseek-chat';
  const upstream = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: payload.messages,
      temperature: payload.temperature ?? 0.2,
      max_tokens: payload.max_tokens ?? 2048,
      stream: Boolean(payload.stream),
    }),
  });

  await env.DB.prepare('INSERT INTO usage_logs (license_key, provider, model, created_at) VALUES (?, ?, ?, ?)')
    .bind(key, 'deepseek', model, now)
    .run();

  const headers = new Headers(CORS_HEADERS);
  headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json');
  headers.set('X-Honest-Remaining', String(Math.max(0, row.monthly_limit - row.used_this_period - 1)));
  return new Response(upstream.body, { status: upstream.status, headers });
}

async function handlePortal(request, env) {
  const body = await request.json().catch(() => ({}));
  const key = (body.licenseKey || '').trim().toUpperCase();
  const row = await env.DB.prepare('SELECT stripe_customer_id FROM licenses WHERE license_key = ?').bind(key).first();
  if (!row?.stripe_customer_id) return json({ error: 'Customer not found' }, 404);
  const siteUrl = (env.SITE_URL || 'https://beinghonest.here').replace(/\/$/, '');
  const portal = await stripeRequest(env, 'POST', '/billing_portal/sessions', {
    customer: row.stripe_customer_id,
    return_url: siteUrl,
  });
  return json({ url: portal.url });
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
      if (url.pathname === '/api/health') return json({ ok: true });
      if (url.pathname === '/api/checkout' && request.method === 'POST') return await handleCheckout(request, env);
      if (url.pathname === '/api/checkout/session' && request.method === 'GET') return await handleCheckoutLookup(url, env);
      if (url.pathname === '/api/webhook' && request.method === 'POST') return await handleWebhook(request, env);
      if (url.pathname === '/api/license/verify' && request.method === 'POST') return await handleVerify(request, env);
      if (url.pathname === '/api/ai/proxy' && request.method === 'POST') return await handleAiProxy(request, env);
      if (url.pathname === '/api/portal' && request.method === 'POST') return await handlePortal(request, env);
      if (url.pathname === '/api/enterprise' && request.method === 'POST') return await handleEnterprise(request, env);
      return json({ error: 'Not found' }, 404);
    } catch (err) {
      return json({ error: err.message || 'Internal error' }, 500);
    }
  },
};
