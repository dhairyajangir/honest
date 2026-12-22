// Dodo Payments API client, webhook signature verification, and plan/id resolution from Dodo payloads.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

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

export {
  getDodoBase,
  dodoRequest,
  base64ToBytes,
  bytesToBase64,
  verifyStandardWebhook,
  isAllowedCheckoutUrl,
  checkoutPlanConfig,
  collectBillingIds,
  productIdsFromPayload,
  resolvePlanFromProduct,
  parseDodoTimestamp,
  customerOf,
};
