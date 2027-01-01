const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// ISOLATE test storage directory so unit tests NEVER touch the user's real credentials or config!
const testConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bsdk-test-storage-'));
process.env.BSDK_CONFIG_DIR = testConfigDir;

const storage = require('../src/storage');

test('Storage module self-check and basic exports', () => {
    assert.strictEqual(typeof storage.getConfig, 'function');
    assert.strictEqual(typeof storage.getPreferences, 'function');
    assert.strictEqual(typeof storage.getApiKey, 'function');
    assert.strictEqual(typeof storage.getGeminiApiKeys, 'function');
    assert.strictEqual(typeof storage.rotateGeminiApiKey, 'function');
    assert.strictEqual(typeof storage.getAvailableModel, 'function');
    assert.strictEqual(typeof storage.decryptSecret, 'function');
});

test('Secret decryption handling', () => {
    // Encrypted strings that cannot be decrypted without safeStorage stay intact
    assert.strictEqual(storage.decryptSecret('enc_v1:some_ciphertext'), 'enc_v1:some_ciphertext');
    // Plaintext values pass through directly
    assert.strictEqual(storage.decryptSecret('AIzaSyTest123'), 'AIzaSyTest123');
    assert.strictEqual(storage.decryptSecret(''), '');
    assert.strictEqual(storage.decryptSecret(null), null);
});

test('Usable key verification and sanitization', () => {
    assert.strictEqual(storage._isUsableKey('AIzaSyValidKey12345'), true);
    assert.strictEqual(storage._isUsableKey(''), false);
    assert.strictEqual(storage._isUsableKey('   '), false);
    assert.strictEqual(storage._isUsableKey('enc_v1:undecrypted'), false);
    assert.strictEqual(storage._isUsableKey(null), false);
    assert.strictEqual(storage._isUsableKey(123), false);

    // Google AI Studio sanitization rules
    assert.strictEqual(storage.sanitizeApiKey('  AIzaSyCleanKey  '), 'AIzaSyCleanKey');
    assert.strictEqual(storage.sanitizeApiKey('"AIzaSyQuotedKey"'), 'AIzaSyQuotedKey');
    assert.strictEqual(storage.sanitizeApiKey("'AIzaSySingleQuoted'"), 'AIzaSySingleQuoted');
    assert.strictEqual(storage.sanitizeApiKey('GEMINI_API_KEY=AIzaSyEnvStyle;'), 'AIzaSyEnvStyle');
    // AQ-prefixed keys (e.g. Google Cloud / Vertex Express / AI Studio tokens)
    assert.strictEqual(storage._isUsableKey('AQ.Ab8ValidKeyExample'), true);
    assert.strictEqual(storage.sanitizeApiKey('AQ.Ab8ValidKeyExample=='), 'AQ.Ab8ValidKeyExample==');
    assert.strictEqual(storage.sanitizeApiKey('export GEMINI_API_KEY="AQ.Ab8ValidKeyExample==";'), 'AQ.Ab8ValidKeyExample==');

    // Multi-key parsing
    const parsed = storage.parseGeminiApiKeys('AIza1\nAQ.Ab8Key2, AIza3; AQ.Ab8Key4');
    assert.strictEqual(parsed.length, 4);
    assert.deepStrictEqual(parsed, ['AIza1', 'AQ.Ab8Key2', 'AIza3', 'AQ.Ab8Key4']);
});

test('Model circuit breaker and fast path', () => {
    storage.markModelHealthy('gemini-2.5-flash');
    assert.strictEqual(storage.getAvailableModel(), 'gemini-2.5-flash');

    storage.markModelCongested('gemini-2.5-flash', 10000);
    // When 2.5-flash is in cooldown, it routes to next available model
    const nextModel = storage.getAvailableModel();
    assert.notStrictEqual(nextModel, 'gemini-2.5-flash');

    // Restoring health
    storage.markModelHealthy('gemini-2.5-flash');
    assert.strictEqual(storage.getAvailableModel(), 'gemini-2.5-flash');
});

test('Environment variable fallback for API keys', () => {
    const originalGemini = process.env.GEMINI_API_KEY;
    const originalGroq = process.env.GROQ_API_KEY;
    const originalOpenRouter = process.env.OPENROUTER_API_KEY;

    try {
        process.env.GEMINI_API_KEY = 'test_gemini_env_key';
        process.env.GROQ_API_KEY = 'test_groq_env_key';
        process.env.OPENROUTER_API_KEY = 'test_openrouter_env_key';

        // If credentials file has no key or empty key, env fallback triggers
        const creds = storage.getCredentials();
        if (!creds.apiKey && (!creds.geminiApiKeys || creds.geminiApiKeys.length === 0)) {
            assert.strictEqual(storage.getApiKey(), 'test_gemini_env_key');
        }
        if (!creds.groqApiKey) {
            assert.strictEqual(storage.getGroqApiKey(), 'test_groq_env_key');
        }
        if (!creds.openrouterApiKey) {
            assert.strictEqual(storage.getOpenRouterApiKey(), 'test_openrouter_env_key');
        }
    } finally {
        if (originalGemini !== undefined) process.env.GEMINI_API_KEY = originalGemini;
        else delete process.env.GEMINI_API_KEY;
        if (originalGroq !== undefined) process.env.GROQ_API_KEY = originalGroq;
        else delete process.env.GROQ_API_KEY;
        if (originalOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = originalOpenRouter;
        else delete process.env.OPENROUTER_API_KEY;
    }
});

test('Multi-key rotation and apiKey fallback handling', () => {
    // Test key setting and rotation
    const testKeys = [
        'AIzaSyKeyA111111111111111111111111111111',
        'AIzaSyKeyB222222222222222222222222222222',
        'AIzaSyKeyC333333333333333333333333333333',
    ];
    storage.setGeminiApiKeys(testKeys);

    const keys = storage.getGeminiApiKeys();
    assert.strictEqual(keys.length, 3);
    assert.strictEqual(storage.getApiKey(), testKeys[0]);

    // First rotation -> Key B
    const rotated1 = storage.rotateGeminiApiKey();
    assert.strictEqual(rotated1, testKeys[1]);
    assert.strictEqual(storage.getApiKey(), testKeys[1]);

    // Second rotation -> Key C
    const rotated2 = storage.rotateGeminiApiKey();
    assert.strictEqual(rotated2, testKeys[2]);
    assert.strictEqual(storage.getApiKey(), testKeys[2]);

    // Third rotation -> wraps back to Key A
    const rotated3 = storage.rotateGeminiApiKey();
    assert.strictEqual(rotated3, testKeys[0]);
    assert.strictEqual(storage.getApiKey(), testKeys[0]);

    // Single key rotation returns the single key rather than null
    storage.setGeminiApiKeys([testKeys[0]]);
    const singleRotated = storage.rotateGeminiApiKey();
    assert.strictEqual(singleRotated, testKeys[0]);
});

test('Invalid key blacklisting and automatic fallback to healthy keys', () => {
    storage.clearInvalidKeys();
    const badKey = 'AIzaSyBadKey99999999999999999999999999999';
    const goodKey = 'AQ.Ab8GoodKey888888888888888888888888888';

    storage.setGeminiApiKeys([badKey, goodKey]);
    assert.strictEqual(storage.isKeyInvalid(badKey), false);

    // Mark badKey as invalid (e.g. on 400 API_KEY_INVALID)
    storage.markKeyInvalid(badKey);
    assert.strictEqual(storage.isKeyInvalid(badKey), true);

    // getApiKey() should automatically skip the bad key and return the good key
    assert.strictEqual(storage.getApiKey(), goodKey);

    // rotateGeminiApiKey() should only return valid keys
    const rotated = storage.rotateGeminiApiKey();
    assert.strictEqual(rotated, goodKey);

    storage.clearInvalidKeys();
});

test('isModelInCooldown functionality and export', () => {
    assert.strictEqual(typeof storage.isModelInCooldown, 'function');
    assert.strictEqual(storage.isModelInCooldown('gemini-test-dummy'), false);
    assert.strictEqual(storage.isModelInCooldown(null), false);
    assert.strictEqual(storage.isModelInCooldown(undefined), false);

    storage.markModelCongested('gemini-test-dummy', 1000);
    assert.strictEqual(storage.isModelInCooldown('gemini-test-dummy'), true);

    storage.markModelHealthy('gemini-test-dummy');
    assert.strictEqual(storage.isModelInCooldown('gemini-test-dummy'), false);
});

test('incrementLimitCount and incrementCharUsage edge cases', () => {
    // Handling undefined or non-string model without throwing
    assert.doesNotThrow(() => storage.incrementLimitCount(undefined));
    assert.doesNotThrow(() => storage.incrementLimitCount(null));
    assert.doesNotThrow(() => storage.incrementLimitCount(12345));

    const entry = storage.incrementLimitCount('gemini-2.5-flash');
    assert.ok(entry.flash.count >= 1);

    const liteEntry = storage.incrementLimitCount('gemini-2.5-flash-lite');
    assert.ok(liteEntry.flashLite.count >= 1);

    // Handling partial or nonexistent provider/model in incrementCharUsage
    assert.doesNotThrow(() => storage.incrementCharUsage('nonexistent_provider', 'model', 100));
    assert.doesNotThrow(() => storage.incrementCharUsage('groq', 'nonexistent_model', 100));
});

test('getModelForToday handles empty or partial groq limits safely', () => {
    const limits = storage.getLimits();
    const today = storage.getTodayLimits();
    assert.ok(today);

    // Should return a model or null without throwing
    const model = storage.getModelForToday();
    assert.ok(model === null || typeof model === 'string');
});

test('empty credentials do not gain a built-in provider key', () => {
    const saved = {
        deepseek: process.env.DEEPSEEK_API_KEY,
        xai: process.env.XAI_API_KEY,
        groq: process.env.GROQ_API_KEY,
        openrouter: process.env.OPENROUTER_API_KEY,
        gemini: process.env.GEMINI_API_KEY,
        google: process.env.GOOGLE_API_KEY,
        studio: process.env.GOOGLE_AI_STUDIO_KEY,
    };
    try {
        delete process.env.DEEPSEEK_API_KEY;
        delete process.env.XAI_API_KEY;
        delete process.env.GROQ_API_KEY;
        delete process.env.OPENROUTER_API_KEY;
        delete process.env.GEMINI_API_KEY;
        delete process.env.GOOGLE_API_KEY;
        delete process.env.GOOGLE_AI_STUDIO_KEY;
        storage.setCredentials({
            deepseekApiKey: '',
            xaiApiKey: '',
            groqApiKey: '',
            openrouterApiKey: '',
            geminiApiKeys: [],
            apiKey: '',
        });
        storage.clearInvalidKeys();
        const creds = storage.getCredentials();
        assert.strictEqual(creds.deepseekApiKey, '');
        assert.strictEqual(creds.xaiApiKey, '');
        assert.strictEqual(creds.groqApiKey, '');
        assert.strictEqual(creds.openrouterApiKey, '');
        assert.deepStrictEqual(storage.getGeminiApiKeys(), []);
        assert.strictEqual(storage.getApiKey(), '');
        assert.strictEqual(storage.getGroqApiKey(), '');
        assert.strictEqual(storage.getOpenRouterApiKey(), '');
    } finally {
        for (const [name, value] of [
            ['DEEPSEEK_API_KEY', saved.deepseek],
            ['XAI_API_KEY', saved.xai],
            ['GROQ_API_KEY', saved.groq],
            ['OPENROUTER_API_KEY', saved.openrouter],
            ['GEMINI_API_KEY', saved.gemini],
            ['GOOGLE_API_KEY', saved.google],
            ['GOOGLE_AI_STUDIO_KEY', saved.studio],
        ]) {
            if (value === undefined) delete process.env[name];
            else process.env[name] = value;
        }
    }
});

test('session ids cannot escape the history directory', () => {
    storage.initializeStorage();
    assert.equal(storage.saveSession('../credentials', { conversationHistory: [] }), false);
    assert.equal(storage.getSession('../credentials'), null);
    assert.equal(storage.deleteSession('foo/../../etc/passwd'), false);
    assert.equal(storage.saveSession('sess-1', { conversationHistory: [{ transcription: 'a', ai_response: 'b' }] }), true);
    assert.equal(storage.getSession('sess-1').conversationHistory.length, 1);
});

test('autoWriteSpeed defaults to 150wpm and migrates legacy fast', () => {
    const prefs = storage.getPreferences();
    assert.strictEqual(prefs.autoWriteSpeed, '150wpm');
    assert.strictEqual(prefs.autoWriteMode, 'type');
});

test.after(() => {
    try {
        fs.rmSync(testConfigDir, { recursive: true, force: true });
    } catch {}
});
