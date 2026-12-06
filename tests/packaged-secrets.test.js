const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findEmbeddedKeyMatches, scanPath } = require('../scripts/scan-packaged-secrets');

test('key scanner ignores settings placeholders and matches live-looking keys', () => {
    assert.deepEqual(findEmbeddedKeyMatches('placeholder sk-... and AIza... and sk-or-...'), []);
    assert.deepEqual(findEmbeddedKeyMatches('comment AIzaSy... is not a key'), []);
    const deepseek = 'sk-' + 'a'.repeat(32);
    const google = 'AIza' + 'B'.repeat(35);
    const groq = 'gsk_' + 'c'.repeat(24);
    const found = findEmbeddedKeyMatches(`leak ${deepseek} ${google} ${groq}`);
    assert.equal(found.length, 3);
    assert.ok(found.includes(deepseek));
    assert.ok(found.includes(google));
    assert.ok(found.includes(groq));
});

test('asar scan fails when an archive contains a provider key', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-asar-scan-'));
    const asarPath = path.join(dir, 'app.asar');
    fs.writeFileSync(asarPath, `binary-ish\0prefix sk-${'d'.repeat(32)} suffix`);
    const result = scanPath(dir);
    assert.equal(result.asarMode, true);
    assert.equal(result.hits.length, 1);
    assert.equal(result.hits[0].match, 'sk-' + 'd'.repeat(32));
    fs.rmSync(dir, { recursive: true, force: true });
});

test('source tree and release workflow do not embed provider keys', () => {
    const src = scanPath(path.join(__dirname, '..', 'src'));
    assert.equal(src.hits.length, 0, src.hits.map(hit => hit.match).join(', '));
    assert.ok(src.scanned > 0);

    const root = path.join(__dirname, '..');
    assert.equal(fs.existsSync(path.join(root, 'src', 'config', 'globalKeys.js')), false);
    const release = fs.readFileSync(path.join(root, '.github', 'workflows', 'release.yml'), 'utf8');
    assert.equal(release.includes('HONEST_DEEPSEEK_API_KEY'), false);
    assert.equal(release.includes('globalKeys.js'), false);
    assert.match(release, /scan-packaged-secrets\.js/);
});
