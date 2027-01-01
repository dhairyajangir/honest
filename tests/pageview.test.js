const test = require('node:test');
const assert = require('node:assert/strict');

let worker;

function createDb() {
    const pageviews = [];
    const attempts = [];
    const statements = [];

    function prepare(sql) {
        const compact = sql.replace(/\s+/g, ' ').trim();
        statements.push(compact);
        return {
            bind(...args) {
                const exec = () => {
                    if (compact.startsWith('SELECT COUNT(*) AS n FROM license_resend_attempts')) {
                        const [bucket, windowStart] = args;
                        return { n: attempts.filter(row => row.bucket === bucket && row.created_at > windowStart).length };
                    }
                    if (compact.startsWith('INSERT INTO license_resend_attempts')) {
                        attempts.push({ bucket: args[0], created_at: args[1] });
                        return { meta: { changes: 1 } };
                    }
                    if (compact.startsWith('DELETE FROM license_resend_attempts')) {
                        return { meta: { changes: 0 } };
                    }
                    if (compact.startsWith('INSERT INTO pageviews')) {
                        const row = {
                            path: args[0],
                            referrer_host: args[1],
                            country: args[2],
                            region: args[3],
                            city: args[4],
                            device_type: args[5],
                            created_at: '2026-12-27 00:00:00',
                        };
                        pageviews.push(row);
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
                    if (compact.startsWith('DELETE FROM error_logs WHERE created_at < ?')) {
                        return { meta: { changes: 0 } };
                    }
                    throw new Error(`Unhandled SQL: ${compact}`);
                };
                return {
                    async first() {
                        return exec();
                    },
                    async run() {
                        const result = exec();
                        return result && result.meta ? result : { meta: { changes: 1 } };
                    },
                    async all() {
                        const result = exec();
                        return { results: Array.isArray(result) ? result : result ? [result] : [] };
                    },
                };
            },
        };
    }

    return { prepare, pageviews, attempts, statements };
}

function testEnv(db = createDb()) {
    return { DB: db };
}

function pageviewRequest({
    origin = 'https://beinghonest.here',
    referer,
    body = { path: '/privacy', referrer: '' },
    contentType = 'application/json',
    cf = { country: 'IN', region: 'Rajasthan', city: 'Jaipur' },
    ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
    method = 'POST',
    rawBody,
} = {}) {
    const headers = {};
    if (origin) headers.Origin = origin;
    if (referer) headers.Referer = referer;
    if (contentType) headers['Content-Type'] = contentType;
    if (ua) headers['User-Agent'] = ua;
    const request = new Request('https://api.beinghonest.here/api/pageview', {
        method,
        headers,
        body: method === 'POST' ? (rawBody !== undefined ? rawBody : JSON.stringify(body)) : undefined,
    });
    if (cf) request.cf = cf;
    return request;
}

test.before(async () => {
    worker = await import('../cloudflare-billing/src/index.js');
});

test('valid beacon stores GeoIP, path, and device type and returns 204', async () => {
    const db = createDb();
    const env = testEnv(db);
    const response = await worker.default.fetch(
        pageviewRequest({
            body: { path: '/use-cases/sales-calls', referrer: 'https://news.ycombinator.com/item?id=1' },
        }),
        env
    );
    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://beinghonest.here');
    assert.equal(db.pageviews.length, 1);
    assert.deepEqual(db.pageviews[0], {
        path: '/use-cases/sales-calls',
        referrer_host: 'news.ycombinator.com',
        country: 'IN',
        region: 'Rajasthan',
        city: 'Jaipur',
        device_type: 'desktop',
        created_at: '2026-12-27 00:00:00',
    });
    const insert = db.statements.find(sql => sql.startsWith('INSERT INTO pageviews'));
    assert.ok(insert);
    assert.equal(insert.includes('ip'), false);
    assert.equal(/user.?agent/i.test(insert), false);
});

test('sendBeacon text/plain body is accepted', async () => {
    const db = createDb();
    const response = await worker.default.fetch(
        pageviewRequest({
            contentType: 'text/plain;charset=UTF-8',
            body: { path: '/', referrer: 'https://www.google.com/' },
            ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        }),
        testEnv(db)
    );
    assert.equal(response.status, 204);
    assert.equal(db.pageviews[0].path, '/');
    assert.equal(db.pageviews[0].referrer_host, 'www.google.com');
    assert.equal(db.pageviews[0].device_type, 'mobile');
});

test('query strings and hashes are stripped from path', async () => {
    const db = createDb();
    const response = await worker.default.fetch(
        pageviewRequest({ body: { path: '/compare?utm_source=x&ref=1#pricing', referrer: '' } }),
        testEnv(db)
    );
    assert.equal(response.status, 204);
    assert.equal(db.pageviews[0].path, '/compare');
});

test('same-site and invalid referrers are stored as NULL', async () => {
    const db = createDb();
    const env = testEnv(db);
    for (const referrer of [
        'https://beinghonest.here/privacy',
        'https://www.beinghonest.here/',
        'not a url',
        '',
        'javascript:alert(1)',
    ]) {
        const response = await worker.default.fetch(pageviewRequest({ body: { path: '/terms', referrer } }), env);
        assert.equal(response.status, 204);
    }
    assert.equal(db.pageviews.length, 5);
    for (const row of db.pageviews) assert.equal(row.referrer_host, null);
});

test('external referrer hostname is kept and same-site origin still records the view', async () => {
    const db = createDb();
    const response = await worker.default.fetch(
        pageviewRequest({
            origin: 'https://www.beinghonest.here',
            body: { path: '/', referrer: 'https://github.com/dhairyajangir/honest' },
            cf: { country: 'US', region: 'California', city: 'San Francisco' },
        }),
        testEnv(db)
    );
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://www.beinghonest.here');
    assert.equal(db.pageviews[0].referrer_host, 'github.com');
    assert.equal(db.pageviews[0].country, 'US');
    assert.equal(db.pageviews[0].region, 'California');
    assert.equal(db.pageviews[0].city, 'San Francisco');
});

test('missing request.cf fields store NULL geo values', async () => {
    const db = createDb();
    const request = pageviewRequest({ cf: null, body: { path: '/legal', referrer: '' } });
    const response = await worker.default.fetch(request, testEnv(db));
    assert.equal(response.status, 204);
    assert.equal(db.pageviews[0].country, null);
    assert.equal(db.pageviews[0].region, null);
    assert.equal(db.pageviews[0].city, null);
});

test('tablet user agents are classified without storing the UA string', async () => {
    const db = createDb();
    const response = await worker.default.fetch(
        pageviewRequest({
            body: { path: '/', referrer: '' },
            ua: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
        }),
        testEnv(db)
    );
    assert.equal(response.status, 204);
    assert.equal(db.pageviews[0].device_type, 'tablet');
    assert.equal(JSON.stringify(db.pageviews[0]).includes('iPad'), false);
});

test('rejected origin cannot insert a pageview', async () => {
    const db = createDb();
    const env = testEnv(db);
    const evil = await worker.default.fetch(pageviewRequest({ origin: 'https://evil.example' }), env);
    assert.equal(evil.status, 403);
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    const bare = await worker.default.fetch(pageviewRequest({ origin: null }), env);
    assert.equal(bare.status, 403);
    const spoofedReferer = await worker.default.fetch(
        pageviewRequest({ origin: null, referer: 'https://evil.example/' }),
        env
    );
    assert.equal(spoofedReferer.status, 403);
    assert.equal(db.pageviews.length, 0);
});

test('Referer from the site is accepted when Origin is absent', async () => {
    const db = createDb();
    const response = await worker.default.fetch(
        pageviewRequest({ origin: null, referer: 'https://beinghonest.here/compare' }),
        testEnv(db)
    );
    assert.equal(response.status, 204);
    assert.equal(db.pageviews.length, 1);
});

test('OPTIONS preflight is allowed for the site origin and blocked otherwise', async () => {
    const env = testEnv();
    const allowed = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/pageview', {
            method: 'OPTIONS',
            headers: { Origin: 'https://beinghonest.here', 'Access-Control-Request-Method': 'POST' },
        }),
        env
    );
    assert.equal(allowed.status, 204);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://beinghonest.here');
    const blocked = await worker.default.fetch(
        new Request('https://api.beinghonest.here/api/pageview', {
            method: 'OPTIONS',
            headers: { Origin: 'https://evil.example' },
        }),
        env
    );
    assert.equal(blocked.status, 204);
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
});

test('oversized and invalid bodies are rejected', async () => {
    const db = createDb();
    const env = testEnv(db);
    const oversized = await worker.default.fetch(
        pageviewRequest({ rawBody: JSON.stringify({ path: '/', pad: 'x'.repeat(2000) }) }),
        env
    );
    assert.equal(oversized.status, 413);
    const invalid = await worker.default.fetch(pageviewRequest({ rawBody: '{not json' }), env);
    assert.equal(invalid.status, 400);
    const badPath = await worker.default.fetch(pageviewRequest({ body: { path: 'https://evil.example/', referrer: '' } }), env);
    assert.equal(badPath.status, 400);
    const missingPath = await worker.default.fetch(pageviewRequest({ body: { referrer: '' } }), env);
    assert.equal(missingPath.status, 400);
    assert.equal(db.pageviews.length, 0);
});

test('pageview intake is rate limited per client IP', async () => {
    const db = createDb();
    const env = testEnv(db);
    for (let i = 0; i < 180; i++) {
        const response = await worker.default.fetch(pageviewRequest({ body: { path: '/', referrer: '' } }), env);
        assert.equal(response.status, 204);
    }
    const blocked = await worker.default.fetch(pageviewRequest({ body: { path: '/', referrer: '' } }), env);
    assert.equal(blocked.status, 429);
    assert.equal(db.pageviews.length, 180);
});

test('pageview retention purge deletes rows older than 90 days and keeps the boundary row', async () => {
    const db = createDb();
    const env = testEnv(db);
    const nowMs = Date.parse('2026-12-27T12:00:00Z');
    const cutoffMs = nowMs - worker.PAGEVIEW_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const stamp = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
    assert.equal(worker.PAGEVIEW_RETENTION_DAYS, 90);
    db.pageviews.push(
        { created_at: stamp(cutoffMs - 1000) },
        { created_at: stamp(cutoffMs) },
        { created_at: stamp(cutoffMs + 1000) },
        { created_at: stamp(nowMs) }
    );
    const deleted = await worker.purgeOldPageviews(env, nowMs);
    assert.equal(deleted, 1);
    assert.deepEqual(
        db.pageviews.map(row => row.created_at),
        [stamp(cutoffMs), stamp(cutoffMs + 1000), stamp(nowMs)]
    );
});

test('scheduled handler also purges pageviews older than 90 days', async () => {
    const db = createDb();
    const env = testEnv(db);
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const stamp = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
    db.pageviews.push({ created_at: stamp(now - 91 * day) }, { created_at: stamp(now - 89 * day) }, { created_at: stamp(now) });
    await worker.default.scheduled({}, env, {});
    assert.deepEqual(
        db.pageviews.map(row => row.created_at),
        [stamp(now - 89 * day), stamp(now)]
    );
});
