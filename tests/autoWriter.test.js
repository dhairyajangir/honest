const test = require('node:test');
const assert = require('node:assert');
const {
    extractWritableContent,
    cleanSubjectiveText,
    stripCommentsFromCode,
    formatCodeForEditorTyping,
    detectLanguageFromCode,
    decodeHtmlEntities,
    pauseAutoWrite,
    resumeAutoWrite,
    isAutoWriting,
    isAutoWritePaused,
    stopAutoWrite,
    calculateSpeedSettings,
} = require('../src/utils/autoWriter');

test('extractWritableContent extracts clean code from markdown code blocks', () => {
    const rawResponse = `Here is the solution to Two Sum:
\`\`\`python
def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
\`\`\`
**Time Complexity**: $O(n)$
**Space Complexity**: $O(n)$`;

    const extracted = extractWritableContent(rawResponse, { contentType: 'auto' });
    assert.strictEqual(extracted.type, 'code');
    assert.strictEqual(extracted.hasCode, true);
    assert.strictEqual(extracted.language, 'python');
    assert.ok(extracted.text.includes('def twoSum(nums, target):'));
    assert.ok(extracted.text.includes('return [seen[complement], i]'));
    // Ensure explanations and backticks are omitted
    assert.ok(!extracted.text.includes('```'));
    assert.ok(!extracted.text.includes('Time Complexity'));
});

test('extractWritableContent selects the primary solution block when multiple exist', () => {
    const rawResponse = `Helper snippet:
\`\`\`python
# Utility
def helper(): pass
\`\`\`

Main solution:
\`\`\`python
class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        min_price = float('inf')
        max_profit = 0
        for price in prices:
            min_price = min(min_price, price)
            max_profit = max(max_profit, price - min_price)
        return max_profit
\`\`\``;

    const extracted = extractWritableContent(rawResponse);
    assert.strictEqual(extracted.type, 'code');
    assert.strictEqual(extracted.hasCode, true);
    assert.ok(extracted.text.includes('class Solution:'));
    assert.ok(extracted.text.includes('max_profit'));
});

test('extractWritableContent cleans subjective answers when no code exists', () => {
    const rawResponse = `### Key Architectural Principles
**1. Encapsulation**: Restricts direct access to some of an object's components.
**2. Abstraction**: Hides the complex reality while exposing only the necessary parts.
> Remember to consider scalability and cohesion.`;

    const extracted = extractWritableContent(rawResponse, { contentType: 'auto' });
    assert.strictEqual(extracted.type, 'subjective');
    assert.strictEqual(extracted.hasCode, false);
    // Headers and asterisks stripped
    assert.ok(!extracted.text.includes('###'));
    assert.ok(!extracted.text.includes('**'));
    assert.ok(!extracted.text.includes('> '));
    assert.ok(extracted.text.includes('Key Architectural Principles'));
    assert.ok(extracted.text.includes('1. Encapsulation: Restricts direct access'));
});

test('extractWritableContent supports full raw text mode', () => {
    const rawResponse = '```python\nprint("hi")\n```\nExplanation text';
    const extracted = extractWritableContent(rawResponse, { contentType: 'full' });
    assert.strictEqual(extracted.type, 'full');
    assert.strictEqual(extracted.text, rawResponse);
});

test('extractWritableContent handles empty or non-string inputs safely', () => {
    assert.strictEqual(extractWritableContent(null).text, '');
    assert.strictEqual(extractWritableContent(undefined).text, '');
    assert.strictEqual(extractWritableContent('').text, '');
    assert.strictEqual(extractWritableContent(123).text, '');
});

test('cleanSubjectiveText removes conversational preambles and markdown symbols', () => {
    const text = 'Here is the answer: The quick **brown fox** jumps over the `lazy` dog.';
    const cleaned = cleanSubjectiveText(text);
    assert.strictEqual(cleaned, 'The quick brown fox jumps over the lazy dog.');
});

test('cleanSubjectiveText strips stray Time and Space complexity footers', () => {
    const text = `Rawls' justice-as-fairness framework evaluates algorithmic bias through the veil of ignorance.
In contrast, Nozick's entitlement theory focuses on historical entitlement and legitimate acquisition.

**Time Complexity**: O(1)
**Space Complexity**: O(1)`;
    const cleaned = cleanSubjectiveText(text);
    assert.ok(!cleaned.includes('Time Complexity'));
    assert.ok(!cleaned.includes('Space Complexity'));
    assert.ok(cleaned.includes('veil of ignorance'));
    assert.ok(cleaned.includes('entitlement theory'));
});

test('gemini getLatestResponse is exported and callable', () => {
    const { getLatestResponse } = require('../src/utils/gemini');
    assert.strictEqual(typeof getLatestResponse, 'function');
    assert.strictEqual(typeof getLatestResponse(), 'string');
});

test('stripCommentsFromCode removes C, Java, and JS comments while preserving strings and URLs', () => {
    const code = `
/* Multi-line block comment
   explaining the class */
public class Solution {
    // Single line helper comment
    public static void main(String[] args) {
        String url = "https://example.com/api"; // Inline comment
        String fakeComment = "// not a real comment";
        System.out.println(url);
    }
}`;

    const stripped = stripCommentsFromCode(code, 'java');
    assert.ok(!stripped.includes('Multi-line block comment'));
    assert.ok(!stripped.includes('Single line helper comment'));
    assert.ok(!stripped.includes('Inline comment'));
    assert.ok(stripped.includes('public class Solution'));
    assert.ok(stripped.includes('https://example.com/api'));
    assert.ok(stripped.includes('"// not a real comment"'));
});

test('stripCommentsFromCode removes Python and shell hash comments while preserving strings', () => {
    const code = `#!/usr/bin/env python3
# Top level comment
def calculate(total):
    # Calculate discount
    rate = 0.05  # 5% rate
    msg = "# not a comment #"
    return total * (1 - rate)
`;

    const stripped = stripCommentsFromCode(code, 'python');
    assert.ok(stripped.includes('#!/usr/bin/env python3'));
    assert.ok(!stripped.includes('# Top level comment'));
    assert.ok(!stripped.includes('# Calculate discount'));
    assert.ok(!stripped.includes('# 5% rate'));
    assert.ok(stripped.includes('def calculate(total):'));
    assert.ok(stripped.includes('"# not a comment #"'));
});

test('extractWritableContent strips comments by default from extracted code blocks', () => {
    const raw = `\`\`\`javascript
// Initialize accumulator
let sum = 0;
/* Loop through numbers */
for (let i = 0; i < 10; i++) {
    sum += i; // Add i
}
\`\`\``;

    const extracted = extractWritableContent(raw);
    assert.strictEqual(extracted.type, 'code');
    assert.ok(!extracted.text.includes('// Initialize accumulator'));
    assert.ok(!extracted.text.includes('/* Loop through numbers */'));
    assert.ok(!extracted.text.includes('// Add i'));
    assert.ok(extracted.text.includes('let sum = 0;'));
    assert.ok(extracted.text.includes('for (let i = 0; i < 10; i++)'));
});

test('formatCodeForEditorTyping trims leading whitespace for C, C++, Java and JS to prevent indentation drift', () => {
    const cppCode = `int main() {
    int n, m;
    if (cin >> n) {
        return 0;
    }
}`;

    const formatted = formatCodeForEditorTyping(cppCode, 'cpp');
    const lines = formatted.split('\n');
    assert.strictEqual(lines[0], 'int main() {');
    assert.strictEqual(lines[1], 'int n, m;');
    assert.strictEqual(lines[2], 'if (cin >> n) {');
    assert.strictEqual(lines[3], 'return 0;');
    assert.strictEqual(lines[4], '}');
    assert.strictEqual(lines[5], '}');
});

test('formatCodeForEditorTyping preserves whitespace for Python and YAML', () => {
    const pythonCode = `def solve(n):
    if n > 0:
        return True
    return False`;

    const formatted = formatCodeForEditorTyping(pythonCode, 'python');
    assert.strictEqual(formatted, pythonCode);
});

test('decodeHtmlEntities unescapes common HTML entities properly', () => {
    const raw = '&lt;div&gt;Tom &amp; Jerry &quot;said&quot; &#39;hello&#39;&nbsp;&gt;&lt;/div&gt;';
    const decoded = decodeHtmlEntities(raw);
    assert.strictEqual(decoded, '<div>Tom & Jerry "said" \'hello\' ></div>');
});

test('detectLanguageFromCode accurately identifies python, cpp, and javascript', () => {
    const pyCode = 'def process(items):\n    return [x for x in items if x > 0]';
    const cppCode = '#include <iostream>\nusing namespace std;\nint main() { return 0; }';
    const jsCode = 'const calc = (a, b) => {\n    return a + b;\n};';

    assert.strictEqual(detectLanguageFromCode(pyCode), 'python');
    assert.strictEqual(detectLanguageFromCode(cppCode), 'cpp');
    assert.strictEqual(detectLanguageFromCode(jsCode), 'javascript');
});

test('formatCodeForEditorTyping auto-detects Python and preserves indentation even if language is omitted', () => {
    const pyCode = `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`;

    const formatted = formatCodeForEditorTyping(pyCode, '');
    assert.strictEqual(formatted, pyCode);
});

test('stripCommentsFromCode auto-detects Python when language is empty and removes hash comments', () => {
    const pyCode = `def add(a, b):
    # This adds two numbers
    result = a + b  # inline addition
    return result`;

    const stripped = stripCommentsFromCode(pyCode, '');
    assert.ok(!stripped.includes('# This adds two numbers'));
    assert.ok(!stripped.includes('# inline addition'));
    assert.ok(stripped.includes('def add(a, b):'));
    assert.ok(stripped.includes('result = a + b'));
});

test('pauseAutoWrite and resumeAutoWrite manage paused state safely', () => {
    // When not active, pause and resume return false
    stopAutoWrite();
    assert.strictEqual(isAutoWriting(), false);
    assert.strictEqual(isAutoWritePaused(), false);
    assert.strictEqual(pauseAutoWrite(), false);
    assert.strictEqual(resumeAutoWrite(), false);
});

test('calculateSpeedSettings maps 150 words per minute to exactly 80ms delay', () => {
    // 150 words/min = 150 * 5 = 750 CPM -> 60,000 / 750 = 80ms
    const speed150 = calculateSpeedSettings({ speed: '150wpm' });
    assert.strictEqual(speed150.delayMs, 80);
    assert.strictEqual(speed150.jitterMs, 20);

    const speedNum = calculateSpeedSettings({ speed: 150 });
    assert.strictEqual(speedNum.delayMs, 80);

    const speedStr = calculateSpeedSettings({ speed: '150' });
    assert.strictEqual(speedStr.delayMs, 80);

    const speedWpm = calculateSpeedSettings({ wpm: 150 });
    assert.strictEqual(speedWpm.delayMs, 80);

    // Default setting without arguments is 150 words per minute
    const defaultSpeed = calculateSpeedSettings();
    assert.strictEqual(defaultSpeed.delayMs, 80);
});

test('calculateSpeedSettings handles other standard speed tiers correctly', () => {
    assert.strictEqual(calculateSpeedSettings({ speed: 'slow' }).delayMs, 110);
    assert.strictEqual(calculateSpeedSettings({ speed: 'realistic' }).delayMs, 65);
    assert.strictEqual(calculateSpeedSettings({ speed: 'fast' }).delayMs, 25);
    assert.strictEqual(calculateSpeedSettings({ speed: 'turbo' }).delayMs, 2);
    // Custom WPM calculation: 100 WPM = 12000 / 100 = 120ms
    assert.strictEqual(calculateSpeedSettings({ wpm: 100 }).delayMs, 120);
});

test('extractWritableContent with explicit code mode handles code without markdown fences', () => {
    const rawCode = `int add(int a, int b) {
        // Return sum
        return a + b;
    }`;
    const extracted = extractWritableContent(rawCode, { contentType: 'code' });
    assert.strictEqual(extracted.type, 'code');
    assert.ok(extracted.text.includes('return a + b;'));
    assert.ok(!extracted.text.includes('// Return sum'));
});

test('formatCodeForEditorTyping strips leading whitespace and trailing newlines for C-style languages', () => {
    const raw = `const fs = require('fs');

function solve() {
    const input = fs.readFileSync(0, 'utf8');
    process.stdout.write(input);
}

solve();
`;
    const formatted = formatCodeForEditorTyping(raw, 'javascript');
    const lines = formatted.split('\n');
    assert.strictEqual(lines[0], "const fs = require('fs');");
    assert.strictEqual(lines[1], '');
    assert.strictEqual(lines[2], 'function solve() {');
    assert.strictEqual(lines[3], "const input = fs.readFileSync(0, 'utf8');");
    assert.strictEqual(lines[4], 'process.stdout.write(input);');
    assert.strictEqual(lines[5], '}');
    assert.strictEqual(lines[6], '');
    assert.strictEqual(lines[7], 'solve();');
    assert.strictEqual(lines.length, 8); // exactly 8 lines, no trailing line with ghost bracket
});

test('updateGlobalShortcuts does not throw ReferenceError when autoWriteCancel is omitted', () => {
    const { updateGlobalShortcuts } = require('../src/utils/window');
    assert.doesNotThrow(() => {
        updateGlobalShortcuts({}, null, null, null);
    });
});
