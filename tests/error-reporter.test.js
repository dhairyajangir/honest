const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { redactSecrets, setErrorReporterConfig, isRemoteErrorTelemetryEnabled, reportError } = require('../src/utils/errorReporter');

test('redactSecrets strips license keys, provider API keys, and bearer tokens', () => {
    const raw = 'Failed with HONEST-ABCD-1234-EFGH, sk-secret123456, AIzaSyDummyKey12345, gsk_test123456, dodo_live_abc123, Bearer tok_xyz999';
    const clean = redactSecrets(raw);
    assert.ok(!clean.includes('HONEST-ABCD-1234-EFGH'));
    assert.ok(!clean.includes('sk-secret123456'));
    assert.ok(!clean.includes('AIzaSyDummyKey12345'));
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

test('remote error telemetry honours the persisted opt-out flag', () => {
    // Tests run under NODE_TEST_CONTEXT, which always suppresses remote
    // sends; clear it here to exercise the config flag itself.
    const saved = process.env.NODE_TEST_CONTEXT;
    delete process.env.NODE_TEST_CONTEXT;
    try {
        setErrorReporterConfig({ errorTelemetryEnabled: true });
        assert.equal(isRemoteErrorTelemetryEnabled(), true);
        setErrorReporterConfig({ errorTelemetryEnabled: false });
        assert.equal(isRemoteErrorTelemetryEnabled(), false);
        setErrorReporterConfig({ errorTelemetryEnabled: true });
        process.env.HONEST_DISABLE_ERROR_TELEMETRY = '1';
        assert.equal(isRemoteErrorTelemetryEnabled(), false);
    } finally {
        delete process.env.HONEST_DISABLE_ERROR_TELEMETRY;
        if (saved !== undefined) process.env.NODE_TEST_CONTEXT = saved;
        setErrorReporterConfig({ errorTelemetryEnabled: true });
    }
});

test('settings UI telemetry toggle persists and applies without restart', () => {
    const customizeSource = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'components', 'views', 'CustomizeView.js'),
        'utf8',
    );
    const mainSource = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'index.js'),
        'utf8',
    );

    // The Privacy & Data section renders a switch bound to the persisted
    // flag (default on, matching storage defaults) and saves via config.
    assert.ok(customizeSource.includes('errorTelemetryEnabled'));
    assert.match(customizeSource, /role="switch"/);
    assert.match(
        customizeSource,
        /updateConfig\(\s*['"]errorTelemetryEnabled['"]/,
    );
    assert.match(
        customizeSource,
        /config\?\.errorTelemetryEnabled !== false/,
    );

    // The main process applies config changes to the live error reporter,
    // so toggling takes effect without restarting the app.
    assert.match(mainSource, /key === "errorTelemetryEnabled"/);
    assert.match(
        mainSource,
        /setErrorReporterConfig\(\{ errorTelemetryEnabled: value !== false \}\)/,
    );
    // Saved opt-out is applied before global handlers are installed.
    const earlyApply = mainSource.indexOf(
        'errorTelemetryEnabled: storage.getConfig().errorTelemetryEnabled !== false',
    );
    const installHandlers = mainSource.indexOf('installGlobalErrorHandlers({ app })');
    assert.ok(earlyApply !== -1 && installHandlers !== -1 && earlyApply < installHandlers);
});
