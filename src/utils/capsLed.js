const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

let activeLedProcess = null;

function getCapsLedHelperPath() {
    if (process.resourcesPath) {
        const packagedPath = path.join(process.resourcesPath, 'caps-led-darwin');
        if (fs.existsSync(packagedPath)) {
            return packagedPath;
        }
    }
    return path.join(__dirname, '..', 'assets', 'caps-led-darwin');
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
    if (activeLedProcess) {
        try {
            activeLedProcess.kill('SIGTERM');
        } catch (_) {}
        activeLedProcess = null;
    }
}

function runCapsLedCommand(args) {
    if (process.platform !== 'darwin') {
        return Promise.resolve({ success: false, error: 'Caps Lock LED signaling is currently macOS-only' });
    }

    const helperPath = getCapsLedHelperPath();
    if (!fs.existsSync(helperPath)) {
        return Promise.resolve({ success: false, error: 'Caps Lock LED helper binary not found' });
    }

    stopPulse();

    return new Promise(resolve => {
        let stderr = '';
        const child = spawn(helperPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
        activeLedProcess = child;

        child.stderr.on('data', chunk => {
            stderr += chunk.toString();
        });

        child.on('error', err => {
            if (activeLedProcess === child) activeLedProcess = null;
            resolve({ success: false, error: err.message });
        });

        child.on('close', code => {
            if (activeLedProcess === child) activeLedProcess = null;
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
    parseMcqAnswerToPattern,
    pulseMcqAnswer,
    pulseReady,
    pulseError,
    stopPulse,
};
