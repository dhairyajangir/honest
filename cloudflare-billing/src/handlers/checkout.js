// Checkout creation and post-checkout license lookup routes.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import { clientIp, json, MAX_FORM_BODY_BYTES, readJsonLimited } from '../http.js';
import { checkoutPlanConfig, dodoRequest, isAllowedCheckoutUrl } from '../dodo.js';
import { isThrottled } from '../rate-limit.js';
import { findLicenseById, licenseResponse, provisionActiveLicense } from '../licenses.js';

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

export {
  handleCheckout,
  FAILED_STATUSES,
  handleCheckoutLookup,
};
