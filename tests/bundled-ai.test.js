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

test('licensed users without a provider key are answered by the AI proxy', async () => {
    const originalFetch = global.fetch;
    const calls = [];
    clearProviderKeys();
    global.fetch = async (url, options) => {
        const target = String(url);
        calls.push(target);
        if (target.endsWith('/api/license/verify')) return licenseResponse();
        if (target.endsWith('/api/ai/proxy')) {
            const body = JSON.parse(options.body);
            assert.equal(options.headers.Authorization, 'Bearer HONEST-TEST-KEY1');
            assert.equal(body.messages.at(-1).content, 'What is 2+2?');
            assert.equal(body.stream, false);
            return proxyResponse('four');
        }
        throw new Error('unexpected ' + target);
    };
    try {
        const result = await sendToConfiguredTextProvider('What is 2+2?');
        assert.equal(result.success, true);
        assert.equal(result.text, 'four');
        assert.ok(calls.some(url => url.endsWith('/api/ai/proxy')));
        assert.equal(
            calls.some(url => url.includes('api.deepseek.com')),
            false
        );
    } finally {
        global.fetch = originalFetch;
    }
});

test('legacy local keys are ignored and requests always use the HONEST proxy', async () => {
    const originalFetch = global.fetch;
    const calls = [];
    storage.setCredentials({ deepseekApiKey: 'user-deepseek-key', licenseKey: 'HONEST-TEST-KEY1' });
    global.fetch = async (url, options) => {
        const target = String(url);
        calls.push({ url: target, auth: options.headers && options.headers.Authorization });
        if (target.endsWith('/api/license/verify')) return licenseResponse();
        if (target.endsWith('/api/ai/proxy')) {
            assert.equal(options.headers.Authorization, 'Bearer HONEST-TEST-KEY1');
            return proxyResponse('proxied');
        }
        throw new Error('unexpected ' + target);
    };
    try {
        const result = await sendToConfiguredTextProvider('hello');
        assert.equal(result.success, true);
        assert.equal(result.text, 'proxied');
        assert.ok(calls.some(call => call.url.endsWith('/api/ai/proxy')));
        assert.equal(
            calls.some(call => call.url.includes('api.deepseek.com')),
            false
        );
    } finally {
        global.fetch = originalFetch;
        clearProviderKeys();
    }
});

test.after(() => {
    fs.rmSync(process.env.BSDK_CONFIG_DIR, { recursive: true, force: true });
});
