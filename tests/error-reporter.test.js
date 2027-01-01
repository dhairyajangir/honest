const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { redactSecrets, setErrorReporterConfig, reportError } = require('../src/utils/errorReporter');

test('redactSecrets strips license keys, provider API keys, and bearer tokens', () => {
    const raw = 'Failed with HONEST-ABCD-1234-EFGH, sk-secret123456, AIzaSyDummyKey12345, AQ.Ab8DummyGoogleKeyValue, gsk_test123456, dodo_live_abc123, Bearer tok_xyz999';
    const clean = redactSecrets(raw);
    assert.ok(!clean.includes('HONEST-ABCD-1234-EFGH'));
    assert.ok(!clean.includes('sk-secret123456'));
    assert.ok(!clean.includes('AIzaSyDummyKey12345'));
    assert.ok(!clean.includes('AQ.Ab8DummyGoogleKeyValue'));
    assert.ok(!clean.includes('gsk_test123456'));
    assert.ok(!clean.includes('dodo_live_abc123'));
    assert.ok(!clean.includes('tok_xyz999'));
    assert.ok(clean.includes('HONEST-[REDACTED]'));
    assert.ok(clean.includes('[REDACTED]'));
});

test('reportError writes redacted JSON entry to local errors.log', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-err-test-'));
    setErrorReporterConfig({ version: '1.5.10', logDir: tmpDir });
    reportError({
        source: 'test:unit',
        message: 'Failure for HONEST-1111-2222-3333',
        context: { apiKey: 'sk-testsecret999' },
    });
    const logPath = path.join(tmpDir, 'errors.log');
    assert.ok(fs.existsSync(logPath));
    const entry = JSON.parse(fs.readFileSync(logPath, 'utf8').trim());
    assert.equal(entry.appVersion, '1.5.10');
    assert.equal(entry.source, 'test:unit');
    assert.ok(!entry.message.includes('HONEST-1111-2222-3333'));
    assert.ok(!entry.context.includes('sk-testsecret999'));
    fs.rmSync(tmpDir, { recursive: true, force: true });
});
