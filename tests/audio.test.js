const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const { pcmToWav, analyzeAudioBuffer } = require('../src/audioUtils');
const { resample24kTo16k } = require('../src/utils/localai');

test('analyzeAudioBuffer calculates correct metrics', () => {
    // Create 100 samples of 16-bit PCM (200 bytes)
    const buffer = Buffer.alloc(200);
    for (let i = 0; i < 100; i++) {
        buffer.writeInt16LE(1000, i * 2);
    }

    const analysis = analyzeAudioBuffer(buffer, 'Test');
    assert.strictEqual(analysis.sampleCount, 100);
    assert.strictEqual(analysis.minValue, 1000);
    assert.strictEqual(analysis.maxValue, 1000);
    assert.strictEqual(analysis.avgValue, 1000);
    assert.strictEqual(analysis.silencePercentage, 0);
});

test('analyzeAudioBuffer handles unaligned buffer slice with odd byteOffset safely', () => {
    // Raw buffer with 1 prepended dummy byte so subarray(1) has odd byteOffset
    const raw = Buffer.alloc(201);
    raw[0] = 0xff;
    for (let i = 0; i < 100; i++) {
        raw.writeInt16LE(500, 1 + i * 2);
    }
    const unalignedSlice = raw.subarray(1);
    assert.strictEqual(unalignedSlice.byteOffset % 2, 1, 'Slice must have an odd byteOffset');

    const analysis = analyzeAudioBuffer(unalignedSlice, 'Unaligned');
    assert.strictEqual(analysis.sampleCount, 100);
    assert.strictEqual(analysis.minValue, 500);
    assert.strictEqual(analysis.maxValue, 500);
});

test('pcmToWav writes valid WAV file header', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wav-test-'));
    const outputPath = path.join(tmpDir, 'test.wav');

    try {
        const pcmData = Buffer.alloc(4800); // 0.1s at 24000Hz 16-bit mono
        pcmToWav(pcmData, outputPath, 24000, 1, 16);

        assert.ok(fs.existsSync(outputPath), 'WAV file must exist');
        const fileContent = fs.readFileSync(outputPath);

        // Check RIFF header
        assert.strictEqual(fileContent.toString('ascii', 0, 4), 'RIFF');
        assert.strictEqual(fileContent.toString('ascii', 8, 12), 'WAVE');
        assert.strictEqual(fileContent.toString('ascii', 12, 16), 'fmt ');
        assert.strictEqual(fileContent.readUInt16LE(20), 1); // PCM format
        assert.strictEqual(fileContent.readUInt16LE(22), 1); // Channels = 1
        assert.strictEqual(fileContent.readUInt32LE(24), 24000); // Sample rate = 24000
        assert.strictEqual(fileContent.toString('ascii', 36, 40), 'data');
        assert.strictEqual(fileContent.readUInt32LE(40), 4800); // Data size = 4800
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});

test('resample24kTo16k correctly resamples audio ratio 3:2', () => {
    // 300 samples at 24kHz = 200 samples at 16kHz
    const inputBuffer = Buffer.alloc(300 * 2);
    for (let i = 0; i < 300; i++) {
        inputBuffer.writeInt16LE(500, i * 2);
    }

    const resampled = resample24kTo16k(inputBuffer);
    assert.strictEqual(resampled.length, 200 * 2, 'Expected 200 samples (400 bytes)');
    const sample = resampled.readInt16LE(0);
    assert.strictEqual(sample, 500);
});
