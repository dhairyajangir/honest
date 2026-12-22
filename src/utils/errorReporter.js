const fs = require('fs');
const path = require('path');

const DEFAULT_BILLING_API = 'https://api.beinghonest.here';
const MAX_LOCAL_LOG_BYTES = 512 * 1024;
let installed = false;
let resolvedVersion = '';
let localLogDir = '';
let remoteTelemetryEnabled = true;

function getBillingApiBase() {
    return (process.env.HONEST_BILLING_API || DEFAULT_BILLING_API).replace(/\/$/, '');
}

function redactSecrets(text) {
    return String(text || '')
        .replace(/HONEST-[A-Z0-9-]+/gi, 'HONEST-[REDACTED]')
        .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{10,}|gsk_[A-Za-z0-9_-]{8,}|xai-[A-Za-z0-9_-]{8,}|dodo_(?:live|test)_[A-Za-z0-9._-]+|whsec_[A-Za-z0-9+/=_-]+)\b/g, '[REDACTED]')
        .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

function setErrorReporterConfig({ version, logDir, errorTelemetryEnabled } = {}) {
    if (version) resolvedVersion = String(version);
    if (logDir) localLogDir = String(logDir);
    if (typeof errorTelemetryEnabled === 'boolean') remoteTelemetryEnabled = errorTelemetryEnabled;
}

// Remote error telemetry is on unless the persisted config flag
// (errorTelemetryEnabled in config.json) or the
// HONEST_DISABLE_ERROR_TELEMETRY=1 env var turns it off. Local error
// logging is unaffected either way.
function isRemoteErrorTelemetryEnabled() {
    if (process.env.NODE_TEST_CONTEXT || process.env.HONEST_DISABLE_ERROR_TELEMETRY === '1') {
        return false;
    }
    return remoteTelemetryEnabled;
}

function writeLocalErrorLog(entry) {
    try {
        const dir = localLogDir || (process.env.HOME ? path.join(process.env.HOME, '.honest-logs') : '');
        if (!dir) return;
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        }
        const logPath = path.join(dir, 'errors.log');
        try {
            if (fs.existsSync(logPath) && fs.statSync(logPath).size > MAX_LOCAL_LOG_BYTES) {
                const tail = fs.readFileSync(logPath, 'utf8').slice(-MAX_LOCAL_LOG_BYTES / 2);
                fs.writeFileSync(logPath, tail, { encoding: 'utf8', mode: 0o600 });
            }
        } catch (_) {}
        fs.appendFileSync(logPath, JSON.stringify(entry) + '\n', { encoding: 'utf8', mode: 0o600 });
    } catch (_) {}
}

async function sendRemoteErrorReport(entry) {
    if (!isRemoteErrorTelemetryEnabled()) {
        return;
    }
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        if (timer.unref) timer.unref();
        await fetch(`${getBillingApiBase()}/api/errors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry),
            signal: controller.signal,
        }).catch(() => {});
        clearTimeout(timer);
    } catch (_) {}
}

function reportError({ source = 'app', error = null, message = '', context = '' } = {}) {
    const rawMsg = message || error?.message || (typeof error === 'string' ? error : 'Unknown error');
    const safeMsg = redactSecrets(rawMsg).slice(0, 1000);
    if (!safeMsg) return;

    const safeStack = redactSecrets(error?.stack || '').slice(0, 4000);
    const safeContext = redactSecrets(typeof context === 'string' ? context : JSON.stringify(context || '')).slice(0, 1000);

    const entry = {
        timestamp: new Date().toISOString(),
        appVersion: resolvedVersion || process.env.npm_package_version || '',
        platform: process.platform,
        arch: process.arch,
        source: redactSecrets(source).slice(0, 64),
        message: safeMsg,
        stack: safeStack,
        context: safeContext,
    };

    writeLocalErrorLog(entry);
    void sendRemoteErrorReport(entry);
}

function installGlobalErrorHandlers({ app } = {}) {
    if (installed) return;
    installed = true;

    if (app) {
        try {
            setErrorReporterConfig({
                version: typeof app.getVersion === 'function' ? app.getVersion() : '',
                logDir: typeof app.getPath === 'function' ? app.getPath('userData') : '',
            });
        } catch (_) {}

        app.on('render-process-gone', (_event, _webContents, details) => {
            reportError({
                source: 'electron:render-process-gone',
                message: `Renderer process gone: ${details?.reason || 'unknown'} (exitCode=${details?.exitCode ?? 'n/a'})`,
                context: details,
            });
        });

        app.on('child-process-gone', (_event, details) => {
            reportError({
                source: 'electron:child-process-gone',
                message: `Child process gone: ${details?.type || 'unknown'} — ${details?.reason || 'unknown'}`,
                context: details,
            });
        });
    }

    process.on('uncaughtException', err => {
        console.error('[HONEST] uncaughtException:', err);
        reportError({ source: 'main:uncaughtException', error: err });
    });

    process.on('unhandledRejection', reason => {
        console.error('[HONEST] unhandledRejection:', reason);
        const err = reason instanceof Error ? reason : null;
        reportError({
            source: 'main:unhandledRejection',
            error: err,
            message: err ? err.message : String(reason),
        });
    });
}

module.exports = {
    redactSecrets,
    setErrorReporterConfig,
    isRemoteErrorTelemetryEnabled,
    reportError,
    installGlobalErrorHandlers,
};
