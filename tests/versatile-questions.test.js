const test = require('node:test');
const assert = require('node:assert');

const { QUESTION_TYPES, buildQuestionPrompt, normalizeImagePayload } = require('../src/utils/questionHandler');

test('normalizeImagePayload handles single base64 string', () => {
    const raw = 'A'.repeat(120);
    const result = normalizeImagePayload(raw);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0], raw);
});

test('normalizeImagePayload strips data URI scheme', () => {
    const raw = 'data:image/png;base64,' + 'B'.repeat(120);
    const result = normalizeImagePayload(raw);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0], 'B'.repeat(120));
});

test('normalizeImagePayload handles array of multiple images', () => {
    const img1 = 'C'.repeat(100);
    const img2 = 'D'.repeat(100);
    const result = normalizeImagePayload([img1, img2]);
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0], img1);
    assert.strictEqual(result[1], img2);
});

test('normalizeImagePayload handles object wrapper with images array', () => {
    const img1 = 'E'.repeat(100);
    const img2 = 'F'.repeat(100);
    const result = normalizeImagePayload({ images: [img1, img2] });
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0], img1);
    assert.strictEqual(result[1], img2);
});

test('normalizeImagePayload handles object wrapper with image property', () => {
    const img = 'G'.repeat(100);
    const result = normalizeImagePayload({ image: img });
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0], img);
});

test('normalizeImagePayload filters invalid or short images', () => {
    assert.deepStrictEqual(normalizeImagePayload(null), []);
    assert.deepStrictEqual(normalizeImagePayload(''), []);
    assert.deepStrictEqual(normalizeImagePayload('short'), []);
    assert.deepStrictEqual(normalizeImagePayload([null, 'short', '']), []);
});

test('buildQuestionPrompt generates specialized MCQ prompt', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.MCQ_SINGLE);
    assert.ok(prompt.includes('Answer: [Option Letter])'), 'Should mandate clear option letter formatting');
    assert.ok(prompt.includes('justification'), 'Should require justification');
});

test('buildQuestionPrompt generates specialized composite passage prompt', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.COMPOSITE_PASSAGE, {
        passageText: 'The Kepler telescope discovered thousands of exoplanets.',
        subQuestionCount: 3,
    });
    assert.ok(prompt.includes('Total 3 questions'), 'Should mention sub-question count');
    assert.ok(prompt.includes('Kepler telescope'), 'Should include passage text');
    assert.ok(prompt.includes('Evidence'), 'Should require citing evidence');
});

test('buildQuestionPrompt generates comprehensive 5 MCQs prompt with Q1 through Q5', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.COMPREHENSIVE_5_MCQ, {
        passageText: 'Long reading comprehension passage regarding economic theory.',
    });
    assert.ok(prompt.includes('Q1: Answer:'), 'Should mandate Q1');
    assert.ok(prompt.includes('Q2: Answer:'), 'Should mandate Q2');
    assert.ok(prompt.includes('Q3: Answer:'), 'Should mandate Q3');
    assert.ok(prompt.includes('Q4: Answer:'), 'Should mandate Q4');
    assert.ok(prompt.includes('Q5: Answer:'), 'Should mandate Q5');
    assert.ok(prompt.includes('NEVER summarize the passage'), 'Should prohibit summarizing');
    assert.ok(prompt.includes('economic theory'), 'Should include passage text');
});

test('buildQuestionPrompt default AUTO mode covers all 4 assessment formats', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.AUTO);
    assert.ok(prompt.includes('Multiple Choice (MCQ)'), 'Should cover MCQs');
    assert.ok(prompt.includes('Comprehensive Passage / 5 MCQs'), 'Should cover 5 MCQs');
    assert.ok(prompt.includes('Subjective / Short Answer'), 'Should cover Subjective');
    assert.ok(prompt.includes('Coding Problem'), 'Should cover Coding');
});

test('buildQuestionPrompt generates optimal coding challenge prompt', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.CODING, {
        programmingLanguage: 'Python 3',
        customInstructions: 'Solve with O(1) extra space',
    });
    assert.ok(prompt.includes('Python 3'), 'Should include language requirement');
    assert.ok(prompt.includes('Time Complexity'), 'Should require Time Complexity');
    assert.ok(prompt.includes('Space Complexity'), 'Should require Space Complexity');
    assert.ok(prompt.includes('O(1) extra space'), 'Should include custom instructions');
});

test('buildQuestionPrompt generates subjective evaluation prompt', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.SUBJECTIVE);
    assert.ok(prompt.includes('Thesis'), 'Should prompt for clear thesis');
    assert.ok(prompt.includes('Key Concepts'), 'Should prompt for key concept keywords');
    assert.ok(prompt.includes('STRICT RULE ON COMPLEXITY'), 'Should forbid Time & Space complexity on subjective questions');
});

test('buildQuestionPrompt generates specialized MULTIPLE_QUESTIONS prompt for multi-item screens', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.MULTIPLE_QUESTIONS);
    assert.ok(prompt.includes('Q[N]: Answer:'), 'Should mandate numbering for each question');
    assert.ok(prompt.includes('multi-select / checkboxes'), 'Should cover multi-select checkboxes');
    assert.ok(prompt.includes('NEVER stop after answering only one question'), 'Should mandate answering all questions');
});

test('buildQuestionPrompt AUTO mode supports multiple questions on screen and multi-select MCQs', () => {
    const prompt = buildQuestionPrompt(QUESTION_TYPES.AUTO);
    assert.ok(prompt.includes('Multiple Questions on Screen'), 'Should explicitly handle multiple questions');
    assert.ok(prompt.includes('Q1: Answer:'), 'Should instruct sequential Q1 labeling');
    assert.ok(prompt.includes('multi-select / checkboxes'), 'Should instruct on multi-select checkboxes');
    assert.ok(prompt.includes('ALWAYS solve ALL visible questions'), 'Should prohibit stopping at question 1');
});

test('buildQuestionPrompt CODING and AUTO modes include code analysis and bug finding directives', () => {
    const codingPrompt = buildQuestionPrompt(QUESTION_TYPES.CODING);
    assert.ok(codingPrompt.includes('Code & Bug Analysis'), 'Should instruct on code & bug analysis');
    assert.ok(codingPrompt.includes('pinpoint the exact bug'), 'Should instruct to pinpoint bugs');

    const autoPrompt = buildQuestionPrompt(QUESTION_TYPES.AUTO);
    assert.ok(autoPrompt.includes('Code Debugging'), 'Should include code debugging in AUTO mode');
    assert.ok(autoPrompt.includes('pinpoint each bug clearly'), 'Should instruct to pinpoint each bug in AUTO mode');
});
