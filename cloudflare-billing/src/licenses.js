// License records in D1: lookup, payment-link bookkeeping, and provisioning from a paid Dodo event.
// Moved verbatim from the former single-file src/index.js; behavior unchanged.

import {
  collectBillingIds,
  customerOf,
  parseDodoTimestamp,
  resolvePlanFromProduct,
} from './dodo.js';
import { deliverLicenseEmail } from './email.js';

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

const LICENSE_LOOKUP_SQL =
  'SELECT license_key, plan, status, monthly_limit, used_this_period, period_start, period_end, stripe_customer_id, stripe_subscription_id, stripe_session_id, email FROM licenses WHERE stripe_subscription_id = ? OR stripe_session_id = ?';

const LICENSE_KEY_RE = /^HONEST-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

function normalizeLicenseKey(value) {
  return String(value || '').trim().toUpperCase();
}

function isConstraintError(err) {
  const msg = String(err?.message || err || '');
  if (/UNIQUE constraint failed/i.test(msg)) return true;
  return Boolean(err?.cause && isConstraintError(err.cause));
}

async function findLicenseById(env, id) {
  if (!id) return null;
  return env.DB.prepare(LICENSE_LOOKUP_SQL).bind(id, id).first();
}

async function findLicense(env, ids) {
  for (const id of ids) {
    const row = await findLicenseById(env, id);
    if (row) return row;
  }
  return null;
}

async function linkedSubscriptionId(env, paymentId) {
  if (!paymentId) return '';
  try {
    const link = await env.DB.prepare('SELECT subscription_id FROM payment_links WHERE payment_id = ?').bind(paymentId).first();
    return link?.subscription_id || '';
  } catch (err) {
    console.error('[billing] payment_links is missing. Apply cloudflare-billing/schema.sql before taking live payments.', err?.message || err);
    return '';
  }
}

async function linkedPaymentId(env, subscriptionId) {
  if (!subscriptionId) return '';
  try {
    const link = await env.DB.prepare('SELECT payment_id FROM payment_links WHERE subscription_id = ?').bind(subscriptionId).first();
    return link?.payment_id || '';
  } catch (err) {
    console.error('[billing] payment_links is missing. Apply cloudflare-billing/schema.sql before taking live payments.', err?.message || err);
    return '';
  }
}

async function findLicenseForEvent(env, data) {
  const direct = await findLicense(env, collectBillingIds(data));
  if (direct) return direct;
  const paymentId = typeof data?.payment_id === 'string' ? data.payment_id.trim() : '';
  const subscriptionId = await linkedSubscriptionId(env, paymentId);
  if (!subscriptionId) return null;
  return findLicenseById(env, subscriptionId);
}

async function rememberPaymentLink(env, data) {
  const paymentId = typeof data?.payment_id === 'string' ? data.payment_id.trim() : '';
  if (!paymentId) return;
  const subscriptionId = typeof data?.subscription_id === 'string' ? data.subscription_id.trim() : '';
  const now = Math.floor(Date.now() / 1000);
  try {
    await env.DB.prepare(
      `INSERT INTO payment_links (payment_id, subscription_id, created_at) VALUES (?, ?, ?)
       ON CONFLICT(payment_id) DO UPDATE SET subscription_id = excluded.subscription_id`
    )
      .bind(paymentId, subscriptionId || null, now)
      .run();
  } catch (err) {
    console.error('[billing] Could not record payment_id for later refunds. Apply cloudflare-billing/schema.sql.', err?.message || err);
  }
}

async function attachPaymentId(env, row, paymentId) {
  if (!row || !paymentId || paymentId === row.stripe_subscription_id || row.stripe_session_id === paymentId) return row;
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare('UPDATE licenses SET stripe_session_id = ?, updated_at = ? WHERE license_key = ?')
    .bind(paymentId, now, row.license_key)
    .run();
  return { ...row, stripe_session_id: paymentId, updated_at: now };
}

async function provisionActiveLicense(env, data) {
  const status = String(data?.status || 'active').toLowerCase();
  if (status === 'pending') {
    console.error('[billing] Not provisioning a pending Dodo subscription.', {
      subscription_id: data?.subscription_id || null,
    });
    return { ok: false, reason: 'pending' };
  }

  const plan = resolvePlanFromProduct(env, data);
  if (!plan) {
    console.error('[billing] Refusing to provision: Dodo product does not match DODO_PRODUCT_STARTER or DODO_PRODUCT_PRO.', {
      product_id: data?.product_id || null,
      subscription_id: data?.subscription_id || null,
      payment_id: data?.payment_id || null,
    });
    return { ok: false, reason: 'unknown_product' };
  }

  const periodEnd = parseDodoTimestamp(data?.next_billing_date);
  if (!periodEnd) {
    console.error('[billing] Refusing to provision: Dodo payload has no next_billing_date. Not using a 30-day guess.', {
      subscription_id: data?.subscription_id || null,
    });
    return { ok: false, reason: 'missing_period_end' };
  }

  const ids = collectBillingIds(data);
  const subscriptionId = (typeof data?.subscription_id === 'string' && data.subscription_id.trim()) || ids[0] || '';
  if (!subscriptionId) return { ok: false, reason: 'missing_subscription' };

  const paymentId =
    (typeof data?.payment_id === 'string' && data.payment_id.trim()) || (await linkedPaymentId(env, subscriptionId)) || '';
  const now = Math.floor(Date.now() / 1000);
  const existing = await findLicense(env, ids.length ? ids : [subscriptionId]);
  const periodStart =
    parseDodoTimestamp(data?.previous_billing_date) || existing?.period_start || parseDodoTimestamp(data?.created_at) || now;
  const customer = customerOf(data);
  const sessionId = paymentId && paymentId !== subscriptionId ? paymentId : existing?.stripe_session_id || null;

  if (existing) {
    await env.DB.prepare(
      `UPDATE licenses SET plan = ?, status = 'active', monthly_limit = ?, period_start = ?, period_end = ?, stripe_subscription_id = ?, stripe_session_id = ?, updated_at = ? WHERE license_key = ?`
    )
      .bind(plan.plan, plan.limit, periodStart, periodEnd, existing.stripe_subscription_id || subscriptionId, sessionId, now, existing.license_key)
      .run();
    const activated = {
      ...existing,
      plan: plan.plan,
      status: 'active',
      monthly_limit: plan.limit,
      period_start: periodStart,
      period_end: periodEnd,
      stripe_subscription_id: existing.stripe_subscription_id || subscriptionId,
      stripe_session_id: sessionId,
      email: (typeof customer.email === 'string' && customer.email.trim()) || existing.email,
    };
    await deliverLicenseEmail(env, activated);
    return { ok: true, created: false, license: activated };
  }

  const licenseKey = generateLicenseKey();
  try {
    await env.DB.prepare(
      `INSERT INTO licenses (license_key, stripe_customer_id, stripe_subscription_id, stripe_session_id, email, plan, status, monthly_limit, used_this_period, period_start, period_end, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?, ?)`
    )
      .bind(
        licenseKey,
        customer.id || null,
        subscriptionId,
        sessionId,
        customer.email,
        plan.plan,
        plan.limit,
        periodStart,
        periodEnd,
        now,
        now
      )
      .run();
  } catch (err) {
    if (!isConstraintError(err)) throw err;
    const raced = await findLicense(env, [subscriptionId, paymentId].filter(Boolean));
    if (!raced) throw err;
    return provisionActiveLicense(env, data);
  }

  const newLicense = {
    license_key: licenseKey,
    plan: plan.plan,
    status: 'active',
    monthly_limit: plan.limit,
    used_this_period: 0,
    period_start: periodStart,
    period_end: periodEnd,
    stripe_subscription_id: subscriptionId,
    stripe_session_id: sessionId,
    email: customer.email,
  };

  await deliverLicenseEmail(env, newLicense);

  return {
    ok: true,
    created: true,
    license: newLicense,
  };
}

function licenseResponse(row) {
  return {
    licenseKey: row.license_key,
    plan: row.plan,
    status: row.status,
    limit: row.monthly_limit,
    used: row.used_this_period,
    remaining: Math.max(0, row.monthly_limit - row.used_this_period),
    periodEnd: row.period_end,
  };
}

export {
  generateLicenseKey,
  LICENSE_LOOKUP_SQL,
  LICENSE_KEY_RE,
  normalizeLicenseKey,
  isConstraintError,
  findLicenseById,
  findLicense,
  linkedSubscriptionId,
  linkedPaymentId,
  findLicenseForEvent,
  rememberPaymentLink,
  attachPaymentId,
  provisionActiveLicense,
  licenseResponse,
};
