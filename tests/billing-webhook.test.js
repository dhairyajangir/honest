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

    function licenseById(id) {
        return licenses.find(row => row.stripe_subscription_id === id || row.stripe_session_id === id) || null;
    }

    function prepare(sql) {
        const compact = sql.replace(/\s+/g, ' ').trim();
        return {
            bind(...args) {
                const exec = mode => {
                    if (compact.includes('FROM license_emails')) {
                        return emails.find(row => row.license_key === args[0]) || null;
                    }
                    if (compact.startsWith('INSERT INTO license_emails')) {
                        const [license_key, email, updated_at] = args;
                        if (!emails.some(row => row.license_key === license_key)) {
                            emails.push({ license_key, email, sent_at: null, last_error: null, updated_at });
                        }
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
                };
            },
        };
    }

    return { prepare, licenses, links, emails };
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

async function signBody(body) {
    const keyBytes = Buffer.from(SECRET_RAW);
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const id = 'msg_test';
    const ts = String(Math.floor(Date.now() / 1000));
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${ts}.${body}`));
    const sig = Buffer.from(mac).toString('base64');
    return {
        'webhook-id': id,
        'webhook-timestamp': ts,
        'webhook-signature': `v1,${sig}`,
    };
}

async function postWebhook(env, event, { sign = true } = {}) {
    const body = JSON.stringify(event);
    const headers = { 'content-type': 'application/json' };
    if (sign) Object.assign(headers, await signBody(body));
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

test('checkout rejects an unknown plan before calling Dodo', async () => {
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
                body: JSON.stringify({ plan: 'special' }),
            }),
            env
        );
        assert.equal(response.status, 400);
        const body = await response.json();
        assert.match(body.error, /unknown plan/i);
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
    assert.match(html, /for \(let attempt = 0; attempt < delays\.length; attempt\+\+\)/);
    assert.match(html, /Activating your license/);
    assert.match(html, /We emailed it to the address you used at checkout/);
    assert.match(html, /res\.status === 402/);
    assert.match(html, /showPending/);
    assert.doesNotMatch(html, /\.then\(r => r\.json\(\)\)/);
});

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

test('a successful payment emails the license key once', async () => {
    const env = testEnv();
    const sent = [];
    env.EMAIL = {
        async send(message) {
            sent.push(message);
            return { messageId: `m${sent.length}` };
        },
    };
    const activated = await postWebhook(env, activeEvent());
    assert.equal(activated.status, 200);
    assert.equal(activated.json.created, true);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'buyer@example.com');
    assert.deepEqual(sent[0].from, { email: 'hello@beinghonest.here', name: 'HONEST' });
    assert.equal(sent[0].replyTo, 'hello@beinghonest.here');
    assert.match(sent[0].subject, /Your HONEST PRO License Key/);
    assert.match(sent[0].text, new RegExp(activated.json.licenseKey));
    assert.match(sent[0].html, new RegExp(activated.json.licenseKey));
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
    assert.equal(sent.length, 1);
    assert.equal(env.DB.licenses.length, 1);
});

test('a failed license email keeps the webhook successful and the next delivery sends once', async () => {
    const env = testEnv();
    let fail = true;
    const sent = [];
    env.EMAIL = {
        async send(message) {
            if (fail) throw new Error(`smtp down ${message.text}`);
            sent.push(message);
            return { messageId: 'm-retry' };
        },
    };
    const errors = [];
    const original = console.error;
    console.error = (...args) => errors.push(args.map(String).join(' '));
    try {
        const first = await postWebhook(env, activeEvent());
        assert.equal(first.status, 200);
        assert.equal(first.json.created, true);
        assert.equal(sent.length, 0);
        assert.equal(env.DB.emails[0].sent_at, null);
        assert.match(env.DB.emails[0].last_error, /smtp down/);
        assert.doesNotMatch(env.DB.emails[0].last_error, new RegExp(first.json.licenseKey));
        assert.doesNotMatch(errors.join('\n'), new RegExp(first.json.licenseKey));

        fail = false;
        const second = await postWebhook(env, activeEvent());
        assert.equal(second.status, 200);
        assert.equal(second.json.created, false);
        assert.equal(sent.length, 1);
        assert.equal(sent[0].to, 'buyer@example.com');
        assert.match(sent[0].text, new RegExp(first.json.licenseKey));
        assert.ok(env.DB.emails[0].sent_at);
        assert.equal(env.DB.emails[0].last_error, null);
        assert.equal(env.DB.licenses.length, 1);
    } finally {
        console.error = original;
    }
});

test('a missing EMAIL binding skips sending without failing the webhook', async () => {
    const env = testEnv();
    const errors = [];
    const original = console.error;
    console.error = (...args) => errors.push(args.map(String).join(' '));
    try {
        const activated = await postWebhook(env, activeEvent());
        assert.equal(activated.status, 200);
        assert.equal(activated.json.created, true);
        assert.match(errors.join('\n'), /EMAIL binding is not configured/);
        assert.equal(env.DB.emails[0].sent_at, null);
        assert.match(env.DB.emails[0].last_error, /EMAIL binding is not configured/);
        assert.doesNotMatch(errors.join('\n'), new RegExp(activated.json.licenseKey));
    } finally {
        console.error = original;
    }
});
