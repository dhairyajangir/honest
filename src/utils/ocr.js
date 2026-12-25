const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

function getOcrHelperPath() {
    if (process.resourcesPath) {
        const packagedPath = path.join(process.resourcesPath, 'ocr-darwin');
        if (fs.existsSync(packagedPath)) {
            return packagedPath;
        }
    }
    return path.join(__dirname, '..', 'assets', 'ocr-darwin');
}

function getWindowsOcrScriptPath() {
    return path.join(__dirname, 'scripts', 'ocr-win.ps1');
}

function resolveRunnableWinOcrScript(scriptPath) {
    if (!scriptPath.includes('app.asar')) {
        return scriptPath;
    }
    const unpacked = scriptPath.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(unpacked)) {
        return unpacked;
    }
    const tempScript = path.join(os.tmpdir(), 'honest-ocr-win.ps1');
    fs.copyFileSync(scriptPath, tempScript);
    return tempScript;
}

/**
 * Runs local Vision OCR (macOS Vision / Windows.Media.Ocr) on one or more base64-encoded images.
 *
 * @param {string | string[]} images
 * @returns {Promise<{ success: boolean, text?: string, error?: string }>}
 */
async function extractTextFromImages(images) {
    let command = null;
    let baseArgs = [];
    let spawnOpts = { stdio: ['ignore', 'pipe', 'pipe'] };

    if (process.platform === 'darwin') {
        const helperPath = getOcrHelperPath();
        if (!fs.existsSync(helperPath)) {
            return { success: false, error: 'macOS OCR helper binary not found' };
        }
        command = helperPath;
    } else if (process.platform === 'win32') {
        const bundledScript = getWindowsOcrScriptPath();
        if (!fs.existsSync(bundledScript)) {
            return { success: false, error: 'Windows OCR script not found' };
        }
        command = 'powershell.exe';
        baseArgs = [
            '-WindowStyle', 'Hidden',
            '-NoLogo',
            '-NoProfile',
            '-NonInteractive',
            '-ExecutionPolicy', 'Bypass',
            '-File', resolveRunnableWinOcrScript(bundledScript),
        ];
        spawnOpts = { windowsHide: true, detached: false, stdio: ['ignore', 'pipe', 'pipe'] };
    } else if (process.platform === 'linux') {
        command = 'tesseract';
    } else {
        return { success: false, error: `Local Vision OCR is not supported on ${process.platform}` };
    }

    const imageList = (Array.isArray(images) ? images : [images]).filter(img => typeof img === 'string' && img.length > 0);
    if (imageList.length === 0) {
        return { success: false, error: 'No valid images provided for OCR' };
    }

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-ocr-'));
    const tempFiles = [];

    try {
        for (let i = 0; i < imageList.length; i++) {
            const cleanB64 = imageList[i].replace(/^data:image\/\w+;base64,/, '');
            const filePath = path.join(tempDir, `screen_${i}.jpg`);
            fs.writeFileSync(filePath, Buffer.from(cleanB64, 'base64'));
            tempFiles.push(filePath);
        }

        if (process.platform === 'linux') {
            const chunks = [];
            for (const filePath of tempFiles) {
                const res = await new Promise(resolve => {
                    let stdout = '';
                    let stderr = '';
                    const child = spawn(command, [filePath, 'stdout', '--psm', '6'], spawnOpts);
                    child.stdout.on('data', chunk => {
                        stdout += chunk.toString();
                    });
                    child.stderr.on('data', chunk => {
                        stderr += chunk.toString();
                    });
                    child.on('error', err => {
                        resolve({
                            success: false,
                            error:
                                err.code === 'ENOENT'
                                    ? 'Local OCR on Linux requires tesseract-ocr (e.g. sudo apt install tesseract-ocr).'
                                    : err.message,
                        });
                    });
                    child.on('close', code => {
                        if (code === 0) {
                            resolve({ success: true, text: stdout.trim() });
                        } else {
                            resolve({ success: false, error: stderr.trim() || `tesseract failed with code ${code}` });
                        }
                    });
                });
                if (!res.success) return res;
                if (res.text) chunks.push(res.text);
            }
            const combined = chunks.join('\n').trim();
            return combined ? { success: true, text: combined } : { success: false, error: 'No readable text found on screen' };
        }

        return await new Promise(resolve => {
            let stdout = '';
            let stderr = '';
            const child = spawn(command, [...baseArgs, ...tempFiles], spawnOpts);

            child.stdout.on('data', chunk => {
                stdout += chunk.toString();
            });
            child.stderr.on('data', chunk => {
                stderr += chunk.toString();
            });
            child.on('error', err => {
                resolve({ success: false, error: err.message });
            });
            child.on('close', code => {
                const text = stdout.trim();
                if (code === 0 && text) {
                    resolve({ success: true, text });
                } else if (code === 0) {
                    resolve({ success: false, error: 'No readable text found on screen' });
                } else {
                    resolve({ success: false, error: stderr.trim() || `OCR failed with code ${code}` });
                }
            });
        });
    } finally {
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (_) {}
    }
}

module.exports = {
    getOcrHelperPath,
    extractTextFromImages,
};
