#!/usr/bin/env node
// Fail if site/, docs-notes/, tools/ or CHANGELOG.md were packaged into the app.
// Usage: node scripts/check-packaged-contents.js [out-dir]
const fs = require('node:fs');
const path = require('node:path');

const root = process.argv[2] || 'out';
const forbiddenTopLevel = new Set(['site', 'docs-notes', 'tools', 'CHANGELOG.md']);

function findAsars(dir, found = []) {
    if (!fs.existsSync(dir)) return found;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) findAsars(full, found);
        else if (entry.name.endsWith('.asar')) found.push(full);
    }
    return found;
}

let listPackage;
try {
    ({ listPackage } = require('@electron/asar'));
} catch (_) {
    console.error('@electron/asar is not available; run npm ci first.');
    process.exit(1);
}

const asars = findAsars(root);
if (asars.length === 0) {
    console.error(`No .asar archive found under ${root}; cannot verify packaged contents.`);
    process.exit(1);
}

let failed = false;
for (const asar of asars) {
    const entries = listPackage(asar);
    console.log(`${asar}: ${entries.length} packaged entries`);
    for (const entry of entries) {
        const top = entry.replace(/\\/g, '/').replace(/^\//, '').split('/')[0];
        if (forbiddenTopLevel.has(top)) {
            console.error(`Forbidden packaged content in ${asar}: ${entry}`);
            failed = true;
        }
    }
}
process.exit(failed ? 1 : 0);
