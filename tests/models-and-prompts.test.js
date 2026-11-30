const test = require('node:test');
const assert = require('node:assert');

const { normalizeGeminiModel, isCreditsOrBillingDepleted } = require('../src/utils/gemini');
const { getSystemPrompt } = require('../src/utils/prompts');

test('isCreditsOrBillingDepleted accurately flags 402 and prepayment depletion errors', () => {
    // Exact error structure observed when user credits expire
    const exactUserError = new Error(
        'ApiError: {"error":{"message":"{\\n  \\"error\\": {\\n    \\"code\\": 402,\\n    \\"message\\": \\"Your prepayment credits are depleted. Please go to AI Studio at https://ai.studio/projects to manage your project and billing. Learn more at https://ai.google.dev/gemini-api/docs/billing#prepay. \\",\\n    \\"status\\": \\"RESOURCE_EXHAUSTED\\"\\n  }\\n}\\n","code":402,"status":"Payment Required"}}'
    );
    exactUserError.status = 402;
    assert.strictEqual(isCreditsOrBillingDepleted(exactUserError), true);

    // Status code number 402
    assert.strictEqual(isCreditsOrBillingDepleted({ status: 402, message: 'Resource exhausted' }), true);
    assert.strictEqual(isCreditsOrBillingDepleted({ code: 402, message: 'Payment required' }), true);

    // Text message without explicit status property
    assert.strictEqual(isCreditsOrBillingDepleted(new Error('Your prepayment credits are depleted.')), true);
    assert.strictEqual(isCreditsOrBillingDepleted(new Error('Payment Required: billing#prepay')), true);

    // Standard 429 rate limits or 400 invalid argument should NOT be flagged as 402 credits depleted
    assert.strictEqual(isCreditsOrBillingDepleted({ status: 429, message: 'Resource exhausted, rate limit exceeded' }), false);
    assert.strictEqual(isCreditsOrBillingDepleted({ status: 400, message: 'API key not valid' }), false);
    assert.strictEqual(isCreditsOrBillingDepleted(null), false);
});

test('normalizeGeminiModel cleans prefixes and defaults correctly', () => {
    assert.strictEqual(normalizeGeminiModel(''), 'gemini-2.5-flash');
    assert.strictEqual(normalizeGeminiModel(null), 'gemini-2.5-flash');
    assert.strictEqual(normalizeGeminiModel('models/gemini-2.5-flash'), 'gemini-2.5-flash');
    assert.strictEqual(normalizeGeminiModel('  models/gemini-2.5-flash  '), 'gemini-2.5-flash');
    assert.strictEqual(normalizeGeminiModel('gemini-2.0-flash'), 'gemini-2.5-flash');
    assert.strictEqual(normalizeGeminiModel('gemini-2.5-flash'), 'gemini-2.5-flash');
});

test('getSystemPrompt builds prompt for all profiles', () => {
    const profiles = ['interview', 'sales', 'meeting', 'presentation', 'negotiation', 'exam', 'coding', 'versatile_exam'];

    for (const profile of profiles) {
        const promptWithoutSearch = getSystemPrompt(profile, 'Be concise', false);
        assert.ok(promptWithoutSearch.length > 50, `Expected prompt for ${profile}`);
        assert.ok(promptWithoutSearch.includes('Be concise'), 'Expected custom prompt inclusion');

        const promptWithSearch = getSystemPrompt(profile, '', true);
        assert.ok(promptWithSearch.includes('SEARCH TOOL USAGE') || promptWithSearch.includes('Search'), 'Expected search instructions');
    }
});
