const fs = require('fs');
const path = require('path');
const { getConfigDir } = require('../storage');

let logStream = null;
let isFirstEvent = true;
let currentLogPath = null;

function startTransportLog(sessionId) {
    closeTransportLog();

    const logsDirectory = path.join(getConfigDir(), 'logs');
    fs.mkdirSync(logsDirectory, { recursive: true });
    pruneOldLogs(logsDirectory, 20);

    currentLogPath = path.join(logsDirectory, `${sessionId}.json`);
    logStream = fs.createWriteStream(currentLogPath, { flags: 'w' });
    logStream.on('error', function (error) {
        console.error('Transport log stream error:', error.message);
    });
    isFirstEvent = true;
    logStream.write('[\n');

    logTransportEvent('session.started', { sessionId });
    console.log('Transport log:', currentLogPath);
}

// Session transport dumps are debug-only and never cleaned up otherwise. Keep the
// newest `keep`, drop the rest. Sorted by mtime so it survives clock/name changes.
function pruneOldLogs(dir, keep) {
    try {
        const files = fs
            .readdirSync(dir)
            .filter(f => f.endsWith('.json'))
            .map(f => {
                try {
                    return { f, t: fs.statSync(path.join(dir, f)).mtimeMs };
                } catch {
                    return null;
                }
            })
            .filter(Boolean)
            .sort((a, b) => b.t - a.t);
        for (const { f } of files.slice(keep)) {
            try {
                fs.unlinkSync(path.join(dir, f));
            } catch {
                // Ignore if unlinked concurrently or locked
            }
        }
    } catch (error) {
        console.error('Failed to prune transport logs:', error.message);
    }
}

function logTransportEvent(type, data) {
    if (!logStream) {
        return;
    }

    try {
        const event = {
            timestamp: Date.now(),
            type,
            data,
        };
        const prefix = isFirstEvent ? '' : ',\n';
        logStream.write(prefix + JSON.stringify(event));
        isFirstEvent = false;
    } catch (error) {
        console.error('Failed to write transport log event:', error.message);
    }
}

function closeTransportLog() {
    if (!logStream) {
        return;
    }

    logTransportEvent('session.closed', {});
    logStream.end('\n]\n');
    logStream = null;
    currentLogPath = null;
    isFirstEvent = true;
}

module.exports = {
    startTransportLog,
    logTransportEvent,
    closeTransportLog,
};

// Self-check: node src/utils/transportLogger.js
if (require.main === module) {
    const assert = require('assert');
    const os = require('os');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tlog-'));
    for (let i = 0; i < 25; i++) {
        fs.writeFileSync(path.join(tmp, `${i}.json`), '[]');
        fs.utimesSync(path.join(tmp, `${i}.json`), new Date(i * 1000), new Date(i * 1000));
    }
    pruneOldLogs(tmp, 20);
    const left = fs.readdirSync(tmp).sort((a, b) => parseInt(a) - parseInt(b));
    assert.strictEqual(left.length, 20);
    assert.strictEqual(left[0], '5.json'); // oldest 5 (0-4) removed
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log('transportLogger self-check OK');
}
