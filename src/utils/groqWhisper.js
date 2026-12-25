const GROQ_TRANSCRIPTIONS_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const DEFAULT_GROQ_WHISPER_MODEL = 'whisper-large-v3-turbo';
const DEFAULT_GEMINI_STT_MODEL = 'gemini-flash-latest';

const HALLUCINATION_PHRASES = new Set([
    'thank you',
    'thank you.',
    'thanks for watching',
    'thanks for watching.',
    'bye',
    'bye.',
    'you',
    '.',
    '[blank_audio]',
    '(blank audio)',
]);

/**
 * Wraps raw 16-bit signed little-endian PCM into a standard RIFF WAV buffer.
 */
function pcmToWavBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) {
    const byteRate = sampleRate * channels * (bitDepth / 8);
    const blockAlign = channels * (bitDepth / 8);
    const dataSize = pcmBuffer.length;
    const header = Buffer.alloc(44);

    header.write('RIFF', 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // PCM chunk size
    header.writeUInt16LE(1, 20); // PCM format
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitDepth, 34);
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40);

    return Buffer.concat([header, pcmBuffer]);
}

/**
 * Computes RMS amplitude of 16-bit signed little-endian PCM audio.
 */
function computePcmRms(pcmBuffer) {
    if (!pcmBuffer || pcmBuffer.length < 2) return 0;
    const sampleCount = Math.floor(pcmBuffer.length / 2);
    let sumSq = 0;
    for (let i = 0; i < sampleCount; i++) {
        const s = pcmBuffer.readInt16LE(i * 2);
        sumSq += s * s;
    }
    return Math.sqrt(sumSq / sampleCount);
}

function isHallucinatedTranscript(text) {
    if (!text || typeof text !== 'string') return true;
    const normalized = text.trim().toLowerCase();
    if (normalized.length < 2) return true;
    return HALLUCINATION_PHRASES.has(normalized);
}

async function transcribeWithGroqWhisper(wavBuffer, apiKey, { language = 'en', model = DEFAULT_GROQ_WHISPER_MODEL } = {}) {
    if (!apiKey || !apiKey.trim()) {
        throw new Error('Groq API key is required for Whisper STT');
    }

    const langCode = String(language || 'en').split('-')[0].toLowerCase() || 'en';
    const form = new FormData();
    form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'audio.wav');
    form.append('model', model);
    form.append('response_format', 'json');
    form.append('language', langCode);

    const res = await fetch(GROQ_TRANSCRIPTIONS_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: form,
    });

    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Groq Whisper HTTP ${res.status}: ${errText.slice(0, 160)}`);
    }

    const data = await res.json();
    const text = (data?.text || '').trim();
    return isHallucinatedTranscript(text) ? '' : text;
}

async function transcribeWithGemini(wavBuffer, apiKey, { model = DEFAULT_GEMINI_STT_MODEL, language = 'en' } = {}) {
    if (!apiKey || !apiKey.trim()) {
        throw new Error('Gemini API key is required for Gemini STT');
    }

    const cleanModel = String(model || DEFAULT_GEMINI_STT_MODEL).replace(/^models\//, '');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent`;
    const langHint = String(language || 'en').split('-')[0].toLowerCase() || 'en';

    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [
                        {
                            text: `Transcribe the spoken audio verbatim (language: ${langHint}). Return only the transcription text, with no extra commentary or markdown.`,
                        },
                        {
                            inlineData: {
                                mimeType: 'audio/wav',
                                data: wavBuffer.toString('base64'),
                            },
                        },
                    ],
                },
            ],
            generationConfig: {
                temperature: 0,
            },
        }),
    });

    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Gemini STT HTTP ${res.status}: ${errText.slice(0, 160)}`);
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';
    return isHallucinatedTranscript(text) ? '' : text;
}

/**
 * Creates a streaming VAD buffer that detects speech utterances in 24kHz mono PCM
 * and invokes `onUtterance(wavBuffer)` as soon as a phrase finishes.
 */
function createGroqWhisperStream({
    sampleRate = 24000,
    speechRmsThreshold = 420,
    silenceHoldMs = 700,
    minSpeechMs = 450,
    maxUtteranceMs = 12000,
    onUtterance,
} = {}) {
    const bytesPerMs = (sampleRate * 2) / 1000;
    let chunks = [];
    let totalBytes = 0;
    let speechBytes = 0;
    let silenceMs = 0;
    let inSpeech = false;

    function flush() {
        if (chunks.length === 0) return;
        const pcm = Buffer.concat(chunks);
        const hadEnoughSpeech = speechBytes >= minSpeechMs * bytesPerMs;
        chunks = [];
        totalBytes = 0;
        speechBytes = 0;
        silenceMs = 0;
        inSpeech = false;

        if (hadEnoughSpeech && typeof onUtterance === 'function') {
            onUtterance(pcmToWavBuffer(pcm, sampleRate, 1, 16));
        }
    }

    function pushPcm(pcmBuffer) {
        if (!pcmBuffer || pcmBuffer.length < 2) return;
        const rms = computePcmRms(pcmBuffer);
        const chunkMs = pcmBuffer.length / bytesPerMs;

        if (rms >= speechRmsThreshold) {
            inSpeech = true;
            silenceMs = 0;
            speechBytes += pcmBuffer.length;
            chunks.push(pcmBuffer);
            totalBytes += pcmBuffer.length;
        } else if (inSpeech) {
            silenceMs += chunkMs;
            chunks.push(pcmBuffer);
            totalBytes += pcmBuffer.length;
            if (silenceMs >= silenceHoldMs) {
                flush();
                return;
            }
        }

        if (inSpeech && totalBytes >= maxUtteranceMs * bytesPerMs) {
            flush();
        }
    }

    function reset() {
        chunks = [];
        totalBytes = 0;
        speechBytes = 0;
        silenceMs = 0;
        inSpeech = false;
    }

    return { pushPcm, flush, reset };
}

module.exports = {
    DEFAULT_GROQ_WHISPER_MODEL,
    DEFAULT_GEMINI_STT_MODEL,
    pcmToWavBuffer,
    computePcmRms,
    isHallucinatedTranscript,
    transcribeWithGroqWhisper,
    transcribeWithGemini,
    createGroqWhisperStream,
};
