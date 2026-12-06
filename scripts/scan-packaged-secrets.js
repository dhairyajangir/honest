#!/usr/bin/env node
// Fails the build when a packaged app (or a source tree) contains a live-looking
// provider API key. Placeholders such as "sk-..." and "AIza..." are too short to match.
const fs = require('fs');
const path = require('path');

const KEY_PATTERNS = [
    /sk-[A-Za-z0-9_-]{24,}/g,
    /AIza[0-9A-Za-z_-]{30,}/g,
    /gsk_[A-Za-z0-9]{20,}/g,
    /xai-[A-Za-z0-9]{20,}/g,
];

const TEXT_EXT = new Set([
    '.js',
    '.mjs',
    '.cjs',
    '.html',
    '.css',
    '.json',
    '.md',
    '.yml',
    '.yaml',
    '.plist',
    '.ps1',
    '.c',
    '.swift',
    '.txt',
    '.xml',
    '.svg',
    '.example',
]);

function findEmbeddedKeyMatches(text) {
    const matches = [];
    for (const pattern of KEY_PATTERNS) {
        pattern.lastIndex = 0;
        const found = text.match(pattern);
        if (found) matches.push(...found);
    }
    return matches;
}

function redact(match) {
    const prefix = match.slice(0, 4);
    return `${prefix}… (${match.length} chars)`;
}

function looksBinary(buf) {
    const sample = buf.subarray(0, 8000);
    return sample.includes(0);
}

function walk(dir, acc) {
    if (!fs.existsSync(dir)) return;
    const stat = fs.statSync(dir);
    if (stat.isFile()) {
        acc.push(dir);
        return;
    }
    for (const name of fs.readdirSync(dir)) {
        if (name === 'node_modules' || name === '.git') continue;
        walk(path.join(dir, name), acc);
    }
}

function scanPath(root) {
    const files = [];
    walk(root, files);
    const asars = files.filter(file => file.endsWith('.asar'));
    const targets = asars.length > 0 ? asars : files;
    const hits = [];
    let scanned = 0;

    for (const file of targets) {
        const isAsar = file.endsWith('.asar');
        if (!isAsar && asars.length === 0) {
            const ext = path.extname(file).toLowerCase();
            if (ext && !TEXT_EXT.has(ext)) continue;
        }
        let buf;
        try {
            buf = fs.readFileSync(file);
        } catch {
            continue;
        }
        if (!isAsar && looksBinary(buf)) continue;
        scanned += 1;
        for (const match of findEmbeddedKeyMatches(buf.toString('latin1'))) {
            hits.push({ file, match });
        }
    }

    return { hits, scanned, asarMode: asars.length > 0 };
}

function main() {
    const root = process.argv[2];
    if (!root) {
        console.error('Usage: node scripts/scan-packaged-secrets.js <directory>');
        process.exit(2);
    }
    const resolved = path.resolve(root);
    if (!fs.existsSync(resolved)) {
        console.error(`Scan path does not exist: ${resolved}`);
        process.exit(1);
    }
    const { hits, scanned, asarMode } = scanPath(resolved);
    if (scanned === 0) {
        console.error(`No ${asarMode ? 'app.asar' : 'source'} files scanned under ${resolved}`);
        process.exit(1);
    }
    if (hits.length > 0) {
        console.error('Embedded API key material found:');
        for (const hit of hits) {
            console.error(`  ${path.relative(resolved, hit.file)}: ${redact(hit.match)}`);
        }
        process.exit(1);
    }
    console.log(`No embedded API keys in ${scanned} ${asarMode ? 'archive' : 'source'} file(s).`);
}

module.exports = {
    findEmbeddedKeyMatches,
    scanPath,
    redact,
};

if (require.main === module) {
    main();
}
