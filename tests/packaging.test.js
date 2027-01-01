const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const repoRoot = path.join(__dirname, '..');

function readSource(...parts) {
    return fs.readFileSync(path.join(repoRoot, ...parts), 'utf8');
}

// forge.config.js requires the Electron Forge fuses plugin at load time.
// Stub those two modules so the real config object can be inspected in a
// plain Node test run without devDependencies installed.
function loadForgeConfig() {
    const configPath = path.join(repoRoot, 'forge.config.js');
    const originalLoad = Module._load;
    class FusesPluginStub {
        constructor(options) {
            this.options = options;
        }
    }
    const stubs = {
        '@electron-forge/plugin-fuses': { FusesPlugin: FusesPluginStub },
        '@electron/fuses': {
            FuseVersion: { V1: 1 },
            FuseV1Options: new Proxy({}, { get: (_target, prop) => prop }),
        },
    };
    Module._load = function (request, ...args) {
        if (Object.prototype.hasOwnProperty.call(stubs, request)) {
            return stubs[request];
        }
        return originalLoad.call(this, request, ...args);
    };
    try {
        delete require.cache[configPath];
        return require(configPath);
    } finally {
        Module._load = originalLoad;
        delete require.cache[configPath];
    }
}

function parseChannelSet(source, name) {
    const match = source.match(
        new RegExp(`const ${name} = new Set\\(\\[([\\s\\S]*?)\\]\\);`),
    );
    assert.ok(match, `Missing ${name} in src/preload.js`);
    return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(entry => entry[1]);
}

test('forge packaging ignore excludes site, docs-notes, and tools trees', () => {
    const forgeConfig = loadForgeConfig();
    const ignore = forgeConfig.packagerConfig.ignore;
    assert.ok(Array.isArray(ignore) && ignore.length > 0);
    const isIgnored = (candidate) =>
        ignore.some((pattern) => pattern.test(candidate));

    for (const excluded of [
        '/site',
        '/site/index.html',
        '/docs-notes',
        '/docs-notes/release-runbook.md',
        '/docs-notes/entitlements.md',
        '/tools',
        '/tools/site-build.py',
    ]) {
        assert.ok(isIgnored(excluded), `${excluded} must not be packaged`);
    }

    // App code and runtime assets must still ship.
    for (const shipped of [
        '/src/index.js',
        '/src/index.html',
        '/src/preload.js',
        '/package.json',
    ]) {
        assert.ok(!isIgnored(shipped), `${shipped} must be packaged`);
    }
});

test('preload IPC allowlists are explicit and guarded', () => {
    const preloadSource = readSource('src', 'preload.js');
    const invoke = parseChannelSet(preloadSource, 'ALLOWED_INVOKE_CHANNELS');
    const send = parseChannelSet(preloadSource, 'ALLOWED_SEND_CHANNELS');
    const receive = parseChannelSet(preloadSource, 'ALLOWED_RECEIVE_CHANNELS');

    for (const channels of [invoke, send, receive]) {
        assert.ok(channels.length > 0);
        // No wildcards, no duplicates, plain channel names only.
        assert.equal(new Set(channels).size, channels.length);
        for (const channel of channels) {
            assert.match(channel, /^[a-z0-9][a-z0-9:_-]*$/i);
        }
    }

    // Channels the settings UI and error reporting rely on stay available.
    for (const required of [
        'storage:get-config',
        'storage:update-config',
        'error:report',
    ]) {
        assert.ok(invoke.includes(required), `Missing invoke channel ${required}`);
    }

    // Every bridge method checks its allowlist before touching ipcRenderer.
    assert.match(preloadSource, /ALLOWED_INVOKE_CHANNELS\.has\(channel\)/);
    assert.match(preloadSource, /ALLOWED_SEND_CHANNELS\.has\(channel\)/);
    assert.match(preloadSource, /ALLOWED_RECEIVE_CHANNELS\.has\(channel\)/);
    assert.match(preloadSource, /contextBridge\.exposeInMainWorld\(['"]electronAPI['"]/);
    // The raw ipcRenderer object itself is never exposed to the page.
    assert.doesNotMatch(preloadSource, /exposeInMainWorld\([^,]+,\s*ipcRenderer\)/);
});

test('main window is sandboxed with context isolation and no Node integration', () => {
    const windowSource = readSource('src', 'utils', 'window.js');
    const webPreferences = windowSource.match(/webPreferences:\s*\{([\s\S]*?)\n\s*\},/);
    assert.ok(webPreferences, 'Missing webPreferences in src/utils/window.js');
    const prefs = webPreferences[1];

    assert.match(prefs, /sandbox:\s*true/);
    assert.match(prefs, /contextIsolation:\s*true/);
    assert.match(prefs, /nodeIntegration:\s*false/);
    assert.match(prefs, /webSecurity:\s*true/);
    assert.match(prefs, /allowRunningInsecureContent:\s*false/);
    assert.match(prefs, /webviewTag:\s*false/);
    assert.match(prefs, /preload:\s*path\.join\(__dirname,\s*['"]\.\.\/preload\.js['"]\)/);

    // Only the bundled page loads, and popups / off-file navigation are denied
    // so remote content can never inherit the preload bridge.
    assert.match(windowSource, /loadFile\(path\.join\(__dirname,\s*['"]\.\.\/index\.html['"]\)\)/);
    assert.match(windowSource, /setWindowOpenHandler\(\(\) => \(\{ action: ['"]deny['"] \}\)\)/);
    assert.match(windowSource, /will-navigate/);
    assert.match(windowSource, /will-redirect/);
    assert.match(windowSource, /index\.html/);
});

test('IPC handlers reject untrusted senders', () => {
    const guardSource = readSource('src', 'utils', 'ipcGuard.js');
    const mainSource = readSource('src', 'index.js');
    assert.match(guardSource, /senderFrame/);
    assert.match(guardSource, /file:/);
    assert.match(mainSource, /installIpcGuards\(ipcMain\)/);
});

test('renderer CSP blocks inline scripts and broad network access', () => {
    const html = readSource('src', 'index.html');
    const csp = html.match(/content-security-policy" content="([^"]+)"/);
    assert.ok(csp, 'Missing renderer CSP');
    assert.match(csp[1], /script-src 'self'/);
    assert.doesNotMatch(csp[1], /script-src[^;]*unsafe-inline/);
    assert.match(csp[1], /connect-src 'self' https:\/\/raw\.githubusercontent\.com/);
    assert.doesNotMatch(csp[1], /connect-src[^;]*https:(?!\/\/)/);
    assert.match(csp[1], /object-src 'none'/);
    assert.match(csp[1], /frame-src 'none'/);
});
