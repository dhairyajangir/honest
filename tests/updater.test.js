const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
    normalizeVersion,
    isNewerVersion,
    selectAssetForPlatform,
    resolveMacAppBundlePath,
    safeUpdateFileName,
    fileMatchesSha256,
    isValidSha256,
    manifestAssetError,
    buildWindowsInstallScript,
    buildMacDmgInstallScript,
    isTrustedDownloadUrl,
} = require('../src/utils/updater');
const { isAllowedExternalUrl } = require('../src/utils/externalUrl');

test('normalizeVersion strips leading v and whitespace', () => {
    assert.equal(normalizeVersion('v0.0.2'), '0.0.2');
    assert.equal(normalizeVersion(' 1.2.3 '), '1.2.3');
    assert.equal(normalizeVersion(''), '');
});

test('isNewerVersion compares semantic versions accurately', () => {
    assert.equal(isNewerVersion('v0.0.2', '0.0.1'), true);
    assert.equal(isNewerVersion('0.1.0', '0.0.9'), true);
    assert.equal(isNewerVersion('1.0.0', '0.9.9'), true);
    assert.equal(isNewerVersion('0.0.1', '0.0.1'), false);
    assert.equal(isNewerVersion('0.0.1', '0.0.2'), false);
});

test('selectAssetForPlatform picks Setup.exe on win32 and matching dmg on darwin', () => {
    const assets = [
        { name: 'honest-0.0.2.Setup.exe', browser_download_url: 'https://example.com/setup.exe', size: 100 },
        { name: 'HONEST-0.0.2-arm64.dmg', browser_download_url: 'https://example.com/arm64.dmg', size: 200 },
        { name: 'HONEST-0.0.2-x64.dmg', browser_download_url: 'https://example.com/x64.dmg', size: 200 },
    ];

    assert.equal(selectAssetForPlatform(assets, 'win32', 'x64').name, 'honest-0.0.2.Setup.exe');
    assert.equal(selectAssetForPlatform(assets, 'darwin', 'arm64').name, 'HONEST-0.0.2-arm64.dmg');
    assert.equal(selectAssetForPlatform(assets, 'darwin', 'x64').name, 'HONEST-0.0.2-x64.dmg');
    assert.equal(selectAssetForPlatform([], 'win32', 'x64'), null);
});

test('resolveMacAppBundlePath extracts .app path from packaged execPath', () => {
    assert.equal(
        resolveMacAppBundlePath('/Applications/honest.app/Contents/MacOS/honest'),
        '/Applications/honest.app'
    );
    assert.equal(
        resolveMacAppBundlePath('/usr/local/bin/node'),
        null
    );
});

test('update file names reject path and shell characters', () => {
    assert.equal(safeUpdateFileName('honest-1.5.14.Setup.exe'), 'honest-1.5.14.Setup.exe');
    assert.equal(safeUpdateFileName('HONEST-0.0.2-arm64.dmg'), 'HONEST-0.0.2-arm64.dmg');
    assert.equal(safeUpdateFileName('honest-1.5.14.Setup.exe" & calc'), null);
    assert.equal(safeUpdateFileName('../honest-1.5.14.Setup.exe'), null);
    assert.equal(safeUpdateFileName('honest.cmd'), null);
});

test('manifest assets require a valid sha256 before download', () => {
    assert.equal(isValidSha256('a'.repeat(64)), true);
    assert.equal(isValidSha256('zz'), false);
    assert.equal(manifestAssetError(null), null);
    assert.equal(manifestAssetError({ sha256: 'a'.repeat(64) }), null);
    assert.match(manifestAssetError({ name: 'honest.dmg' }), /SHA-256/);
});

test('update downloads stay on trusted https hosts', () => {
    assert.equal(isTrustedDownloadUrl('https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest.dmg'), true);
    assert.equal(isTrustedDownloadUrl('https://beinghonest.here/latest.json'), true);
    assert.equal(isTrustedDownloadUrl('http://github.com/honest.dmg'), false);
    assert.equal(isTrustedDownloadUrl('https://evil.example/honest.dmg'), false);
});

test('sha256 check accepts only a matching digest', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-hash-'));
    const file = path.join(dir, 'payload.bin');
    fs.writeFileSync(file, 'honest-update');
    const good = 'a'.repeat(64);
    assert.equal(await fileMatchesSha256(file, good), false);
    const { createHash } = require('node:crypto');
    const digest = createHash('sha256').update('honest-update').digest('hex');
    assert.equal(await fileMatchesSha256(file, digest), true);
    assert.equal(await fileMatchesSha256(file, 'zz'), false);
    fs.rmSync(dir, { recursive: true, force: true });
});

test('external links stay on the known https hosts and mailto', () => {
    assert.equal(isAllowedExternalUrl('https://beinghonest.here/#pricing'), true);
    assert.equal(isAllowedExternalUrl('https://github.com/dhairyajangir/honest'), true);
    assert.equal(isAllowedExternalUrl('https://console.groq.com/keys'), true);
    assert.equal(isAllowedExternalUrl('https://github.com/dhairyajangir/honest/issues'), true);
    assert.equal(isAllowedExternalUrl('mailto:support@example.com?subject=Help'), true);
    assert.equal(isAllowedExternalUrl('http://beinghonest.here'), false);
    assert.equal(isAllowedExternalUrl('https://evil.example'), false);
    assert.equal(isAllowedExternalUrl('https://user:pass@github.com'), false);
    assert.equal(isAllowedExternalUrl('file:///etc/passwd'), false);
});

test('install scripts include clean restart commands for Windows and macOS', () => {
    const winScript = buildWindowsInstallScript('C:\\Users\\test\\AppData\\Local\\Temp\\honest-0.0.2.Setup.exe');
    assert.ok(winScript.includes('ping 127.0.0.1'));
    assert.ok(winScript.includes('honest-0.0.2.Setup.exe'));

    const macScript = buildMacDmgInstallScript('/tmp/HONEST-0.0.2-arm64.dmg', '/Applications/honest.app');
    assert.ok(macScript.includes('hdiutil attach'));
    assert.ok(macScript.includes('ditto'));
    assert.ok(macScript.includes("open -n '/Applications/honest.app'"));
});
