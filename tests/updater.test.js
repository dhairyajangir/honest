const test = require('node:test');
const assert = require('node:assert/strict');
const {
    normalizeVersion,
    isNewerVersion,
    selectAssetForPlatform,
    resolveMacAppBundlePath,
    buildWindowsInstallScript,
    buildMacDmgInstallScript,
} = require('../src/utils/updater');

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

test('install scripts include clean restart commands for Windows and macOS', () => {
    const winScript = buildWindowsInstallScript('C:\\Users\\test\\AppData\\Local\\Temp\\honest-0.0.2.Setup.exe');
    assert.ok(winScript.includes('ping 127.0.0.1'));
    assert.ok(winScript.includes('honest-0.0.2.Setup.exe'));

    const macScript = buildMacDmgInstallScript('/tmp/HONEST-0.0.2-arm64.dmg', '/Applications/honest.app');
    assert.ok(macScript.includes('hdiutil attach'));
    assert.ok(macScript.includes('ditto'));
    assert.ok(macScript.includes("open -n '/Applications/honest.app'"));
});
