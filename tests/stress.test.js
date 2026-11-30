const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Isolate test storage directory
const testConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bsdk-stress-test-'));
process.env.BSDK_CONFIG_DIR = testConfigDir;

const storage = require('../src/storage');
const autoWriter = require('../src/utils/autoWriter');
const { buildQuestionPrompt, normalizeImagePayload } = require('../src/utils/questionHandler');

test('Stress-test: 4-key round-robin rotation distributes 100 requests with zero collisions', () => {
    const keys = ['AIzaSyKeyOne1111111111', 'AIzaSyKeyTwo2222222222', 'AIzaSyKeyThree333333333', 'AIzaSyKeyFour4444444444'];
    storage.setGeminiApiKeys(keys);

    const hitCounts = { [keys[0]]: 0, [keys[1]]: 0, [keys[2]]: 0, [keys[3]]: 0 };

    for (let i = 0; i < 100; i++) {
        const selected = storage.rotateGeminiApiKey();
        assert.ok(hitCounts[selected] !== undefined, 'Selected key must be in active pool');
        hitCounts[selected]++;
    }

    // With 100 requests across 4 keys in round-robin, each key gets exactly 25 requests!
    assert.strictEqual(hitCounts[keys[0]], 25);
    assert.strictEqual(hitCounts[keys[1]], 25);
    assert.strictEqual(hitCounts[keys[2]], 25);
    assert.strictEqual(hitCounts[keys[3]], 25);
});

test('Stress-test: Fault-tolerant failover when multiple keys hit 429 rate limit', () => {
    const keys = ['AIzaSyAlpha1111111', 'AIzaSyBeta22222222', 'AIzaSyGamma3333333', 'AIzaSyDelta4444444'];
    storage.setGeminiApiKeys(keys);

    // Blacklist / rate-limit Alpha and Beta
    storage.markKeyInvalid(keys[0]); // Invalid
    storage.markKeyInvalid(keys[1]); // Invalid

    // Valid keys remaining: Gamma and Delta
    const valid = storage.getGeminiApiKeys().filter(k => !storage.isKeyInvalid(k));
    assert.strictEqual(valid.length, 2);
    assert.ok(valid.includes(keys[2]));
    assert.ok(valid.includes(keys[3]));

    // Clean up invalid set
    storage.clearInvalidKeys();
});

test('Stress-test: Model candidate circuit breaker under cascading 503 load', () => {
    // Model candidate order:
    // 'gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'
    assert.strictEqual(storage.getAvailableModel(), 'gemini-3.5-flash-lite');

    // Primary model 503:
    storage.markModelCongested('gemini-3.5-flash-lite', 5000);
    const fallback1 = storage.getAvailableModel();
    assert.strictEqual(fallback1, 'gemini-2.5-flash');

    // Secondary model 503:
    storage.markModelCongested('gemini-2.5-flash', 5000);
    const fallback2 = storage.getAvailableModel();
    assert.strictEqual(fallback2, 'gemini-3.5-flash');

    // Restore health to gemini-3.5-flash-lite:
    storage.markModelHealthy('gemini-3.5-flash-lite');
    assert.strictEqual(storage.getAvailableModel(), 'gemini-3.5-flash-lite');
});

test('Stress-test: 20 sequential MCQs and 2 massive Subjective responses parsing & extraction', () => {
    // Simulate 20 rapid MCQ responses
    for (let i = 1; i <= 20; i++) {
        const optionLetter = ['A', 'B', 'C', 'D'][i % 4];
        const rawMcq = `Answer: ${optionLetter}) Option statement for Question ${i}`;
        const extracted = autoWriter.extractWritableContent(rawMcq, { contentType: 'auto' });
        assert.strictEqual(extracted.type, 'subjective');
        assert.ok(extracted.text.includes(`Answer: ${optionLetter})`));
    }

    // Simulate 2 large Subjective exam responses
    const sub1 = `**Q1: Identify and explain two philosophical assumptions embedded in the ranking criteria.**
*   **Assumption of Quantifiability:** The system assumes that complex human traits can be measured quantitatively.
*   **Assumption of Equal Opportunity:** It posits that all candidates have access to the same resources.`;

    const extSub1 = autoWriter.extractWritableContent(sub1, { contentType: 'auto' });
    assert.strictEqual(extSub1.type, 'subjective');
    assert.ok(extSub1.text.includes('Assumption of Quantifiability:'));
    assert.ok(!extSub1.text.includes('**'));

    const sub2Code = `### Optimal Solution:
\`\`\`cpp
#include <vector>
#include <algorithm>
using namespace std;

// Class definition
class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int maxSum = nums[0];
        int currentSum = 0;
        for (int x : nums) {
            currentSum = max(x, currentSum + x);
            maxSum = max(maxSum, currentSum);
        }
        return maxSum;
    }
};
\`\`\`
**Time Complexity**: O(n)
**Space Complexity**: O(1)`;

    const extSub2 = autoWriter.extractWritableContent(sub2Code, { contentType: 'auto' });
    assert.strictEqual(extSub2.type, 'code');
    assert.strictEqual(extSub2.hasCode, true);
    assert.ok(!extSub2.text.includes('// Class definition'));
    assert.ok(extSub2.text.includes('class Solution {'));
    assert.ok(extSub2.text.includes('int maxSubArray'));
});

test('Stress-test: Auto-write invariants: Mode is strictly type and speed is authentic human cadence', () => {
    const prefs = storage.getPreferences();
    assert.strictEqual(prefs.autoWriteMode, 'type', 'autoWriteMode must NEVER be paste');
    assert.strictEqual(prefs.autoWriteSpeed, '150wpm', 'autoWriteSpeed must default to 150wpm');

    // Verify comment stripping under heavy input
    const complexJava = `public class Solution {
    // Single line comment
    public void test() {
        /* Multi-line comment 
           spanning lines */
        String url = "https://example.com/api"; // keep URL!
    }
}`;
    const cleanJava = autoWriter.stripCommentsFromCode(complexJava, 'java');
    assert.ok(!cleanJava.includes('Single line comment'));
    assert.ok(!cleanJava.includes('Multi-line comment'));
    assert.ok(cleanJava.includes('https://example.com/api'));
});

test.after(() => {
    try {
        fs.rmSync(testConfigDir, { recursive: true, force: true });
    } catch {}
});
