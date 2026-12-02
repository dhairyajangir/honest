const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanSnippet, extractTopTopics, buildAdaptiveSessionMemory } = require('../src/utils/sessionMemory');

test('cleanSnippet strips markdown and truncates cleanly', () => {
    const res = cleanSnippet('**Answer:** `const x = 1;` — works in O(1) time', 30);
    assert.ok(!res.includes('**'));
    assert.ok(!res.includes('`'));
    assert.ok(res.length <= 30);
});

test('extractTopTopics finds recurring technical keywords and ignores stop words', () => {
    const topics = extractTopTopics([
        { transcription: 'Explain React hooks and Virtual DOM', ai_response: 'React hooks manage state cleanly.' },
        { transcription: 'How does React reconciliation work?', ai_response: 'React diffs the virtual DOM tree.' },
    ]);
    assert.equal(topics[0], 'react');
    assert.ok(!topics.includes('the'));
});

test('buildAdaptiveSessionMemory prioritizes matching profile and respects maxChars', () => {
    const sessions = [
        {
            sessionId: '100',
            profile: 'exam',
            conversationHistory: [{ transcription: 'Q exam', ai_response: 'Answer exam' }],
        },
        {
            sessionId: '200',
            profile: 'interview',
            conversationHistory: [
                { transcription: 'Tell me about microservices', ai_response: 'I designed event-driven Node.js microservices.' },
                { transcription: 'How do you handle scaling?', ai_response: 'Using Redis caching and horizontal autoscaling.' },
            ],
        },
    ];

    const mem = buildAdaptiveSessionMemory(sessions, { profile: 'interview', maxChars: 600 });
    assert.ok(mem.includes('<learned_session_memory>'));
    assert.ok(mem.includes('</learned_session_memory>'));
    assert.ok(mem.includes('microservices'));
    assert.ok(mem.length <= 650);
});

test('buildAdaptiveSessionMemory returns empty string when no history exists', () => {
    assert.equal(buildAdaptiveSessionMemory([]), '');
    assert.equal(buildAdaptiveSessionMemory([{ sessionId: '1', conversationHistory: [] }]), '');
});
