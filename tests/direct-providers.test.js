const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.BSDK_CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bsdk-routing-'));
const storage = require('../src/storage');
const { sendToDirectProvider } = require('../src/utils/gemini');

test('direct providers use their own endpoint, key, model and image payload', async () => {
    const originalFetch = global.fetch;
    const requests = [];
    global.fetch = async (url, options) => {
        requests.push({ url, options, body: JSON.parse(options.body) });
        const bytes = new TextEncoder().encode('data:{"choices":[{"delta":{"content":"Hello"}}]}\n\ndata: [DONE]\n');
        return { ok: true, status: 200, body: new ReadableStream({ start(c) { c.enqueue(bytes); c.close(); } }) };
    };
    try {
        storage.setCredentials({ xaiApiKey: 'xai-test', deepseekApiKey: '' });
        assert.equal((await sendToDirectProvider('question', ['aW1hZ2U='])).text, 'Hello');
        assert.equal(requests[0].url, 'https://api.x.ai/v1/chat/completions');
        assert.equal(requests[0].options.headers.Authorization, 'Bearer xai-test');
        assert.equal(requests[0].body.model, 'grok-4.3');
        assert.equal(requests[0].body.messages[1].content[1].image_url.url, 'data:image/jpeg;base64,aW1hZ2U=');
        assert.equal('max_completion_tokens' in requests[0].body, false);
        storage.setCredentials({ xaiApiKey: '', deepseekApiKey: 'deepseek-test' });
        assert.equal((await sendToDirectProvider('describe', ['aW1hZ2U='])).text, 'Hello');
        assert.equal(requests[1].url, 'https://api.deepseek.com/chat/completions');
        assert.equal(requests[1].body.model, 'deepseek-flash');
        assert.equal(requests[1].body.messages[1].content[1].image_url.url, 'data:image/jpeg;base64,aW1hZ2U=');
        global.fetch = async () => ({ ok: false, status: 401, text: async () => 'invalid key' });
        const failure = await sendToDirectProvider('question');
        assert.equal(failure.success, false);
        assert.match(failure.error, /401/);
    } finally { global.fetch = originalFetch; }
});
