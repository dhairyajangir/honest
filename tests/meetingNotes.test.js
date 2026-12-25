const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { buildSessionTranscriptText, buildFallbackMeetingNotes } = require('../src/utils/meetingNotes');

test('buildSessionTranscriptText formats conversation and screen analyses chronologically', () => {
    const transcript = buildSessionTranscriptText({
        conversationHistory: [
            { transcription: 'What is our Q3 target?', ai_response: 'Target is 20% growth.' },
        ],
        screenAnalysisHistory: [{ response: 'Slide shows $2.4M ARR.' }],
    });

    assert.match(transcript, /User: What is our Q3 target\?/);
    assert.match(transcript, /Assistant: Target is 20% growth\./);
    assert.match(transcript, /\[Screen Analysis\]: Slide shows \$2\.4M ARR\./);
});

test('buildFallbackMeetingNotes produces structured Summary, Key Takeaways, and Action Items', () => {
    const md = buildFallbackMeetingNotes({
        profile: 'meeting',
        createdAt: Date.UTC(2026, 11, 25, 10, 0, 0),
        conversationHistory: [{ transcription: 'Discuss launch timeline', ai_response: 'Ship Friday.' }],
        screenAnalysisHistory: [{ response: 'Checklist 100% green.' }],
    });

    assert.match(md, /## Summary/);
    assert.match(md, /Business Meeting/);
    assert.match(md, /## Key Takeaways/);
    assert.match(md, /Discuss launch timeline/);
    assert.match(md, /## Action Items/);
    assert.match(md, /- \[ \]/);
});

test('storage.saveSessionNotes persists notes locally without overwriting conversationHistory', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-notes-test-'));
    const prevEnv = process.env.BSDK_CONFIG_DIR;
    process.env.BSDK_CONFIG_DIR = tmpDir;
    delete require.cache[require.resolve('../src/storage')];
    const storage = require('../src/storage');

    try {
        storage.initializeStorage();
        storage.saveSession('sess-1', {
            createdAt: 1700000000000,
            profile: 'meeting',
            conversationHistory: [{ transcription: 'Hello', ai_response: 'Hi' }],
            screenAnalysisHistory: [],
        });

        const saved = storage.saveSessionNotes('sess-1', {
            content: '## Summary\nQuick sync.',
            updatedAt: 1700000005000,
            generatedBy: 'manual',
        });

        assert.equal(saved.content, '## Summary\nQuick sync.');
        const loaded = storage.getSession('sess-1');
        assert.equal(loaded.notes.content, '## Summary\nQuick sync.');
        assert.equal(loaded.conversationHistory.length, 1);

        const list = storage.getAllSessions();
        assert.equal(list[0].hasNotes, true);
    } finally {
        storage.flushPendingWrites();
        if (prevEnv === undefined) delete process.env.BSDK_CONFIG_DIR;
        else process.env.BSDK_CONFIG_DIR = prevEnv;
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
