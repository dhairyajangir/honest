// Cookie-free pageview intake for beinghonest.here.
// Stores path, external referrer host, Cloudflare GeoIP, and a coarse
// device type. Never stores IP addresses, cookies, full User-Agent
// strings, query strings, or other personal data.

import { SITE_ORIGINS, clientIp } from '../http.js';
import { isThrottled } from '../rate-limit.js';

const MAX_PAGEVIEW_BODY_BYTES = 1024;
const MAX_PATH_CHARS = 200;
const MAX_REFERRER_HOST_CHARS = 120;
const MAX_GEO_CHARS = 80;
const SITE_HOSTS = new Set(['beinghonest.here', 'www.beinghonest.here']);
const ALLOWED_CONTENT_TYPES = ['application/json', 'text/plain'];

function noContent() {
  return new Response(null, { status: 204 });
}

function forbidden() {
  return new Response(JSON.stringify({ error: 'Forbidden' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
  });
}

function badRequest(message) {
  return new Response(JSON.stringify({ error: message }), {
    status: 400,
    headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
  });
}

function payloadTooLarge() {
  return new Response(JSON.stringify({ error: 'Request payload is too large' }), {
    status: 413,
    headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
  });
}

function hostnameFromUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    return host || null;
  } catch {
    return null;
  }
}

function isAllowedSiteOrigin(origin) {
  return typeof origin === 'string' && SITE_ORIGINS.has(origin);
}

function isAllowedSiteReferer(referer) {
  const host = hostnameFromUrl(referer);
  return Boolean(host && SITE_HOSTS.has(host));
}

// Browsers send Origin on cross-origin POST/sendBeacon. Fall back to
// Referer when Origin is absent. Anything else is rejected so scanners
// cannot fill the table.
function isAllowedPageviewSource(request) {
  const origin = request.headers.get('Origin');
  if (origin) return isAllowedSiteOrigin(origin);
  return isAllowedSiteReferer(request.headers.get('Referer'));
}

function contentTypeAllowed(request) {
  const raw = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (!raw) return true;
  return ALLOWED_CONTENT_TYPES.includes(raw);
}

function sanitizePath(input) {
  if (typeof input !== 'string') return null;
  let path = input.trim();
  const query = path.indexOf('?');
  if (query !== -1) path = path.slice(0, query);
  const hash = path.indexOf('#');
  if (hash !== -1) path = path.slice(0, hash);
  if (!path.startsWith('/')) return null;
  if (/[\u0000-\u001f\u007f]/.test(path)) return null;
  return path.slice(0, MAX_PATH_CHARS);
}

function sanitizeReferrerHost(input) {
  const host = hostnameFromUrl(typeof input === 'string' ? input : '');
  if (!host || SITE_HOSTS.has(host)) return null;
  return host.slice(0, MAX_REFERRER_HOST_CHARS);
}

function sanitizeCountry(value) {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

function sanitizeGeo(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, MAX_GEO_CHARS);
}

function deviceTypeFromUa(ua) {
  const value = String(ua || '');
  if (/iPad|Tablet|PlayBook|Silk|Kindle|(Android(?!.*Mobile))/i.test(value)) return 'tablet';
  if (/Mobile|iPhone|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(value)) return 'mobile';
  return 'desktop';
}

async function readPageviewBody(request) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > MAX_PAGEVIEW_BODY_BYTES) return { tooLarge: true };
  const raw = await request.text();
  if (raw.length > MAX_PAGEVIEW_BODY_BYTES) return { tooLarge: true };
  try {
    const body = raw ? JSON.parse(raw) : null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return { invalid: true };
    return { body };
  } catch {
    return { invalid: true };
  }
}

async function handlePageview(request, env) {
  if (!isAllowedPageviewSource(request)) return forbidden();
  if (!contentTypeAllowed(request)) return badRequest('Unsupported content type');
  if (await isThrottled(env, `pageview:${clientIp(request)}`, 180)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Try again in a little while.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' },
    });
  }

  const parsed = await readPageviewBody(request);
  if (parsed.tooLarge) return payloadTooLarge();
  if (parsed.invalid) return badRequest('Invalid JSON');

  const path = sanitizePath(parsed.body.path);
  if (!path) return badRequest('Valid path is required');

  const referrerHost = sanitizeReferrerHost(parsed.body.referrer);
  const cf = request.cf || {};
  const country = sanitizeCountry(cf.country);
  const region = sanitizeGeo(cf.region);
  const city = sanitizeGeo(cf.city);
  const deviceType = deviceTypeFromUa(request.headers.get('User-Agent'));

  await env.DB.prepare(
    'INSERT INTO pageviews (path, referrer_host, country, region, city, device_type) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(path, referrerHost, country, region, city, deviceType)
    .run();

  return noContent();
}

export {
  MAX_PAGEVIEW_BODY_BYTES,
  handlePageview,
  sanitizePath,
  sanitizeReferrerHost,
  deviceTypeFromUa,
  isAllowedPageviewSource,
};
