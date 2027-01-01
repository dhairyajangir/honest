const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { normalizeSessionId, resolveSessionFile } = require('../src/utils/sessionId');
const { isTrustedIpcSender } = require('../src/utils/ipcGuard');

test('normalizeSessionId accepts generated ids and rejects path traversal', () => {
    assert.equal(normalizeSessionId('1798793430195'), '1798793430195');
    assert.equal(normalizeSessionId('sess-1'), 'sess-1');
    assert.equal(normalizeSessionId('../credentials'), null);
    assert.equal(normalizeSessionId('foo/bar'), null);
    assert.equal(normalizeSessionId('..'), null);
    assert.equal(normalizeSessionId(''), null);
});

test('resolveSessionFile stays inside the history directory', () => {
    const historyDir = path.join('/tmp', 'honest-history');
    const resolved = resolveSessionFile(historyDir, 'abc123');
    assert.equal(resolved, path.resolve(historyDir, 'abc123.json'));
    assert.equal(resolveSessionFile(historyDir, '../credentials'), null);
});

test('IPC sender checks require the main file frame', () => {
    const mainFrame = { url: 'file:///app/src/index.html' };
    const sender = {
        isDestroyed: () => false,
        mainFrame,
        getURL: () => mainFrame.url,
    };
    assert.equal(isTrustedIpcSender({ sender, senderFrame: mainFrame }), true);
    assert.equal(
        isTrustedIpcSender({
            sender,
            senderFrame: { url: 'https://evil.example/' },
        }),
        false,
    );
    assert.equal(
        isTrustedIpcSender({
            sender: {
                isDestroyed: () => false,
                mainFrame: { url: 'https://evil.example/' },
                getURL: () => 'https://evil.example/',
            },
            senderFrame: { url: 'https://evil.example/' },
        }),
        false,
    );
});
