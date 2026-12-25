const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.BSDK_CONFIG_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-bundled-'));
for (const name of [
    'DEEPSEEK_API_KEY',
    'XAI_API_KEY',
    'GROQ_API_KEY',
    'OPENROUTER_API_KEY',
    'GEMINI_API_KEY',
    'GOOGLE_API_KEY',
    'GOOGLE_AI_STUDIO_KEY',
]) {
    delete process.env[name];
}

const storage = require('../src/storage');
const { sendToConfiguredTextProvider } = require('../src/utils/gemini');

function streamResponse(text) {
    const bytes = new TextEncoder().encode(`data:{"choices":[{"delta":{"content":${JSON.stringify(text)}}}]}\n\ndata: [DONE]\n`);
    return {
        ok: true,
        status: 200,
        body: new ReadableStream({
            start(controller) {
                controller.enqueue(bytes);
                controller.close();
            },
        }),
    };
}

function licenseResponse() {
    return {
        ok: true,
        status: 200,
        json: async () => ({ valid: true, plan: 'starter', remaining: 10, limit: 150 }),
    };
}

function proxyResponse(text) {
    return {
        ok: true,
        status: 200,
        headers: {
            get(name) {
                if (name === 'X-Honest-Remaining') return '9';
                if (name === 'X-Honest-Plan') return 'starter';
                return null;
            },
        },
        json: async () => ({ choices: [{ message: { content: text } }], model: 'deepseek-chat' }),
    };
}

function clearProviderKeys() {
    storage.setCredentials({
        deepseekApiKey: '',
        xaiApiKey: '',
        groqApiKey: '',
        openrouterApiKey: '',
        geminiApiKeys: [],
        apiKey: '',
        licenseKey: 'HONEST-TEST-KEY1',
    });
}

test('missing provider keys returns a helpful BYOK error without calling any proxy', async () => {
    const originalFetch = global.fetch;
    const calls = [];
    clearProviderKeys();
    global.fetch = async url => {
        calls.push(String(url));
        throw new Error('unexpected network call ' + url);
    };
    try {
        const result = await sendToConfiguredTextProvider('What is 2+2?');
        assert.equal(result.success, false);
        assert.match(result.error, /No AI API key configured/i);
        assert.equal(calls.length, 0);
    } finally {
        global.fetch = originalFetch;
    }
});

test('user DeepSeek key routes directly to api.deepseek.com', async () => {
    const originalFetch = global.fetch;
    const calls = [];
    storage.setCredentials({ deepseekApiKey: 'user-deepseek-key' });
    global.fetch = async (url, options) => {
        const target = String(url);
        calls.push({ url: target, auth: options.headers && options.headers.Authorization });
        if (target.includes('api.deepseek.com')) {
            assert.equal(options.headers.Authorization, 'Bearer user-deepseek-key');
            return streamResponse('direct-ok');
        }
        throw new Error('unexpected ' + target);
    };
    try {
        const result = await sendToConfiguredTextProvider('hello');
        assert.equal(result.success, true);
        assert.equal(result.text, 'direct-ok');
        assert.ok(calls.some(call => call.url.includes('api.deepseek.com')));
    } finally {
        global.fetch = originalFetch;
        clearProviderKeys();
    }
});

test.after(() => {
    fs.rmSync(process.env.BSDK_CONFIG_DIR, { recursive: true, force: true });
});
