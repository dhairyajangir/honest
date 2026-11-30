const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMcqAnswerToPattern } = require('../src/utils/capsLed');

test('parseMcqAnswerToPattern parses single MCQ option', () => {
    const result = parseMcqAnswerToPattern('**Answer: B) Berlin**');
    assert.deepEqual(result, { pattern: '2', letters: ['B'] });
});

test('parseMcqAnswerToPattern parses multi-select MCQ options', () => {
    const result = parseMcqAnswerToPattern('**Answer: A) TCP, C) UDP**');
    assert.deepEqual(result, { pattern: '1,3', letters: ['A', 'C'] });
});

test('parseMcqAnswerToPattern parses numbered question format', () => {
    const result = parseMcqAnswerToPattern('**Q1: Answer: D) O(n log n)**');
    assert.deepEqual(result, { pattern: '4', letters: ['D'] });
});

test('parseMcqAnswerToPattern maps UNKNOWN to 5 long pulses', () => {
    const result = parseMcqAnswerToPattern('UNKNOWN');
    assert.deepEqual(result, { pattern: 'long:5', letters: [] });
});

test('parseMcqAnswerToPattern returns null for non-MCQ text', () => {
    assert.equal(parseMcqAnswerToPattern('Here is a detailed explanation of binary search.'), null);
    assert.equal(parseMcqAnswerToPattern(''), null);
});

test('parseMcqAnswerToPattern parses multi-line and prose MCQ answers', () => {
    assert.deepEqual(parseMcqAnswerToPattern('Analyzing the screen...\nThe correct answer is Option C.'), {
        pattern: '3',
        letters: ['C'],
    });
    assert.deepEqual(parseMcqAnswerToPattern('Based on the question:\n**Answer: A) Merge Sort**'), {
        pattern: '1',
        letters: ['A'],
    });
});
