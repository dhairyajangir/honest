const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeLicenseKey, verifyLicenseKey, sendProxiedAiRequest } = require('../src/utils/license');

test('normalizeLicenseKey trims and uppercases keys', () => {
    assert.equal(normalizeLicenseKey('  honest-abcd-1234-efgh  '), 'HONEST-ABCD-1234-EFGH');
    assert.equal(normalizeLicenseKey(''), '');
    assert.equal(normalizeLicenseKey(null), '');
});

test('verifyLicenseKey rejects empty key without network call', async () => {
    const res = await verifyLicenseKey('   ');
    assert.equal(res.valid, false);
    assert.match(res.error, /required/i);
});

test('sendProxiedAiRequest rejects missing license key', async () => {
    const res = await sendProxiedAiRequest({ licenseKey: '', messages: [{ role: 'user', content: 'hi' }] });
    assert.equal(res.success, false);
    assert.match(res.error, /license key/i);
});
