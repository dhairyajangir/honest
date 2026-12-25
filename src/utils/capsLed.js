const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

let activeLedProcess = null;
let activeStopFile = null;

function getCapsLedHelperPath() {
    if (process.resourcesPath) {
        const packagedPath = path.join(process.resourcesPath, 'caps-led-darwin');
        if (fs.existsSync(packagedPath)) {
            return packagedPath;
        }
    }
    return path.join(__dirname, '..', 'assets', 'caps-led-darwin');
}

function getWindowsLedScriptPath() {
    return path.join(__dirname, 'scripts', 'caps-led-win.ps1');
}

function resolveRunnableWinScriptPath(scriptPath) {
    if (!scriptPath.includes('app.asar')) {
        return scriptPath;
    }
    const unpacked = scriptPath.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(unpacked)) {
        return unpacked;
    }
    const tempScript = path.join(os.tmpdir(), 'honest-caps-led-win.ps1');
    fs.copyFileSync(scriptPath, tempScript);
    return tempScript;
}

function buildLedCommand(args, { platform = process.platform, stopFile = null } = {}) {
    if (platform === 'darwin') {
        const helperPath = getCapsLedHelperPath();
        return {
            command: helperPath,
            args: [...args],
            checkPath: helperPath,
            missingError: 'Caps Lock LED helper binary not found',
            spawnOpts: { stdio: ['ignore', 'ignore', 'pipe'] },
        };
    }

    if (platform === 'win32') {
        const scriptPath = getWindowsLedScriptPath();
        const psArgs = [
            '-WindowStyle', 'Hidden',
            '-NoLogo',
            '-NoProfile',
            '-NonInteractive',
            '-ExecutionPolicy', 'Bypass',
            '-File', scriptPath,
            ...args,
        ];
        if (stopFile) {
            psArgs.push('-StopFile', stopFile);
        }
        return {
            command: 'powershell.exe',
            args: psArgs,
            checkPath: scriptPath,
            missingError: 'Windows Caps Lock LED script not found',
            spawnOpts: { windowsHide: true, detached: false, stdio: ['ignore', 'ignore', 'pipe'] },
        };
    }

    return null;
}

/**
 * Extracts MCQ option letters (A-E) from an AI response and converts them
 * to Caps Lock LED pulse counts (A=1, B=2, C=3, D=4, E=5).
 *
 * @param {string} text
 * @returns {{ pattern: string, letters: string[] } | null}
 */
function parseMcqAnswerToPattern(text) {
    if (!text || typeof text !== 'string') return null;

    const cleaned = text.replace(/\*\*/g, '').trim();
    if (!cleaned) return null;

    if (/\bUNKNOWN\b/i.test(cleaned)) {
        return { pattern: 'long:5', letters: [] };
    }

    const letters = [];
    const seen = new Set();
    const pushLetter = letter => {
        const upper = letter.toUpperCase();
        if (/^[A-E]$/.test(upper) && !seen.has(upper)) {
            seen.add(upper);
            letters.push(upper);
        }
    };

    const lines = cleaned
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)
        .slice(0, 8);

    // 1. Prefer lines with explicit Answer / Correct option / Option markers
    const explicitLine = lines.find(line => /(?:^|\b)(?:Q\d+\s*:\s*)?(?:Answer|Correct\s*(?:option|answer))\s*(?:is|:)/i.test(line));
    const candidateLines = explicitLine ? [explicitLine] : lines;

    for (const line of candidateLines) {
        const answerMatch = line.match(/(?:^|\b)(?:Q\d+\s*:\s*)?(?:Answer|Correct\s*(?:option|answer))\s*(?:is|:)\s*(.+)$/i);
        const targetSegment = answerMatch ? answerMatch[1] : line;

        const optionPhraseMatches = targetSegment.matchAll(/\boption\s+([A-E])\b/gi);
        for (const m of optionPhraseMatches) {
            pushLetter(m[1]);
        }

        const optionMatches = targetSegment.matchAll(/(?:^|[\s,(])([A-E])(?=\s*(?:[).:\-,]|$|\band\b))/gi);
        for (const m of optionMatches) {
            pushLetter(m[1]);
        }

        if (letters.length > 0) {
            break;
        }
    }

    if (letters.length === 0) {
        return null;
    }

    const counts = letters.map(l => l.charCodeAt(0) - 'A'.charCodeAt(0) + 1);
    return {
        pattern: counts.join(','),
        letters,
    };
}

function stopPulse() {
    if (activeStopFile) {
        try {
            fs.writeFileSync(activeStopFile, 'stop', 'utf8');
        } catch (_) {}
        activeStopFile = null;
    }
    if (activeLedProcess) {
        if (process.platform !== 'win32') {
            try {
                activeLedProcess.kill('SIGTERM');
            } catch (_) {}
        }
        activeLedProcess = null;
    }
}

function runCapsLedCommand(args) {
    let stopFile = null;
    if (process.platform === 'win32') {
        stopFile = path.join(os.tmpdir(), `honest-caps-led-stop-${Date.now()}-${Math.random().toString(36).slice(2)}.flag`);
    }

    const spec = buildLedCommand(args, { platform: process.platform, stopFile });
    if (!spec) {
        return Promise.resolve({ success: false, error: `Caps Lock LED signaling is not supported on ${process.platform}` });
    }

    if (!fs.existsSync(spec.checkPath)) {
        return Promise.resolve({ success: false, error: spec.missingError });
    }

    if (process.platform === 'win32') {
        const runnableScript = resolveRunnableWinScriptPath(spec.checkPath);
        const fileFlagIdx = spec.args.indexOf('-File');
        if (fileFlagIdx !== -1 && spec.args[fileFlagIdx + 1]) {
            spec.args[fileFlagIdx + 1] = runnableScript;
        }
    }

    stopPulse();
    activeStopFile = stopFile;

    return new Promise(resolve => {
        let stderr = '';
        const child = spawn(spec.command, spec.args, spec.spawnOpts);
        activeLedProcess = child;

        const cleanupStopFile = () => {
            if (activeStopFile === stopFile) {
                activeStopFile = null;
            }
            if (stopFile) {
                try {
                    if (fs.existsSync(stopFile)) {
                        fs.unlinkSync(stopFile);
                    }
                } catch (_) {}
            }
        };

        child.stderr.on('data', chunk => {
            stderr += chunk.toString();
        });

        child.on('error', err => {
            if (activeLedProcess === child) activeLedProcess = null;
            cleanupStopFile();
            resolve({ success: false, error: err.message });
        });

        child.on('close', code => {
            if (activeLedProcess === child) activeLedProcess = null;
            cleanupStopFile();
            if (code === 0) {
                resolve({ success: true });
            } else {
                const msg = stderr.trim() || `caps-led exited with code ${code}`;
                resolve({ success: false, error: msg });
            }
        });
    });
}

async function pulseReady() {
    return runCapsLedCommand(['pulse', 'long:1']);
}

async function pulseError() {
    return runCapsLedCommand(['pulse', 'long:5']);
}

async function pulseMcqAnswer(text, { fallbackError = false } = {}) {
    const parsed = parseMcqAnswerToPattern(text);
    if (!parsed) {
        console.warn('[CapsLED] Could not parse MCQ option from response:', String(text || '').slice(0, 120));
        if (fallbackError) {
            return pulseError();
        }
        return { success: false, error: 'No MCQ option (A-E) found in response' };
    }
    console.log(`[CapsLED] Pulsing MCQ option(s) ${parsed.letters.join(',')} -> pattern ${parsed.pattern}`);
    const res = await runCapsLedCommand(['pulse', parsed.pattern]);
    return { ...res, pattern: parsed.pattern, letters: parsed.letters };
}

module.exports = {
    getCapsLedHelperPath,
    getWindowsLedScriptPath,
    buildLedCommand,
    parseMcqAnswerToPattern,
    pulseMcqAnswer,
    pulseReady,
    pulseError,
    stopPulse,
};
