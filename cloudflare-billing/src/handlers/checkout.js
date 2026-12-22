// Checkout creation and post-checkout license lookup routes.
// New sales are closed: POST /api/checkout always returns 410 so a deploy of
// this Worker cannot reopen paid checkout. Existing license lookup stays live.

import { json } from '../http.js';
import { dodoRequest } from '../dodo.js';
import { findLicenseById, licenseResponse, provisionActiveLicense } from '../licenses.js';

const CHECKOUT_CLOSED_ERROR = 'New sales are closed. HONEST is going open source.';

async function handleCheckout() {
  return json({ error: CHECKOUT_CLOSED_ERROR }, 410);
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
  CHECKOUT_CLOSED_ERROR,
};
