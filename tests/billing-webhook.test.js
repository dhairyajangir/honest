const test = require('node:test');
const assert = require('node:assert/strict');

const SECRET_RAW = 'honest-webhook-secret-key';
const SECRET = `whsec_${Buffer.from(SECRET_RAW).toString('base64')}`;
const PERIOD_END_ISO = '2026-03-15T00:00:00.000Z';
const PERIOD_END = Math.floor(Date.parse(PERIOD_END_ISO) / 1000);

let worker;

function createDb() {
    const licenses = [];
    const links = [];
    const emails = [];
    const attempts = [];
    const receipts = [];
    const errorLogs = [];
    const pageviews = [];
    const statements = [];

    function licenseById(id) {
        return licenses.find(row => row.stripe_subscription_id === id || row.stripe_session_id === id) || null;
    }

    function prepare(sql) {
        const compact = sql.replace(/\s+/g, ' ').trim();
        statements.push(compact);
        return {
            bind(...args) {
                const exec = mode => {
                    if (compact.includes('FROM license_emails')) {
                        return emails.find(row => row.license_key === args[0]) || null;
                    }
                    if (compact.startsWith('INSERT INTO license_emails') && compact.includes('DO NOTHING')) {
                        const [license_key, email, updated_at] = args;
                        if (!emails.some(row => row.license_key === license_key)) {
                            emails.push({ license_key, email, sent_at: null, last_error: null, updated_at });
                        }
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO license_emails') && compact.includes('sent_at = excluded.sent_at')) {
                        const [license_key, email, sent_at, updated_at] = args;
                        const row = emails.find(item => item.license_key === license_key);
                        if (row) Object.assign(row, { email, sent_at, last_error: null, updated_at });
                        else emails.push({ license_key, email, sent_at, last_error: null, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO license_emails') && compact.includes('last_error = excluded.last_error')) {
                        const [license_key, email, last_error, updated_at] = args;
                        const row = emails.find(item => item.license_key === license_key);
                        if (row) Object.assign(row, { email, last_error, updated_at });
                        else emails.push({ license_key, email, sent_at: null, last_error, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('SELECT COUNT(*) AS n FROM license_resend_attempts')) {
                        const [bucket, windowStart] = args;
                        return { n: attempts.filter(row => row.bucket === bucket && row.created_at > windowStart).length };
                    }
                    if (compact.startsWith('INSERT INTO license_resend_attempts')) {
                        attempts.push({ bucket: args[0], created_at: args[1] });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('CREATE TABLE')) {
                        return { meta: { changes: 0 } };
                    }
                    if (compact.startsWith('DELETE FROM webhook_receipts WHERE webhook_id')) {
                        const id = args[0];
                        for (let i = receipts.length - 1; i >= 0; i--) {
                            if (receipts[i].webhook_id === id) receipts.splice(i, 1);
                        }
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('DELETE FROM webhook_receipts')) {
                        const cutoff = args[0];
                        for (let i = receipts.length - 1; i >= 0; i--) {
                            if (receipts[i].received_at < cutoff) receipts.splice(i, 1);
                        }
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO webhook_receipts')) {
                        const [webhook_id, received_at] = args;
                        if (receipts.some(row => row.webhook_id === webhook_id)) {
                            throw new Error('UNIQUE constraint failed: webhook_receipts.webhook_id');
                        }
                        receipts.push({ webhook_id, received_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('SELECT') && compact.includes('WHERE license_key = ?') && !compact.includes('stripe_subscription_id')) {
                        return licenses.find(row => row.license_key === args[0]) || null;
                    }
                    if (compact.includes('used_this_period = used_this_period + 1')) {
                        const [updated_at, license_key] = args;
                        const row = licenses.find(
                            item => item.license_key === license_key && item.status === 'active' && item.used_this_period < item.monthly_limit
                        );
                        if (!row) return { meta: { changes: 0 } };
                        row.used_this_period += 1;
                        row.updated_at = updated_at;
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes('used_this_period = MAX(used_this_period - 1, 0)')) {
                        const [updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        if (row) {
                            row.used_this_period = Math.max(0, row.used_this_period - 1);
                            row.updated_at = updated_at;
                        }
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO usage_logs')) {
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO error_logs')) {
                        errorLogs.push({ created_at: args[7] });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('DELETE FROM error_logs WHERE created_at < ?')) {
                        const cutoff = args[0];
                        let changes = 0;
                        for (let i = errorLogs.length - 1; i >= 0; i--) {
                            if (errorLogs[i].created_at < cutoff) {
                                errorLogs.splice(i, 1);
                                changes++;
                            }
                        }
                        return { meta: { changes } };
                    }
                    if (compact.startsWith('INSERT INTO pageviews')) {
                        pageviews.push({
                            path: args[0],
                            referrer_host: args[1],
                            country: args[2],
                            region: args[3],
                            city: args[4],
                            device_type: args[5],
                        });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('DELETE FROM pageviews WHERE created_at < ?')) {
                        const cutoff = args[0];
                        let changes = 0;
                        for (let i = pageviews.length - 1; i >= 0; i--) {
                            if (pageviews[i].created_at < cutoff) {
                                pageviews.splice(i, 1);
                                changes++;
                            }
                        }
                        return { meta: { changes } };
                    }
                    if (compact.startsWith('DELETE FROM license_resend_attempts')) {
                        const cutoff = args[0];
                        for (let i = attempts.length - 1; i >= 0; i--) {
                            if (attempts[i].created_at <= cutoff) attempts.splice(i, 1);
                        }
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes('lower(email)')) {
                        const email = String(args[0] || '').toLowerCase();
                        const matches = licenses.filter(row => String(row.email || '').toLowerCase() === email && row.status === 'active');
                        return mode === 'all' ? matches : matches[0] || null;
                    }
                    if (compact.startsWith('INSERT INTO enterprise_requests')) {
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes("last_error = 'sending'")) {
                        const [email, updated_at, license_key, staleBefore] = args;
                        const row = emails.find(item => item.license_key === license_key);
                        if (!row || row.sent_at) return { meta: { changes: 0 } };
                        const held = row.last_error === 'sending' && row.updated_at >= staleBefore;
                        if (held) return { meta: { changes: 0 } };
                        Object.assign(row, { email, updated_at, last_error: 'sending' });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('UPDATE license_emails SET sent_at')) {
                        const [sent_at, email, updated_at, license_key] = args;
                        const row = emails.find(item => item.license_key === license_key);
                        Object.assign(row, { sent_at, email, updated_at, last_error: null });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('UPDATE license_emails SET last_error')) {
                        const [last_error, updated_at, license_key] = args;
                        const row = emails.find(item => item.license_key === license_key);
                        if (!row || row.sent_at) return { meta: { changes: 0 } };
                        Object.assign(row, { last_error, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes('FROM licenses WHERE')) {
                        return licenseById(args[0]);
                    }
                    if (compact.startsWith('SELECT subscription_id FROM payment_links')) {
                        return links.find(link => link.payment_id === args[0]) || null;
                    }
                    if (compact.startsWith('SELECT payment_id FROM payment_links')) {
                        return links.find(link => link.subscription_id === args[0]) || null;
                    }
                    if (compact.startsWith('INSERT INTO payment_links')) {
                        const [payment_id, subscription_id, created_at] = args;
                        const existing = links.find(link => link.payment_id === payment_id);
                        if (existing) existing.subscription_id = subscription_id;
                        else links.push({ payment_id, subscription_id, created_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('INSERT INTO licenses')) {
                        const [
                            license_key,
                            stripe_customer_id,
                            stripe_subscription_id,
                            stripe_session_id,
                            email,
                            plan,
                            monthly_limit,
                            period_start,
                            period_end,
                            created_at,
                            updated_at,
                        ] = args;
                        if (licenses.some(row => row.stripe_subscription_id && row.stripe_subscription_id === stripe_subscription_id)) {
                            throw new Error('UNIQUE constraint failed: licenses.stripe_subscription_id');
                        }
                        if (stripe_session_id && licenses.some(row => row.stripe_session_id === stripe_session_id)) {
                            throw new Error('UNIQUE constraint failed: licenses.stripe_session_id');
                        }
                        licenses.push({
                            license_key,
                            stripe_customer_id,
                            stripe_subscription_id,
                            stripe_session_id,
                            email,
                            plan,
                            status: 'active',
                            monthly_limit,
                            used_this_period: 0,
                            period_start,
                            period_end,
                            created_at,
                            updated_at,
                        });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes("status = 'active', monthly_limit")) {
                        const [plan, monthly_limit, period_start, period_end, stripe_subscription_id, stripe_session_id, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, {
                            plan,
                            status: 'active',
                            monthly_limit,
                            period_start,
                            period_end,
                            stripe_subscription_id,
                            stripe_session_id,
                            updated_at,
                        });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('UPDATE licenses SET stripe_session_id')) {
                        const [stripe_session_id, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, { stripe_session_id, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('UPDATE licenses SET status = ?')) {
                        const [status, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, { status, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes('used_this_period = 0')) {
                        const [period_start, period_end, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, { status: 'active', used_this_period: 0, period_start, period_end, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('UPDATE licenses SET plan = ?, monthly_limit = ?')) {
                        const [plan, monthly_limit, period_end, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, { plan, monthly_limit, period_end, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.includes("SET status = 'active', period_end")) {
                        const [period_end, updated_at, license_key] = args;
                        const row = licenses.find(item => item.license_key === license_key);
                        Object.assign(row, { status: 'active', period_end, updated_at });
                        return { meta: { changes: 1 } };
                    }
                    throw new Error(`Unhandled SQL (${mode}): ${compact}`);
                };
                return {
                    async first() {
                        return exec('first');
                    },
                    async run() {
                        const result = exec('run');
                        return result && result.meta ? result : { meta: { changes: 1 } };
                    },
                    async all() {
                        const result = exec('all');
                        return { results: Array.isArray(result) ? result : result ? [result] : [] };
                    },
                };
            },
        };
    }

    return { prepare, licenses, links, emails, attempts, errorLogs, pageviews, statements };
}

function testEnv(db = createDb()) {
    return {
        DODO_WEBHOOK_SECRET: SECRET,
        DODO_PRODUCT_STARTER: 'pdt_starter',
        DODO_PRODUCT_PRO: 'pdt_pro',
        DODO_API_KEY: 'dodo_test_key',
        DODO_ENV: 'test',
        STARTER_LIMIT: '150',
        PRO_LIMIT: '1000',
        SITE_URL: 'https://beinghonest.here',
        DB: db,
    };
}

let webhookCounter = 0;

async function signBody(body, webhookId) {
    const keyBytes = Buffer.from(SECRET_RAW);
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const id = webhookId || `msg_test_${++webhookCounter}`;
    const ts = String(Math.floor(Date.now() / 1000));
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${ts}.${body}`));
    const sig = Buffer.from(mac).toString('base64');
    return {
        'webhook-id': id,
        'webhook-timestamp': ts,
        'webhook-signature': `v1,${sig}`,
    };
}

async function postWebhook(env, event, { sign = true, webhookId } = {}) {
    const body = JSON.stringify(event);
    const headers = { 'content-type': 'application/json' };
    if (sign) Object.assign(headers, await signBody(body, webhookId));
    const response = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/webhook', { method: 'POST', headers, body }),
        env
    );
    return { status: response.status, json: await response.json() };
}

function activeEvent(overrides = {}) {
    return {
        type: 'subscription.active',
        data: {
            payload_type: 'Subscription',
            status: 'active',
            subscription_id: 'sub_pro_1',
            product_id: 'pdt_pro',
            next_billing_date: PERIOD_END_ISO,
            previous_billing_date: '2026-02-15T00:00:00.000Z',
            customer: { customer_id: 'cus_1', email: 'buyer@example.com', name: 'Buyer' },
            metadata: { plan: 'starter' },
            ...overrides,
        },
    };
}

test.before(async () => {
    worker = await import('../cloudflare-billing/src/index.js');
});

test('plan resolution uses the Dodo product and ignores a stale metadata plan', () => {
    const env = testEnv();
    assert.equal(worker.resolvePlanFromProduct(env, { metadata: { plan: 'pro' } }), null);
    assert.equal(worker.resolvePlanFromProduct(env, { product_id: 'pdt_unknown', metadata: { plan: 'starter' } }), null);
    assert.deepEqual(worker.resolvePlanFromProduct(env, { product_id: 'pdt_pro', metadata: { plan: 'starter' } }), {
        plan: 'pro',
        limit: 1000,
    });
    assert.equal(worker.checkoutPlanConfig(env, 'enterprise'), null);
    assert.equal(worker.checkoutPlanConfig(env, 'Starter'), null);
    assert.equal(worker.parseDodoTimestamp(PERIOD_END_ISO), PERIOD_END);
    assert.notEqual(worker.parseDodoTimestamp(PERIOD_END_ISO), Math.floor(Date.now() / 1000) + 30 * 86400);
});

test('health check stays available', async () => {
    const response = await worker.default.fetch(new Request('https://api.beinghonest.here/api/health'), testEnv());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, provider: 'dodopayments' });
});

test('checkout is closed with HTTP 410 and never calls Dodo', async () => {
    const env = testEnv();
    const original = global.fetch;
    let called = false;
    global.fetch = async () => {
        called = true;
        throw new Error('Dodo should not be called');
    };
    try {
        const response = await worker.default.fetch(
            new Request('https://api.beinghonest.here/api/checkout', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ plan: 'starter' }),
            }),
            env
        );
        assert.equal(response.status, 410);
        const body = await response.json();
        assert.equal(body.error, 'New sales are closed. HONEST is going open source.');
        assert.equal(body.url, undefined);
        assert.equal(called, false);
    } finally {
        global.fetch = original;
    }
});

test('payment.succeeded and subscription.active create one Pro license', async () => {
    const env = testEnv();
    const payment = await postWebhook(env, {
        type: 'payment.succeeded',
        data: {
            payload_type: 'Payment',
            payment_id: 'pay_1',
            subscription_id: 'sub_pro_1',
            metadata: { plan: 'starter' },
            customer: { customer_id: 'cus_1', email: 'buyer@example.com', name: 'Buyer' },
        },
    });
    assert.equal(payment.status, 200);
    assert.equal(payment.json.deferred, true);
    assert.equal(env.DB.licenses.length, 0);

    const activated = await postWebhook(env, activeEvent());
    assert.equal(activated.status, 200);
    assert.equal(activated.json.created, true);
    assert.equal(env.DB.licenses.length, 1);
    assert.equal(env.DB.licenses[0].plan, 'pro');
    assert.equal(env.DB.licenses[0].monthly_limit, 1000);
    assert.equal(env.DB.licenses[0].period_end, PERIOD_END);
    assert.equal(env.DB.licenses[0].stripe_subscription_id, 'sub_pro_1');
    assert.equal(env.DB.licenses[0].stripe_session_id, 'pay_1');
    assert.equal(env.DB.licenses[0].status, 'active');

    const again = await postWebhook(env, activeEvent());
    assert.equal(again.json.created, false);
    assert.equal(again.json.licenseKey, activated.json.licenseKey);
    assert.equal(env.DB.licenses.length, 1);

    const replayedPayment = await postWebhook(env, {
        type: 'payment.succeeded',
        data: { payload_type: 'Payment', payment_id: 'pay_1', subscription_id: 'sub_pro_1' },
    });
    assert.equal(replayedPayment.json.created, false);
    assert.equal(env.DB.licenses.length, 1);
});

test('a pending subscription is not provisioned from the webhook or the success lookup', async () => {
    const env = testEnv();
    const pending = await postWebhook(env, activeEvent({ status: 'pending' }));
    assert.equal(pending.json.error, 'pending');
    assert.equal(env.DB.licenses.length, 0);

    const original = global.fetch;
    global.fetch = async () =>
        new Response(
            JSON.stringify({
                subscription_id: 'sub_pending',
                status: 'pending',
                product_id: 'pdt_pro',
                next_billing_date: PERIOD_END_ISO,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
        );
    try {
        const response = await worker.default.fetch(
            new Request('https://api.beinghonest.here/api/checkout/session?subscription_id=sub_pending'),
            env
        );
        assert.equal(response.status, 404);
        assert.equal(env.DB.licenses.length, 0);
    } finally {
        global.fetch = original;
    }
});

test('refunds, payment failure, past_due, pause, and plan changes update the same license', async () => {
    const env = testEnv();
    await postWebhook(env, {
        type: 'payment.succeeded',
        data: { payload_type: 'Payment', payment_id: 'pay_1', subscription_id: 'sub_pro_1' },
    });
    const activated = await postWebhook(env, activeEvent());
    const key = activated.json.licenseKey;
    env.DB.licenses[0].used_this_period = 40;

    const failed = await postWebhook(env, {
        type: 'payment.failed',
        data: { payload_type: 'Payment', payment_id: 'pay_1', subscription_id: 'sub_pro_1', status: 'failed' },
    });
    assert.equal(failed.json.status, 'past_due');
    assert.equal(env.DB.licenses[0].status, 'past_due');
    assert.equal(env.DB.licenses.length, 1);

    const pastDue = await postWebhook(env, {
        type: 'subscription.past_due',
        data: { subscription_id: 'sub_pro_1', status: 'past_due', product_id: 'pdt_pro' },
    });
    assert.equal(pastDue.json.status, 'past_due');

    const paused = await postWebhook(env, {
        type: 'subscription.paused',
        data: { subscription_id: 'sub_pro_1', status: 'paused' },
    });
    assert.equal(paused.json.status, 'paused');
    assert.equal(env.DB.licenses[0].status, 'paused');

    const unpaused = await postWebhook(env, {
        type: 'subscription.unpaused',
        data: { subscription_id: 'sub_pro_1', status: 'active', next_billing_date: PERIOD_END_ISO },
    });
    assert.equal(unpaused.status, 200);
    assert.equal(env.DB.licenses[0].status, 'active');
    assert.equal(env.DB.licenses[0].used_this_period, 40);

    const changed = await postWebhook(env, {
        type: 'subscription.plan_changed',
        data: {
            subscription_id: 'sub_pro_1',
            product_id: 'pdt_starter',
            status: 'active',
            next_billing_date: PERIOD_END_ISO,
            metadata: { plan: 'pro' },
        },
    });
    assert.equal(changed.json.plan, 'starter');
    assert.equal(changed.json.limit, 150);
    assert.equal(env.DB.licenses[0].monthly_limit, 150);
    assert.equal(env.DB.licenses[0].used_this_period, 40);
    assert.equal(env.DB.licenses[0].license_key, key);

    const unknownChange = await postWebhook(env, {
        type: 'subscription.plan_changed',
        data: { subscription_id: 'sub_pro_1', product_id: 'pdt_other', metadata: { plan: 'pro' } },
    });
    assert.equal(unknownChange.json.error, 'unknown_product');
    assert.equal(env.DB.licenses[0].plan, 'starter');
    assert.equal(env.DB.licenses[0].monthly_limit, 150);

    const partial = await postWebhook(env, {
        type: 'refund.succeeded',
        data: { payload_type: 'Refund', payment_id: 'pay_1', refund_id: 'ref_partial', is_partial: true, status: 'succeeded' },
    });
    assert.equal(partial.json.partialRefund, true);
    assert.equal(env.DB.licenses[0].status, 'active');

    const refunded = await postWebhook(env, {
        type: 'refund.succeeded',
        data: { payload_type: 'Refund', payment_id: 'pay_1', refund_id: 'ref_full', is_partial: false, status: 'succeeded' },
    });
    assert.equal(refunded.json.revoked, true);
    assert.equal(env.DB.licenses[0].status, 'canceled');
    assert.equal(env.DB.licenses[0].license_key, key);
});

test('renewal uses the Dodo next billing date and resets usage', async () => {
    const env = testEnv();
    await postWebhook(env, activeEvent());
    env.DB.licenses[0].used_this_period = 12;
    const renewedEnd = '2026-04-15T00:00:00.000Z';
    const renewed = await postWebhook(env, {
        type: 'subscription.renewed',
        data: {
            subscription_id: 'sub_pro_1',
            product_id: 'pdt_pro',
            status: 'active',
            next_billing_date: renewedEnd,
            previous_billing_date: PERIOD_END_ISO,
            payment_id: 'pay_renewal',
        },
    });
    assert.equal(renewed.json.periodEnd, Math.floor(Date.parse(renewedEnd) / 1000));
    assert.equal(env.DB.licenses[0].period_end, Math.floor(Date.parse(renewedEnd) / 1000));
    assert.equal(env.DB.licenses[0].used_this_period, 0);
    assert.equal(env.DB.licenses[0].status, 'active');
    assert.notEqual(env.DB.licenses[0].period_end, Math.floor(Date.now() / 1000) + 30 * 86400);
});

test('a missing webhook secret is reported instead of a signature failure', async () => {
    const env = testEnv();
    env.DODO_WEBHOOK_SECRET = '';
    const errors = [];
    const original = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    try {
        const response = await postWebhook(
            env,
            { type: 'subscription.active', data: { subscription_id: 'sub_x' } },
            { sign: false }
        );
        assert.equal(response.status, 500);
        assert.match(response.json.error, /secret is not configured/i);
        assert.match(errors.join('\n'), /DODO_WEBHOOK_SECRET/);
        assert.equal(env.DB.licenses.length, 0);
    } finally {
        console.error = original;
    }
});

test('an unsigned webhook is rejected', async () => {
    const env = testEnv();
    const response = await postWebhook(env, activeEvent(), { sign: false });
    assert.equal(response.status, 401);
    assert.equal(env.DB.licenses.length, 0);
});

test('success page retries license lookup', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const html = fs.readFileSync(path.join(__dirname, '../docs/success.html'), 'utf8');
    const js = fs.readFileSync(path.join(__dirname, '../docs/success.js'), 'utf8');
    assert.match(html, /success\.js/);
    assert.match(js, /for \(let attempt = 0; attempt < delays\.length; attempt\+\+\)/);
    assert.match(js, /Activating your license/);
    assert.doesNotMatch(js, /\.then\(r => r\.json\(\)\)/);
});

function decodeBase64Url(value) {
    const pad = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
    return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function headerValue(mime, name) {
    const head = mime.split('\r\n\r\n')[0];
    const line = head.split('\r\n').find(item => item.toLowerCase().startsWith(`${name.toLowerCase()}:`));
    return line ? line.slice(name.length + 1).trim() : '';
}

function withGmail(env, { failSend } = {}) {
    worker.resetGmailTokenCache();
    env.GMAIL_CLIENT_ID = 'client-id';
    env.GMAIL_CLIENT_SECRET = 'client-secret';
    env.GMAIL_REFRESH_TOKEN = 'refresh-token';
    const sent = [];
    let tokenCalls = 0;
    const original = global.fetch;
    global.fetch = async (url, init = {}) => {
        const target = String(url);
        if (target === 'https://oauth2.googleapis.com/token') {
            tokenCalls += 1;
            const params = new URLSearchParams(typeof init.body === 'string' ? init.body : '');
            assert.equal(params.get('client_id'), 'client-id');
            assert.equal(params.get('client_secret'), 'client-secret');
            assert.equal(params.get('refresh_token'), 'refresh-token');
            assert.equal(params.get('grant_type'), 'refresh_token');
            return Response.json({ access_token: 'ya29.test', expires_in: 3600, token_type: 'Bearer' });
        }
        if (target === 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send') {
            const auth = init.headers && (init.headers.Authorization || init.headers.authorization);
            assert.equal(auth, 'Bearer ya29.test');
            const payload = JSON.parse(init.body);
            assert.match(payload.raw, /^[A-Za-z0-9_-]+$/);
            const mime = decodeBase64Url(payload.raw);
            if (failSend && failSend()) {
                return Response.json({ error: { message: `smtp down ${mime}` } }, { status: 500 });
            }
            sent.push(mime);
            return Response.json({ id: `gmsg_${sent.length}` });
        }
        return original(url, init);
    };
    return {
        sent,
        tokenCalls: () => tokenCalls,
        restore() {
            global.fetch = original;
            worker.resetGmailTokenCache();
        },
    };
}

async function postJson(env, path, body, headers = {}) {
    const response = await worker.default.fetch(
        new Request(`https://api.beinghonest.here${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
        }),
        env
    );
    return { status: response.status, json: await response.json(), headers: response.headers };
}

test('license email HTML-escapes interpolated values', () => {
    const rendered = worker.renderLicenseEmail(
        { plan: 'pro"><img', license_key: "HONEST-<KEY>&\"'", monthly_limit: 150, email: 'buyer@example.com' },
        'https://beinghonest.here/'
    );
    assert.equal(rendered.subject, 'Your HONEST PRO"><IMG License Key');
    assert.match(rendered.html, /HONEST-&lt;KEY&gt;&amp;&quot;&#39;/);
    assert.match(rendered.html, /PRO&quot;&gt;&lt;IMG/);
    assert.doesNotMatch(rendered.html, /<img/i);
    assert.doesNotMatch(rendered.html, /HONEST-<KEY>/);
});

test('a successful payment emails the license key once through Gmail', async () => {
    const env = testEnv();
    const gmail = withGmail(env);
    try {
        const activated = await postWebhook(env, activeEvent());
        assert.equal(activated.status, 200);
        assert.equal(activated.json.created, true);
        assert.equal(gmail.sent.length, 1);
        assert.equal(gmail.tokenCalls(), 1);
        const mime = gmail.sent[0];
        assert.equal(headerValue(mime, 'From'), 'HONEST <hello@beinghonest.here>');
        assert.equal(headerValue(mime, 'To'), 'buyer@example.com');
        assert.equal(headerValue(mime, 'Reply-To'), 'hello@beinghonest.here');
        assert.match(headerValue(mime, 'Subject'), /Your HONEST PRO License Key/);
        assert.match(headerValue(mime, 'Content-Type'), /multipart\/alternative/);
        assert.match(mime, new RegExp(activated.json.licenseKey));
        assert.match(mime, /Content-Type: text\/plain/);
        assert.match(mime, /Content-Type: text\/html/);
        assert.ok(env.DB.emails[0].sent_at);
        assert.equal(env.DB.emails[0].last_error, null);

        await postWebhook(env, activeEvent());
        await postWebhook(env, {
            type: 'payment.succeeded',
            data: {
                payload_type: 'Payment',
                payment_id: 'pay_1',
                subscription_id: 'sub_pro_1',
                customer: { customer_id: 'cus_1', email: 'buyer@example.com' },
            },
        });
        assert.equal(gmail.sent.length, 1);
        assert.equal(gmail.tokenCalls(), 1);
        assert.equal(env.DB.licenses.length, 1);
    } finally {
        gmail.restore();
    }
});

test('a failed Gmail send keeps the webhook successful and the next delivery sends once', async () => {
    const env = testEnv();
    let fail = true;
    const gmail = withGmail(env, { failSend: () => fail });
    const errors = [];
    const original = console.error;
    console.error = (...args) => errors.push(args.map(String).join(' '));
    try {
        const first = await postWebhook(env, activeEvent());
        assert.equal(first.status, 200);
        assert.equal(first.json.created, true);
        assert.equal(gmail.sent.length, 0);
        assert.equal(env.DB.emails[0].sent_at, null);
        assert.match(env.DB.emails[0].last_error, /smtp down/);
        assert.doesNotMatch(env.DB.emails[0].last_error, new RegExp(first.json.licenseKey));
        assert.doesNotMatch(errors.join('\n'), new RegExp(first.json.licenseKey));

        fail = false;
        const second = await postWebhook(env, activeEvent());
        assert.equal(second.status, 200);
        assert.equal(second.json.created, false);
        assert.equal(gmail.sent.length, 1);
        assert.equal(headerValue(gmail.sent[0], 'To'), 'buyer@example.com');
        assert.match(gmail.sent[0], new RegExp(first.json.licenseKey));
        assert.ok(env.DB.emails[0].sent_at);
        assert.equal(env.DB.emails[0].last_error, null);
        assert.equal(env.DB.licenses.length, 1);
    } finally {
        console.error = original;
        gmail.restore();
    }
});

test('missing Gmail secrets skip sending without failing the webhook', async () => {
    const env = testEnv();
    const errors = [];
    const original = console.error;
    console.error = (...args) => errors.push(args.map(String).join(' '));
    let called = false;
    const originalFetch = global.fetch;
    global.fetch = async () => {
        called = true;
        throw new Error('Gmail should not be called');
    };
    try {
        const activated = await postWebhook(env, activeEvent());
        assert.equal(activated.status, 200);
        assert.equal(activated.json.created, true);
        assert.equal(called, false);
        assert.match(errors.join('\n'), /GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, or GMAIL_REFRESH_TOKEN is not set/);
        assert.equal(env.DB.emails[0].sent_at, null);
        assert.match(env.DB.emails[0].last_error, /Gmail secrets are not configured/);
        assert.doesNotMatch(errors.join('\n'), new RegExp(activated.json.licenseKey));
    } finally {
        global.fetch = originalFetch;
        console.error = original;
    }
});

test('header values with CR or LF are rejected before Gmail is called', () => {
    assert.throws(
        () =>
            worker.buildRawMime({
                to: 'buyer@example.com\r\nBcc: evil@example.com',
                subject: 'Your HONEST license key',
                text: 'key',
                html: '<p>key</p>',
            }),
        /CR or LF/
    );
    const raw = worker.buildRawMime({
        to: 'buyer@example.com',
        subject: 'Your HONEST PROÉ License Key',
        text: 'plain',
        html: '<p>html</p>',
        replyTo: 'hello@beinghonest.here',
        from: 'HONEST <hello@beinghonest.here>',
    });
    const mime = decodeBase64Url(raw);
    assert.match(headerValue(mime, 'Subject'), /^=\?UTF-8\?B\?/);
    assert.doesNotMatch(mime.split('\r\n\r\n')[0], /É/);
});

test('license resend returns the same response whether or not a license exists', async () => {
    const env = testEnv();
    const gmail = withGmail(env);
    const message = "If a license exists for that email, we've sent it.";
    try {
        const missing = await postJson(env, '/api/license/resend', { email: 'nobody@example.com', to: 'evil@example.com' }, { 'CF-Connecting-IP': '203.0.113.10' });
        assert.equal(missing.status, 200);
        assert.deepEqual(missing.json, { message });
        assert.equal(missing.headers.get('access-control-allow-origin'), null);
        assert.equal(missing.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(gmail.sent.length, 0);

        const activated = await postWebhook(env, activeEvent());
        assert.equal(gmail.sent.length, 1);
        const known = await postJson(
            env,
            '/api/license/resend',
            { email: 'Buyer@Example.com', to: 'evil@example.com' },
            { 'CF-Connecting-IP': '203.0.113.11' }
        );
        assert.equal(known.status, 200);
        assert.deepEqual(known.json, missing.json);
        assert.equal(gmail.sent.length, 2);
        assert.equal(headerValue(gmail.sent[1], 'To'), 'buyer@example.com');
        assert.match(gmail.sent[1], new RegExp(activated.json.licenseKey));
        assert.equal(gmail.tokenCalls(), 1);

        const invalid = await postJson(env, '/api/license/resend', { email: 'not-an-email' });
        assert.equal(invalid.status, 400);
    } finally {
        gmail.restore();
    }
});

test('license resend is limited to 3 per hour for an email and for an IP', async () => {
    const env = testEnv();
    const gmail = withGmail(env);
    try {
        await postWebhook(env, activeEvent());
        assert.equal(gmail.sent.length, 1);
        for (let i = 0; i < 3; i++) {
            const response = await postJson(env, '/api/license/resend', { email: 'buyer@example.com' }, { 'CF-Connecting-IP': '203.0.113.20' });
            assert.equal(response.status, 200);
        }
        assert.equal(gmail.sent.length, 4);
        const blockedEmail = await postJson(env, '/api/license/resend', { email: 'buyer@example.com' }, { 'CF-Connecting-IP': '198.51.100.8' });
        assert.equal(blockedEmail.status, 429);
        assert.match(blockedEmail.json.error, /too many requests/i);
        assert.equal(gmail.sent.length, 4);

        for (let i = 0; i < 3; i++) {
            const response = await postJson(env, '/api/license/resend', { email: `none${i}@example.com` }, { 'CF-Connecting-IP': '203.0.113.30' });
            assert.equal(response.status, 200);
            assert.equal(response.json.message, "If a license exists for that email, we've sent it.");
        }
        const blockedIp = await postJson(env, '/api/license/resend', { email: 'none9@example.com' }, { 'CF-Connecting-IP': '203.0.113.30' });
        assert.equal(blockedIp.status, 429);
        assert.equal(gmail.sent.length, 4);
    } finally {
        gmail.restore();
    }
});

test('support intake is closed and points to GitHub issues', async () => {
    const env = testEnv();
    const gmail = withGmail(env);
    try {
        const response = await postJson(env, '/api/support', {
            email: 'buyer@example.com',
            subject: 'License missing',
            message: 'I paid and did not see a key.',
            to: 'evil@example.com',
        });
        assert.equal(response.status, 410);
        assert.match(response.json.error, /github\.com\/dhairyajangir\/honest\/issues/);
        assert.equal(gmail.sent.length, 0);
    } finally {
        gmail.restore();
    }
});

test('browser checkout is limited to the site origins and app calls with no Origin still work', async () => {
    const env = testEnv();
    const checkout = async origin => {
        const headers = { 'content-type': 'application/json' };
        if (origin) headers.Origin = origin;
        const response = await worker.default.fetch(
            new Request('https://api.beinghonest.here/api/checkout', {
                method: 'POST',
                headers,
                body: JSON.stringify({ plan: 'nope' }),
            }),
            env
        );
        return { status: response.status, allow: response.headers.get('access-control-allow-origin'), vary: response.headers.get('vary') };
    };
    const site = await checkout('https://beinghonest.here');
    assert.equal(site.status, 410);
    assert.equal(site.allow, 'https://beinghonest.here');
    assert.match(site.vary, /Origin/);
    const www = await checkout('https://www.beinghonest.here');
    assert.equal(www.status, 410);
    assert.equal(www.allow, 'https://www.beinghonest.here');
    const other = await checkout('https://evil.example');
    assert.equal(other.status, 410);
    assert.equal(other.allow, null);
    const bare = await checkout(null);
    assert.equal(bare.status, 410);
    assert.equal(bare.allow, null);

    const preflight = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/checkout', {
            method: 'OPTIONS',
            headers: { Origin: 'https://beinghonest.here', 'Access-Control-Request-Method': 'POST' },
        }),
        env
    );
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://beinghonest.here');
    const blockedPreflight = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/checkout', {
            method: 'OPTIONS',
            headers: { Origin: 'https://evil.example' },
        }),
        env
    );
    assert.equal(blockedPreflight.headers.get('access-control-allow-origin'), null);

    const verify = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/license/verify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ licenseKey: 'HONEST-ABCD-EFGH-JKLM' }),
        }),
        env
    );
    assert.equal(verify.status, 404);
    assert.equal(verify.headers.get('access-control-allow-origin'), null);

    const webhook = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/webhook', {
            method: 'POST',
            headers: { 'content-type': 'application/json', Origin: 'https://evil.example' },
            body: '{}',
        }),
        env
    );
    assert.equal(webhook.status, 401);
    assert.equal(webhook.headers.get('access-control-allow-origin'), null);
});

test('replaying a signed webhook id does not reset usage', async () => {
    const env = testEnv();
    const activated = await postWebhook(env, activeEvent(), { webhookId: 'msg_activate_once' });
    assert.equal(activated.json.created, true);
    env.DB.licenses[0].used_this_period = 9;
    const renewed = {
        type: 'subscription.renewed',
        data: {
            subscription_id: 'sub_pro_1',
            product_id: 'pdt_pro',
            status: 'active',
            next_billing_date: '2026-04-15T00:00:00.000Z',
            previous_billing_date: PERIOD_END_ISO,
            payment_id: 'pay_renewal_replay',
        },
    };
    const first = await postWebhook(env, renewed, { webhookId: 'msg_renew_once' });
    assert.equal(first.status, 200);
    assert.equal(first.json.duplicate, undefined);
    assert.equal(env.DB.licenses[0].used_this_period, 0);
    env.DB.licenses[0].used_this_period = 9;
    const replay = await postWebhook(env, renewed, { webhookId: 'msg_renew_once' });
    assert.equal(replay.status, 200);
    assert.equal(replay.json.duplicate, true);
    assert.equal(env.DB.licenses[0].used_this_period, 9);
});

test('closed checkout never returns a Dodo payment URL', async () => {
    const env = testEnv();
    const original = global.fetch;
    let called = false;
    global.fetch = async () => {
        called = true;
        return new Response(JSON.stringify({ checkout_url: 'https://checkout.dodopayments.com/session/cks_ok', session_id: 'cks_ok' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    };
    try {
        const response = await worker.default.fetch(
            new Request('https://api.beinghonest.here/api/checkout', {
                method: 'POST',
                headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.77' },
                body: JSON.stringify({ plan: 'starter' }),
            }),
            env
        );
        assert.equal(response.status, 410);
        const body = await response.json();
        assert.equal(body.url, undefined);
        assert.match(body.error, /new sales are closed/i);
        assert.equal(called, false);
    } finally {
        global.fetch = original;
    }
});

test('ai proxy hides an echoed upstream key and refunds a failed call', async () => {
    const env = testEnv();
    const upstreamKey = 'sk-test-deepseek-key-value';
    env.DEEPSEEK_API_KEY = upstreamKey;
    env.DB.licenses.push({
        license_key: 'HONEST-ABCD-EFGH-JKLM',
        plan: 'pro',
        status: 'active',
        monthly_limit: 10,
        used_this_period: 0,
        period_end: PERIOD_END,
    });
    const original = global.fetch;
    const postProxy = () =>
        worker.default.fetch(
            new Request('https://api.beinghonest.here/api/ai/proxy', {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    Authorization: 'Bearer HONEST-ABCD-EFGH-JKLM',
                },
                body: JSON.stringify({ messages: [{ role: 'user', content: 'What is 2 + 2?' }] }),
            }),
            env
        );
    try {
        global.fetch = async () =>
            new Response(JSON.stringify({ error: { message: `rejected ${upstreamKey}` } }), {
                status: 401,
                headers: { 'content-type': 'application/json' },
            });
        const failed = await postProxy();
        const failedText = await failed.text();
        assert.equal(failed.status, 502);
        assert.equal(failedText.includes(upstreamKey), false);
        assert.equal(env.DB.licenses[0].used_this_period, 0);

        global.fetch = async () =>
            new Response(JSON.stringify({ choices: [{ message: { content: `answer ${upstreamKey}` } }] }), {
                status: 200,
                headers: { 'content-type': 'application/json' },
            });
        const ok = await postProxy();
        const okText = await ok.text();
        assert.equal(ok.status, 200);
        assert.equal(okText.includes(upstreamKey), false);
        assert.match(okText, /\[REDACTED\]/);
        assert.equal(env.DB.licenses[0].used_this_period, 1);
    } finally {
        global.fetch = original;
    }
});

test('retention purge deletes error_logs older than 90 days and keeps the boundary row', async () => {
    const db = createDb();
    const env = testEnv(db);
    const now = 1_800_000_000;
    const cutoff = now - worker.ERROR_LOG_RETENTION_DAYS * 24 * 60 * 60;
    assert.equal(worker.ERROR_LOG_RETENTION_DAYS, 90);
    db.errorLogs.push(
        { created_at: cutoff - 1 },
        { created_at: cutoff },
        { created_at: cutoff + 1 },
        { created_at: now }
    );
    const deleted = await worker.purgeOldErrorLogs(env, now);
    assert.equal(deleted, 1);
    assert.deepEqual(
        db.errorLogs.map(row => row.created_at),
        [cutoff, cutoff + 1, now]
    );
    // usage_logs is the per-call billing record and is not purged.
    assert.equal(db.statements.some(sql => sql.startsWith('DELETE FROM usage_logs')), false);
});

test('scheduled handler runs the error_logs retention purge', async () => {
    const db = createDb();
    const env = testEnv(db);
    const now = Math.floor(Date.now() / 1000);
    const day = 24 * 60 * 60;
    db.errorLogs.push({ created_at: now - 91 * day }, { created_at: now - 89 * day }, { created_at: now });
    await worker.default.scheduled({}, env, {});
    assert.deepEqual(
        db.errorLogs.map(row => row.created_at),
        [now - 89 * day, now]
    );
});
