const test = require('node:test');
const assert = require('node:assert/strict');
const {
    DEFAULT_GEMINI_STT_MODEL,
    pcmToWavBuffer,
    computePcmRms,
    isHallucinatedTranscript,
    transcribeWithGemini,
    createGroqWhisperStream,
} = require('../src/utils/groqWhisper');

test('pcmToWavBuffer creates valid 44-byte RIFF WAV header', () => {
    const pcm = Buffer.alloc(4800);
    const wav = pcmToWavBuffer(pcm, 24000, 1, 16);
    assert.equal(wav.length, 4844);
    assert.equal(wav.slice(0, 4).toString('ascii'), 'RIFF');
    assert.equal(wav.slice(8, 12).toString('ascii'), 'WAVE');
    assert.equal(wav.readUInt32LE(24), 24000);
});

test('computePcmRms measures silence vs speech energy', () => {
    const silent = Buffer.alloc(960);
    assert.equal(computePcmRms(silent), 0);

    const tone = Buffer.alloc(960);
    for (let i = 0; i < 480; i++) {
        tone.writeInt16LE(2000, i * 2);
    }
    assert.equal(computePcmRms(tone), 2000);
});

test('isHallucinatedTranscript filters blank/hallucinated Whisper outputs', () => {
    assert.equal(isHallucinatedTranscript(''), true);
    assert.equal(isHallucinatedTranscript('Thank you.'), true);
    assert.equal(isHallucinatedTranscript('[BLANK_AUDIO]'), true);
    assert.equal(isHallucinatedTranscript('Explain how React reconciliation works'), false);
});

test('createGroqWhisperStream flushes utterance after speech followed by silence', () => {
    const flushed = [];
    const stream = createGroqWhisperStream({
        sampleRate: 24000,
        speechRmsThreshold: 400,
        silenceHoldMs: 200,
        minSpeechMs: 100,
        onUtterance: wav => flushed.push(wav),
    });

    const speechChunk = Buffer.alloc(4800); // 100ms at 24kHz
    for (let i = 0; i < 2400; i++) speechChunk.writeInt16LE(1500, i * 2);
    const silentChunk = Buffer.alloc(4800); // 100ms silence

    stream.pushPcm(speechChunk);
    stream.pushPcm(speechChunk);
    assert.equal(flushed.length, 0);

    stream.pushPcm(silentChunk);
    stream.pushPcm(silentChunk);
    assert.equal(flushed.length, 1);
    assert.equal(flushed[0].slice(0, 4).toString('ascii'), 'RIFF');
});

test('transcribeWithGemini defaults to gemini-flash-latest and rejects missing key', async () => {
    assert.equal(DEFAULT_GEMINI_STT_MODEL, 'gemini-flash-latest');
    await assert.rejects(() => transcribeWithGemini(Buffer.alloc(44), ''), /Gemini API key is required/);
});
