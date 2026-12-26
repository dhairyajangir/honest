// Dodo webhook route: signature check, replay receipts, and event dispatch.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import { json } from '../http.js';
import {
  collectBillingIds,
  customerOf,
  parseDodoTimestamp,
  resolvePlanFromProduct,
  verifyStandardWebhook,
} from '../dodo.js';
import {
  attachPaymentId,
  findLicenseForEvent,
  isConstraintError,
  provisionActiveLicense,
  rememberPaymentLink,
} from '../licenses.js';
import { deliverLicenseEmail } from '../email.js';

const MAX_WEBHOOK_BODY_BYTES = 1024 * 1024;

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

export {
  MAX_WEBHOOK_BODY_BYTES,
  SUSPEND_STATUS,
  setLicenseStatus,
  claimWebhookDelivery,
  releaseWebhookDelivery,
  handleWebhook,
  dispatchWebhookEvent,
};
