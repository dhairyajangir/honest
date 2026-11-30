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

/**
 * Runs local macOS Vision OCR on one or more base64-encoded images.
 *
 * @param {string | string[]} images
 * @returns {Promise<{ success: boolean, text?: string, error?: string }>}
 */
async function extractTextFromImages(images) {
    if (process.platform !== 'darwin') {
        return { success: false, error: 'Local Vision OCR is currently macOS-only' };
    }

    const helperPath = getOcrHelperPath();
    if (!fs.existsSync(helperPath)) {
        return { success: false, error: 'macOS OCR helper binary not found' };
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

        return await new Promise(resolve => {
            let stdout = '';
            let stderr = '';
            const child = spawn(helperPath, tempFiles, { stdio: ['ignore', 'pipe', 'pipe'] });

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
