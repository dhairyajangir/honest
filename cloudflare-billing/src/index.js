// HONEST billing Worker entry point: route dispatch plus the scheduled
// retention purge. Implementation lives in modules by concern:
//   http.js          CORS/security headers, JSON responses, body/IP helpers
//   dodo.js          Dodo Payments client, webhook verification, plan ids
//   email.js         license email rendering and Gmail delivery
//   licenses.js      license records and provisioning in D1
//   rate-limit.js    fixed-window rate limiting
//   retention.js     scheduled error_logs and pageviews retention purge
//   handlers/*.js    one module per route group
import { applySiteCors, CORS_HEADERS, json, SITE_BROWSER_PATHS, siteCorsHeaders } from './http.js';
import {
  checkoutPlanConfig,
  collectBillingIds,
  parseDodoTimestamp,
  productIdsFromPayload,
  resolvePlanFromProduct,
} from './dodo.js';
import { buildRawMime, escapeHtml, renderLicenseEmail, resetGmailTokenCache } from './email.js';
import { handleCheckout, handleCheckoutLookup } from './handlers/checkout.js';
import { handleWebhook } from './handlers/webhook.js';
import { handleLicenseResend, handleVerify } from './handlers/license.js';
import { handleAiProxy } from './handlers/proxy.js';
import {
  handleEnterprise,
  handleErrorList,
  handleErrorReport,
  handleSupport,
} from './handlers/site.js';
import { handlePageview } from './handlers/pageview.js';
import {
  ERROR_LOG_RETENTION_DAYS,
  PAGEVIEW_RETENTION_DAYS,
  handleScheduled,
  purgeOldErrorLogs,
  purgeOldPageviews,
} from './retention.js';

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
  ERROR_LOG_RETENTION_DAYS,
  PAGEVIEW_RETENTION_DAYS,
  purgeOldErrorLogs,
  purgeOldPageviews,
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
      else if (url.pathname === '/api/pageview' && request.method === 'POST') response = await handlePageview(request, env);
      else response = json({ error: 'Not found' }, 404);
    } catch (err) {
      console.error('[billing] Unhandled worker error:', err);
      response = json({ error: 'Internal server error' }, 500);
    }
    // Site pages get an origin allowlist; other routes send no CORS origin.
    if (siteBrowser && url.pathname !== '/api/webhook') return applySiteCors(response, request);
    return response;
  },
  async scheduled(event, env) {
    await handleScheduled(event, env);
  },
};
