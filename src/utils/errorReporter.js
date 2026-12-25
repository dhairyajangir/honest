const fs = require('fs');
const path = require('path');

const DEFAULT_BILLING_API = 'https://api.beinghonest.here';
const MAX_LOCAL_LOG_BYTES = 512 * 1024;
const PROMPT_COOLDOWN_MS = 60 * 1000;
let installed = false;
let resolvedVersion = '';
let localLogDir = '';
let electronAppRef = null;
let lastPromptAt = 0;
let promptInFlight = false;

function getBillingApiBase() {
    return (process.env.HONEST_BILLING_API || DEFAULT_BILLING_API).replace(/\/$/, '');
}

function redactSecrets(text) {
    return String(text || '')
        .replace(/HONEST-[A-Z0-9-]+/gi, 'HONEST-[REDACTED]')
        .replace(/\b(sk-or-v1-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{10,}|gsk_[A-Za-z0-9_-]{8,}|xai-[A-Za-z0-9_-]{8,}|dodo_(?:live|test)_[A-Za-z0-9._-]+|whsec_[A-Za-z0-9+/=_-]+)\b/g, '[REDACTED]')
        .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

function setErrorReporterConfig({ version, logDir } = {}) {
    if (version) resolvedVersion = String(version);
    if (logDir) localLogDir = String(logDir);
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

function getLocalErrorLogPath() {
    const dir = localLogDir || (process.env.HOME ? path.join(process.env.HOME, '.honest-logs') : '');
    return dir ? path.join(dir, 'errors.log') : '';
}

function readRecentRedactedLogs(maxChars = 3500) {
    try {
        const logPath = getLocalErrorLogPath();
        if (!logPath || !fs.existsSync(logPath)) return '';
        const raw = fs.readFileSync(logPath, 'utf8');
        return redactSecrets(raw.slice(-maxChars));
    } catch (_) {
        return '';
    }
}

async function sendRemoteErrorReport(entry, { userApproved = false } = {}) {
    // Privacy-first: never phone home unless the user explicitly clicked Send Report (or opted in via env)
    if (process.env.NODE_TEST_CONTEXT) {
        return { success: false, error: 'Skipped in test context' };
    }
    if (!userApproved && process.env.HONEST_ENABLE_ERROR_TELEMETRY !== '1') {
        return { success: false, error: 'Telemetry disabled' };
    }
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        if (timer.unref) timer.unref();
        const res = await fetch(`${getBillingApiBase()}/api/errors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry),
            signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) {
            return { success: false, error: `HTTP ${res.status}` };
        }
        return { success: true };
    } catch (err) {
        return { success: false, error: err?.message || 'Network error' };
    }
}

async function submitUserApprovedErrorReport({ source = 'user:report', message = '', stack = '', context = '' } = {}) {
    const recentLogs = readRecentRedactedLogs(3000);
    const combinedContext = [
        context ? redactSecrets(typeof context === 'string' ? context : JSON.stringify(context)) : '',
        recentLogs ? `recentLogs:\n${recentLogs}` : '',
    ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 4000);

    const entry = {
        timestamp: new Date().toISOString(),
        appVersion: resolvedVersion || process.env.npm_package_version || '',
        platform: process.platform,
        arch: process.arch,
        source: redactSecrets(source).slice(0, 64),
        message: redactSecrets(message || 'User-submitted error report').slice(0, 1000),
        stack: redactSecrets(stack).slice(0, 4000),
        context: combinedContext,
    };
    return sendRemoteErrorReport(entry, { userApproved: true });
}

function isCrashOrUnexpectedSource(source) {
    return (
        source === 'main:uncaughtException' ||
        source === 'main:unhandledRejection' ||
        source === 'electron:render-process-gone' ||
        source === 'electron:child-process-gone' ||
        source === 'renderer:window-error'
    );
}

function promptUserToReportError(entry) {
    if (
        !electronAppRef ||
        process.env.NODE_TEST_CONTEXT ||
        process.env.BSDK_SMOKE_TEST === '1' ||
        promptInFlight ||
        Date.now() - lastPromptAt < PROMPT_COOLDOWN_MS
    ) {
        return;
    }
    try {
        if (typeof electronAppRef.isReady === 'function' && !electronAppRef.isReady()) return;
        const { dialog, BrowserWindow } = require('electron');
        if (!dialog || typeof dialog.showMessageBox !== 'function') return;

        promptInFlight = true;
        lastPromptAt = Date.now();
        const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows().find(w => !w.isDestroyed()) || null;
        const opts = {
            type: 'warning',
            buttons: ['Send Error Report', 'Dismiss'],
            defaultId: 0,
            cancelId: 1,
            title: 'HONEST — Report Unexpected Error',
            message: 'HONEST encountered an unexpected error.',
            detail: `${entry.message}\n\nWould you like to send this redacted error report and recent logs to the HONEST developer? All API keys and secrets are stripped before sending.`,
        };
        const showPromise = win ? dialog.showMessageBox(win, opts) : dialog.showMessageBox(opts);
        showPromise
            .then(async result => {
                if (result && result.response === 0) {
                    const sent = await submitUserApprovedErrorReport(entry);
                    if (!sent.success && win && !win.isDestroyed()) {
                        dialog
                            .showMessageBox(win, {
                                type: 'info',
                                buttons: ['OK'],
                                title: 'HONEST — Error Report',
                                message: 'Could not reach the report server.',
                                detail: `Saved locally to ${getLocalErrorLogPath() || 'errors.log'} (${sent.error || 'offline'}).`,
                            })
                            .catch(() => {});
                    }
                }
            })
            .catch(() => {})
            .finally(() => {
                promptInFlight = false;
            });
    } catch (_) {
        promptInFlight = false;
    }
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
    if (isCrashOrUnexpectedSource(entry.source)) {
        promptUserToReportError(entry);
    }
}

function installGlobalErrorHandlers({ app } = {}) {
    if (installed) return;
    installed = true;

    if (app) {
        electronAppRef = app;
        try {
            setErrorReporterConfig({
                version: typeof app.getVersion === 'function' ? app.getVersion() : '',
                logDir: typeof app.getPath === 'function' ? app.getPath('userData') : '',
            });
        } catch (_) {}

        app.on('render-process-gone', (_event, webContents, details) => {
            reportError({
                source: 'electron:render-process-gone',
                message: `Renderer process gone: ${details?.reason || 'unknown'} (exitCode=${details?.exitCode ?? 'n/a'})`,
                context: details,
            });
            if (details?.reason !== 'clean-exit' && webContents && !webContents.isDestroyed()) {
                setTimeout(() => {
                    try {
                        if (!webContents.isDestroyed()) {
                            webContents.reloadIgnoringCache();
                        }
                    } catch (_) {}
                }, 250).unref?.();
            }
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
    reportError,
    submitUserApprovedErrorReport,
    installGlobalErrorHandlers,
};
