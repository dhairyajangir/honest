// HTTP helpers: CORS/security headers, JSON responses, request body/IP helpers.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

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
  '/api/pageview',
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
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS, ...CORS_HEADERS },
  });
}

const MAX_FORM_BODY_BYTES = 32 * 1024;

function clientIp(request) {
  // Cloudflare sets CF-Connecting-IP. X-Forwarded-For is client-controlled and
  // must not be used to bucket rate limits.
  const cf = request.headers.get('CF-Connecting-IP');
  if (cf && cf.trim() && !/[\r\n]/.test(cf)) return cf.trim().slice(0, 64);
  return 'unknown';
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

export {
  CORS_HEADERS,
  SITE_ORIGINS,
  SITE_BROWSER_PATHS,
  siteCorsHeaders,
  applySiteCors,
  SECURITY_HEADERS,
  json,
  MAX_FORM_BODY_BYTES,
  clientIp,
  readJsonLimited,
};
