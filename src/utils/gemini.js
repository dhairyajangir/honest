const { BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('child_process');
const capsLed = require('./capsLed');
const ocr = require('./ocr');
const sessionMemory = require('./sessionMemory');
const groqWhisper = require('./groqWhisper');
const { verifyLicenseKey, sendProxiedAiRequest } = require('./license');

// @google/genai is a large dependency and is not needed until a session actually
// starts, so it is loaded on first use rather than during app boot.
let _genai = null;
function genai() {
    if (!_genai) _genai = require('@google/genai');
    return _genai;
}
const Modality = new Proxy(
    {},
    {
        get: (_t, prop) => genai().Modality[prop],
    }
);
const HarmCategory = new Proxy(
    {},
    {
        get: (_t, prop) => genai().HarmCategory[prop],
    }
);
const HarmBlockThreshold = new Proxy(
    {},
    {
        get: (_t, prop) => genai().HarmBlockThreshold[prop],
    }
);

// One client per API key instead of a fresh one per request.
const _aiClients = new Map();
function getAiClient(apiKey, options = {}) {
    const cleanKey = sanitizeApiKey(apiKey);
    const clientOptions = {
        vertexai: false, // Explicitly route Google AI Studio API keys to generativelanguage.googleapis.com
        ...options,
    };
    const key = cleanKey + '|' + JSON.stringify(clientOptions);
    let client = _aiClients.get(key);
    if (!client) {
        client = new (genai().GoogleGenAI)({ apiKey: cleanKey, ...clientOptions });
        _aiClients.set(key, client);
    }
    return client;
}

// Debug-only; loading it eagerly pulled fs/os helpers into every launch.
function saveDebugAudio(...args) {
    return require('../audioUtils').saveDebugAudio(...args);
}
const { getSystemPrompt } = require('./prompts');
const { buildQuestionPrompt, normalizeImagePayload, QUESTION_TYPES } = require('./questionHandler');
const {
    getAvailableModel,
    incrementLimitCount,
    getApiKey,
    getGroqApiKey,
    getOpenRouterApiKey,
    getCredentials,
    incrementCharUsage,
    getConfig,
    getPreferences,
    rotateGeminiApiKey,
    getGeminiApiKeys,
    sanitizeApiKey,
    markModelCongested,
    markModelHealthy,
    isModelInCooldown,
    markKeyInvalid,
    isKeyInvalid,
    parseGeminiApiKeys,
} = require('../storage');

// Key Rate-Limit Cooldown tracking & Smart Rotator
const _keyCooldowns = new Map();

function markKeyRateLimited(key, cooldownMs = 45000) {
    if (!key) return;
    const clean = sanitizeApiKey(key);
    _keyCooldowns.set(clean, Date.now() + cooldownMs);
    console.log(`[Gemini] Key ...${clean.slice(-4)} marked rate-limited for ${cooldownMs / 1000}s`);
}

function isKeyInCooldown(key) {
    if (!key) return false;
    const clean = sanitizeApiKey(key);
    const expiry = _keyCooldowns.get(clean);
    if (!expiry) return false;
    if (Date.now() > expiry) {
        _keyCooldowns.delete(clean);
        return false;
    }
    return true;
}

function isCreditsOrBillingDepleted(error) {
    if (!error) return false;
    const status = error.status || error.code || error.statusCode;
    if (status === 402 || status === '402') return true;
    const msg = (error.message || '').toLowerCase();
    return (
        msg.includes('402') ||
        msg.includes('prepayment credits') ||
        msg.includes('credits are depleted') ||
        msg.includes('payment required') ||
        msg.includes('billing#prepay') ||
        msg.includes('billing is not enabled')
    );
}

function getNextHealthyKey() {
    const keys = getGeminiApiKeys();
    const envKeys = parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY);
    const candidateKeys = [...new Set([...keys, ...envKeys])].filter(k => !isKeyInvalid(k));

    if (candidateKeys.length === 0) {
        const fallback = getApiKey();
        return fallback && !isKeyInvalid(fallback) ? fallback : null;
    }
    if (candidateKeys.length === 1) return candidateKeys[0];

    for (let i = 0; i < candidateKeys.length; i++) {
        const nextKey = rotateGeminiApiKey();
        if (nextKey && !isKeyInvalid(nextKey) && !isKeyInCooldown(nextKey)) {
            return nextKey;
        }
    }
    const nonCooldown = candidateKeys.find(k => !isKeyInCooldown(k));
    if (nonCooldown) return nonCooldown;
    return candidateKeys[0] || null;
}

function _rotationsLeft(done) {
    const count = (getGeminiApiKeys() || []).length;
    return Math.max(0, Math.max(count, 2) * 2 - done);
}
const { connectCloud, sendCloudAudio, sendCloudText, sendCloudImage, closeCloud, isCloudActive, setOnTurnComplete } = require('./cloud');
const { startTransportLog, logTransportEvent, closeTransportLog } = require('./transportLogger');

// Lazy-loaded to avoid circular dependency (localai.js imports from gemini.js)
let _localai = null;
function getLocalAi() {
    if (!_localai) _localai = require('./localai');
    return _localai;
}

// Provider mode: 'byok', 'cloud', or 'local'
let currentProviderMode = 'byok';

// Groq conversation history for context
let groqConversationHistory = [];

// Conversation tracking variables
let currentSessionId = null;
let currentTranscription = '';
let currentStreamingResponse = '';
let conversationHistory = [];
let screenAnalysisHistory = [];
let currentProfile = null;
let currentCustomPrompt = null;
let isInitializingSession = false;
let currentSystemPrompt = null;

function formatSpeakerResults(results) {
    let text = '';
    for (const result of results) {
        if (result.transcript && result.speakerId) {
            const speakerLabel = result.speakerId === 1 ? 'Interviewer' : 'Candidate';
            text += `[${speakerLabel}]: ${result.transcript}\n`;
        }
    }
    return text;
}

// Audio capture variables
let systemAudioProc = null;
let messageBuffer = '';
let groqRequestStartedForTurn = false;

const GROQ_MAX_COMPLETION_TOKENS = 16384;
const GROQ_EMPTY_RESPONSE_MESSAGE =
    'Groq reached the maximum completion-token limit before returning a final answer. Disable thinking in Home → AI responses and try again.';

// Reconnection variables
let isUserClosing = false;
let sessionParams = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 3;
const RECONNECT_DELAY = 2000;

function sendToRenderer(channel, data) {
    try {
        const windows = BrowserWindow?.getAllWindows?.() || [];
        if (windows.length > 0 && windows[0]?.webContents) {
            windows[0].webContents.send(channel, data);
        }
    } catch {
        // Ignored in headless or test environments
    }
}

// Build context message for session restoration
function buildContextMessage() {
    const lastTurns = conversationHistory.slice(-20);
    const validTurns = lastTurns.filter(turn => turn.transcription?.trim() && turn.ai_response?.trim());

    if (validTurns.length === 0) return null;

    const contextLines = validTurns.map(turn => `[Interviewer]: ${turn.transcription.trim()}\n[Your answer]: ${turn.ai_response.trim()}`);

    return `Session reconnected. Here's the conversation so far:\n\n${contextLines.join('\n\n')}\n\nContinue from here.`;
}

// Conversation management functions
function initializeNewSession(profile = null, customPrompt = null) {
    currentSessionId = Date.now().toString();
    startTransportLog(currentSessionId);
    currentTranscription = '';
    groqRequestStartedForTurn = false;
    conversationHistory = [];
    screenAnalysisHistory = [];
    groqConversationHistory = [];
    currentProfile = profile;
    currentCustomPrompt = customPrompt;
    console.log('New conversation session started:', currentSessionId, 'profile:', profile);

    // Save initial session with profile context
    if (profile) {
        sendToRenderer('save-session-context', {
            sessionId: currentSessionId,
            profile: profile,
            customPrompt: customPrompt || '',
        });
    }
}

async function sendImagesViaOcr(images, prompt, preferredProvider = 'deepseek') {
    sendToRenderer('update-status', 'Reading screen (OCR)...');
    const ocrResult = await ocr.extractTextFromImages(images);
    if (!ocrResult.success || !ocrResult.text) {
        return { success: false, error: ocrResult.error || 'Could not extract text from screen' };
    }
    const combinedPrompt = `${prompt}\n\nScreen text (OCR):\n${ocrResult.text}`;
    if (preferredProvider === 'deepseek' && directProvider('deepseek')) {
        return sendToDirectProvider(combinedPrompt, [], 'deepseek');
    }
    return sendToConfiguredTextProvider(combinedPrompt);
}

function maybeAutoPulseLed(aiResponse) {
    try {
        const config = getConfig();
        if (!config.ledEnabled || config.ledAutoPulseMcq === false) return;
        if (capsLed.parseMcqAnswerToPattern(aiResponse)) {
            capsLed.pulseMcqAnswer(aiResponse).catch(err => {
                console.warn('[CapsLED] Auto-pulse failed:', err.message);
            });
        }
    } catch (_) {}
}

function saveConversationTurn(transcription, aiResponse) {
    currentStreamingResponse = '';
    if (!currentSessionId) {
        initializeNewSession();
    }

    const conversationTurn = {
        timestamp: Date.now(),
        transcription: transcription.trim(),
        ai_response: aiResponse.trim(),
    };

    conversationHistory.push(conversationTurn);
    console.log('Saved conversation turn:', conversationTurn);

    // Send to renderer to save in IndexedDB
    sendToRenderer('save-conversation-turn', {
        sessionId: currentSessionId,
        turn: conversationTurn,
        fullHistory: conversationHistory,
    });

    maybeAutoPulseLed(aiResponse);
}

function saveScreenAnalysis(prompt, response, model) {
    currentStreamingResponse = '';
    if (!currentSessionId) {
        initializeNewSession();
    }

    const analysisEntry = {
        timestamp: Date.now(),
        prompt: prompt,
        response: response.trim(),
        model: model,
    };

    screenAnalysisHistory.push(analysisEntry);
    console.log('Saved screen analysis:', analysisEntry);

    // Send to renderer to save
    sendToRenderer('save-screen-analysis', {
        sessionId: currentSessionId,
        analysis: analysisEntry,
        fullHistory: screenAnalysisHistory,
        profile: currentProfile,
        customPrompt: currentCustomPrompt,
    });

    maybeAutoPulseLed(response);
}

function getCurrentSessionData() {
    return {
        sessionId: currentSessionId,
        history: conversationHistory,
    };
}

function getLatestResponse() {
    if (currentStreamingResponse && currentStreamingResponse.trim()) {
        return currentStreamingResponse.trim();
    }
    if (screenAnalysisHistory && screenAnalysisHistory.length > 0) {
        for (let i = screenAnalysisHistory.length - 1; i >= 0; i--) {
            const entry = screenAnalysisHistory[i];
            if (entry && entry.response && entry.response.trim()) {
                return entry.response.trim();
            }
        }
    }
    if (conversationHistory && conversationHistory.length > 0) {
        for (let i = conversationHistory.length - 1; i >= 0; i--) {
            const turn = conversationHistory[i];
            if (turn && turn.ai_response && turn.ai_response.trim()) {
                return turn.ai_response.trim();
            }
        }
    }
    return '';
}

async function getEnabledTools() {
    const tools = [];

    // This used to read renderer localStorage via executeJavaScript (behind a hardcoded
    // 100ms sleep) for a key the app never writes there - so the Google Search toggle in
    // Settings had no effect and search was always on. Read the actual stored preference.
    const googleSearchEnabled = require('../storage').getPreferences().googleSearchEnabled === true;

    if (googleSearchEnabled) {
        tools.push({ googleSearch: {} });
    }

    return tools;
}

// helper to check if groq has been configured
function hasGroqKey() {
    const key = getGroqApiKey();
    return key && key.trim() != '';
}

// helper to check if openrouter has been configured
function hasOpenRouterKey() {
    const key = getOpenRouterApiKey();
    return key && key.trim() != '';
}

function directProvider(preferredName = null) {
    const credentials = getCredentials();
    const xaiKey = (credentials.xaiApiKey || process.env.XAI_API_KEY || '').trim();
    const deepseekKey = (credentials.deepseekApiKey || process.env.DEEPSEEK_API_KEY || '').trim();

    if (preferredName === 'deepseek') {
        const model = getConfig().deepseekModel || 'deepseek-flash';
        return deepseekKey
            ? { name: 'DeepSeek', key: deepseekKey, endpoint: 'https://api.deepseek.com/chat/completions', model, supportsVision: model === 'deepseek-flash' }
            : null;
    }
    if (preferredName === 'xai') {
        return xaiKey
            ? { name: 'xAI', key: xaiKey, endpoint: 'https://api.x.ai/v1/chat/completions', model: getConfig().xaiModel || 'grok-4.3', supportsVision: true }
            : null;
    }

    if (xaiKey) return { name: 'xAI', key: xaiKey, endpoint: 'https://api.x.ai/v1/chat/completions', model: getConfig().xaiModel || 'grok-4.3', supportsVision: true };
    if (deepseekKey) {
        const model = getConfig().deepseekModel || 'deepseek-flash';
        return { name: 'DeepSeek', key: deepseekKey, endpoint: 'https://api.deepseek.com/chat/completions', model, supportsVision: model === 'deepseek-flash' };
    }
    return null;
}

async function sendToDirectProvider(text, images = [], preferredName = null) {
    const provider = directProvider(preferredName);
    if (!provider) return { success: false, error: 'No xAI or DeepSeek key configured' };
    try {
        const useImages = images.length > 0 && provider.supportsVision;
        const content = useImages ? [{ type: 'text', text }, ...images.map(image => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${image}` } }))] : text;
        const result = await streamOpenAiCompletions({ endpoint: provider.endpoint, apiKey: provider.key, model: provider.model, messages: [{ role: 'system', content: getEffectiveSystemPrompt() }, { role: 'user', content }], label: provider.name, prefix: provider.name.toLowerCase() });
        if (!result.ok) return { success: false, error: `${provider.name} request failed (HTTP ${result.status}). Check the key, model, and account access.` };
        const answer = stripThinkingTags(result.fullText, true);
        if (!answer) return { success: false, error: `${provider.name} returned an empty response` };
        saveConversationTurn(text, answer);
        sendToRenderer('update-status', 'Ready');
        return { success: true, text: answer, model: provider.model };
    } catch (error) {
        sendToRenderer('update-status', `${provider.name} error: ${error.message}`);
        return { success: false, error: error.message };
    }
}

function shouldPreferDeepSeek() {
    const preferred = getConfig().aiResponseProvider || 'auto';
    if (preferred === 'deepseek') return true;
    if (preferred !== 'auto') return false;
    const profile = getPreferences().selectedProfile || currentProfile || '';
    return profile === 'exam' || profile === 'versatile_exam';
}

async function sendToConfiguredTextProvider(text) {
    const preferred = getConfig().aiResponseProvider || 'auto';

    if (shouldPreferDeepSeek() && directProvider('deepseek')) {
        return sendToDirectProvider(text, [], 'deepseek');
    }
    if (preferred === 'xai' && directProvider('xai')) {
        return sendToDirectProvider(text, [], 'xai');
    }
    if (preferred === 'groq' && hasGroqKey()) {
        return sendToGroq(text);
    }
    if (preferred === 'openrouter' && hasOpenRouterKey()) {
        return sendToOpenRouter(text);
    }
    if (preferred === 'gemini' && getApiKey()) {
        return sendImageToGeminiHttp([], text);
    }

    if (hasOpenRouterKey()) {
        const result = await sendToOpenRouter(text);
        if (result && result.success) return result;
    }
    if (hasGroqKey()) {
        const result = await sendToGroq(text);
        if (result && result.success) return result;
    }
    if (directProvider()) {
        const result = await sendToDirectProvider(text);
        if (result && result.success) return result;
    }
    if (getApiKey()) {
        return sendImageToGeminiHttp([], text);
    }
    return { success: false, error: 'No text provider configured' };
}

let groqWhisperStream = null;
let groqSttInFlight = false;

function getOrCreateGroqWhisperStream() {
    if (groqWhisperStream) return groqWhisperStream;
    groqWhisperStream = groqWhisper.createGroqWhisperStream({
        sampleRate: 24000,
        onUtterance: async wavBuffer => {
            const groqKey = getGroqApiKey();
            const geminiKey = getApiKey();
            if ((!groqKey && !geminiKey) || groqSttInFlight) return;
            groqSttInFlight = true;
            try {
                sendToRenderer('update-status', 'Transcribing...');
                const lang = getPreferences().selectedLanguage || 'en-US';
                let transcript = '';
                if (groqKey) {
                    transcript = await groqWhisper.transcribeWithGroqWhisper(wavBuffer, groqKey, {
                        language: lang,
                        model: groqWhisper.DEFAULT_GROQ_WHISPER_MODEL,
                    });
                } else if (geminiKey) {
                    transcript = await groqWhisper.transcribeWithGemini(wavBuffer, geminiKey, {
                        language: lang,
                        model: groqWhisper.DEFAULT_GEMINI_STT_MODEL,
                    });
                }
                if (transcript) {
                    console.log('[STT] Transcript:', transcript);
                    sendToRenderer('live-transcription', transcript);
                    await sendToConfiguredTextProvider(transcript);
                } else {
                    sendToRenderer('update-status', 'Listening...');
                }
            } catch (err) {
                console.warn('[STT] Error:', err.message);
                sendToRenderer('update-status', 'Listening...');
            } finally {
                groqSttInFlight = false;
            }
        },
    });
    return groqWhisperStream;
}

function processGroqSttAudio(pcmBuffer) {
    if (!hasGroqKey() && !getApiKey()) return;
    getOrCreateGroqWhisperStream().pushPcm(pcmBuffer);
}

function resetGroqSttStream() {
    if (groqWhisperStream) {
        groqWhisperStream.reset();
        groqWhisperStream = null;
    }
    groqSttInFlight = false;
}

function sendFinalTranscriptionToGroq() {
    if (groqRequestStartedForTurn) {
        return;
    }

    const transcription = currentTranscription.trim();
    if (transcription === '') {
        return;
    }

    if (hasGroqKey()) {
        groqRequestStartedForTurn = true;
        sendToGroq(transcription);
        return;
    }

    if (directProvider()) {
        groqRequestStartedForTurn = true;
        sendToConfiguredTextProvider(transcription);
    }
}

function trimConversationHistoryForGemma(history, maxChars = 42000) {
    if (!history || history.length === 0) return [];
    let totalChars = 0;
    const trimmed = [];

    for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        const turnChars = (turn.content || '').length;

        if (totalChars + turnChars > maxChars) break;
        totalChars += turnChars;
        trimmed.unshift(turn);
    }
    return trimmed;
}

function stripThinkingTags(text, isFinal = false) {
    if (!text) return '';
    const trimmedStart = text.trimStart();
    if (!isFinal && ('<think>'.startsWith(trimmedStart) || '<thought>'.startsWith(trimmedStart) || '<thinking>'.startsWith(trimmedStart))) {
        return '';
    }

    const stripped = text.replace(/<(think|thought|thinking)>[\s\S]*?<\/\1>/gi, '').trim();
    if (stripped) {
        return stripped.replace(/<(think|thought|thinking)>[\s\S]*$/gi, '').trim();
    }

    if (!isFinal) {
        return '';
    }

    // On final response, if all content was within an unclosed thinking tag,
    // strip the tag markers so the answer is preserved instead of dropped.
    return text.replace(/<\/?(think|thought|thinking)>/gi, '').trim();
}

function getGroqReasoningOptions(model, disableThinking) {
    if (model.includes('qwen3')) {
        const options = {
            reasoning_format: 'hidden',
        };

        if (disableThinking) {
            options.reasoning_effort = 'none';
        }

        return options;
    }

    if (model.startsWith('openai/gpt-oss-')) {
        return {
            include_reasoning: false,
        };
    }

    return {};
}

function getEffectiveSystemPrompt() {
    let basePrompt = currentSystemPrompt;
    let profile = currentProfile || 'interview';
    if (!basePrompt) {
        try {
            const { getPreferences } = require('../storage');
            const prefs = getPreferences();
            profile = prefs.selectedProfile || currentProfile || 'interview';
            const customPrompt = (prefs.customPrompt || '').trim();
            const googleSearchEnabled = prefs.googleSearchEnabled === true;
            basePrompt = getSystemPrompt(profile, customPrompt, googleSearchEnabled);
        } catch (_) {
            basePrompt =
                'You are an ultra-fast assessment solver. Rules:\n1. For MCQs, state only the correct option on line 1 immediately.\n2. For Subjective, give concise, on-point answers.\n3. For Coding, provide the most optimized answer shown on screen.\nZero fluff, zero pleasantries.';
        }
    }
    const learned = sessionMemory.getLearnedContextForProfile(profile);
    return learned ? `${basePrompt}\n\n${learned}` : basePrompt;
}

// Shared OpenAI-compatible chat completions streaming (used by Groq and OpenRouter)
async function streamOpenAiCompletions({ endpoint, apiKey, model, messages, extraBody = {}, label, prefix, emitToRenderer = true }) {
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model,
            messages,
            stream: true,
            // Low temperature: this is a factual "give the exact answer" assistant, not
            // creative writing. Deterministic output is faster to settle and more accurate.
            temperature: 0.3,
            max_tokens: GROQ_MAX_COMPLETION_TOKENS,
            ...extraBody,
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.error(`${label} API error:`, response.status, errorText);
        logTransportEvent(`${prefix}.http_error`, {
            status: response.status,
            body: errorText,
        });
        return { ok: false, status: response.status, errorText };
    }

    logTransportEvent(`${prefix}.http_response`, {
        status: response.status,
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let isFirst = true;
    let finishReason = null;
    let pendingBuffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const rawChunk = decoder.decode(value, { stream: true });
        logTransportEvent(`${prefix}.stream_chunk`, { chunk: rawChunk });
        pendingBuffer += rawChunk;

        // Split by newline and preserve partial line at end to avoid JSON parse errors
        // when chunk boundary cuts through a JSON message.
        const lines = pendingBuffer.split('\n');
        pendingBuffer = lines.pop() || '';

        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data:')) continue;

            const data = trimmed.slice(5).trim();
            if (data === '[DONE]') continue;

            try {
                const json = JSON.parse(data);
                logTransportEvent(`${prefix}.stream_event`, json);
                finishReason = json.choices?.[0]?.finish_reason || finishReason;
                const token = json.choices?.[0]?.delta?.content || '';
                if (token) {
                    fullText += token;
                    currentStreamingResponse = fullText;
                    if (emitToRenderer) {
                        const displayText = stripThinkingTags(fullText);
                        if (displayText) {
                            sendToRenderer(isFirst ? 'new-response' : 'update-response', displayText);
                            isFirst = false;
                        }
                    }
                }
            } catch (parseError) {
                logTransportEvent(`${prefix}.stream_parse_error`, {
                    data,
                    error: parseError.message,
                });
            }
        }
    }

    // Process any remaining buffered line
    if (pendingBuffer.trim().startsWith('data:')) {
        const data = pendingBuffer.trim().slice(5).trim();
        if (data && data !== '[DONE]') {
            try {
                const json = JSON.parse(data);
                finishReason = json.choices?.[0]?.finish_reason || finishReason;
                const token = json.choices?.[0]?.delta?.content || '';
                if (token) {
                    fullText += token;
                    if (emitToRenderer) {
                        const displayText = stripThinkingTags(fullText);
                        if (displayText) {
                            sendToRenderer(isFirst ? 'new-response' : 'update-response', displayText);
                        }
                    }
                }
            } catch (_) {}
        }
    }

    return { ok: true, fullText, finishReason };
}

async function sendToGroq(transcription) {
    const groqApiKey = getGroqApiKey();
    if (!groqApiKey) {
        console.log('No Groq API key configured, skipping Groq response');
        return { success: false, error: 'No Groq API key configured' };
    }

    if (!transcription || transcription.trim() === '') {
        console.log('Empty transcription, skipping Groq');
        return { success: false, error: 'Empty transcription' };
    }

    const config = getConfig();
    let modelToUse = config.groqModel || 'llama-3.3-70b-versatile';

    console.log(`Sending to Groq (${modelToUse}):`, transcription.substring(0, 100) + '...');
    logTransportEvent('groq.text.request', {
        model: modelToUse,
        transcription,
    });

    groqConversationHistory.push({
        role: 'user',
        content: transcription.trim(),
    });

    if (groqConversationHistory.length > 20) {
        groqConversationHistory = groqConversationHistory.slice(-20);
    }

    try {
        let result = await streamOpenAiCompletions({
            endpoint: 'https://api.groq.com/openai/v1/chat/completions',
            apiKey: groqApiKey,
            model: modelToUse,
            messages: [{ role: 'system', content: getEffectiveSystemPrompt() }, ...groqConversationHistory],
            extraBody: getGroqReasoningOptions(modelToUse, config.disableGroqThinking),
            label: 'Groq',
            prefix: 'groq.text',
        });

        if (!result.ok && result.status === 404 && modelToUse !== 'llama-3.3-70b-versatile') {
            console.warn(`Groq model '${modelToUse}' returned 404, falling back to llama-3.3-70b-versatile`);
            modelToUse = 'llama-3.3-70b-versatile';
            result = await streamOpenAiCompletions({
                endpoint: 'https://api.groq.com/openai/v1/chat/completions',
                apiKey: groqApiKey,
                model: modelToUse,
                messages: [{ role: 'system', content: getEffectiveSystemPrompt() }, ...groqConversationHistory],
                extraBody: getGroqReasoningOptions(modelToUse, config.disableGroqThinking),
                label: 'Groq',
                prefix: 'groq.text',
            });
        }

        if (!result.ok) {
            sendToRenderer('update-status', `Groq error: ${result.status}`);
            return { success: false, error: `Groq error: ${result.status}` };
        }

        const { fullText, finishReason } = result;
        const cleanedResponse = stripThinkingTags(fullText, true);
        const modelKey = modelToUse.split('/').pop();

        const systemPromptChars = getEffectiveSystemPrompt().length;
        const historyChars = groqConversationHistory.reduce((sum, msg) => sum + (msg.content || '').length, 0);
        const inputChars = systemPromptChars + historyChars;
        const outputChars = cleanedResponse.length;

        incrementCharUsage('groq', modelKey, inputChars + outputChars);

        if (cleanedResponse) {
            groqConversationHistory.push({
                role: 'assistant',
                content: cleanedResponse,
            });

            saveConversationTurn(transcription, cleanedResponse);
        } else {
            console.warn(`Groq returned no final answer (${modelToUse})`);
            logTransportEvent('groq.text.empty_response', {
                model: modelToUse,
                fullText,
                finishReason,
            });
            sendToRenderer('new-response', GROQ_EMPTY_RESPONSE_MESSAGE);
            sendToRenderer('update-status', 'Groq reached the completion-token limit');
            return { success: false, error: GROQ_EMPTY_RESPONSE_MESSAGE };
        }

        logTransportEvent('groq.text.completed', {
            model: modelToUse,
            response: cleanedResponse,
        });
        console.log(`Groq response completed (${modelToUse})`);
        sendToRenderer('update-status', 'Ready');
        return { success: true, text: cleanedResponse, model: modelToUse };
    } catch (error) {
        console.error('Error calling Groq API:', error);
        logTransportEvent('groq.text.error', {
            error: error.message,
            stack: error.stack,
        });
        sendToRenderer('update-status', 'Groq error: ' + error.message);
        return { success: false, error: error.message };
    }
}

async function sendImageToGroq(base64Data, prompt, emitToRenderer = true) {
    const groqApiKey = getGroqApiKey();
    const config = getConfig();
    const model = config.groqImageModel;

    const imageList = Array.isArray(base64Data) ? base64Data : [base64Data];
    const totalBytes = imageList.reduce((acc, img) => acc + (typeof img === 'string' ? Buffer.byteLength(img, 'base64') : 0), 0);

    logTransportEvent('groq.image.request', {
        model,
        prompt,
        imageBytes: totalBytes,
        imageCount: imageList.length,
    });

    try {
        const imageContentItems = imageList.map(img => ({
            type: 'image_url',
            image_url: {
                url: `data:image/jpeg;base64,${img}`,
            },
        }));

        const result = await streamOpenAiCompletions({
            endpoint: 'https://api.groq.com/openai/v1/chat/completions',
            apiKey: groqApiKey,
            model,
            messages: [
                { role: 'system', content: getEffectiveSystemPrompt() },
                {
                    role: 'user',
                    content: [{ type: 'text', text: prompt }, ...imageContentItems],
                },
            ],
            extraBody: getGroqReasoningOptions(model, config.disableGroqThinking),
            label: 'Groq image',
            prefix: 'groq.image',
            emitToRenderer,
        });

        if (!result.ok) {
            if (result.status === 404) {
                console.warn(`Groq image model '${model}' returned 404, falling back to local OCR + text model`);
                const ocrFallback = await sendImagesViaOcr(imageList, prompt, hasGroqKey() ? 'groq' : 'deepseek');
                if (ocrFallback && ocrFallback.success) {
                    return ocrFallback;
                }
            }
            return { success: false, error: `Groq error: ${result.status}` };
        }

        const cleanedResponse = stripThinkingTags(result.fullText, true);
        if (!cleanedResponse) {
            logTransportEvent('groq.image.empty_response', {
                model,
                fullText: result.fullText,
                finishReason: result.finishReason,
            });
            return { success: false, error: GROQ_EMPTY_RESPONSE_MESSAGE };
        }

        saveScreenAnalysis(prompt, cleanedResponse, model);
        logTransportEvent('groq.image.completed', {
            model,
            response: cleanedResponse,
        });
        sendToRenderer('update-status', 'Ready');
        return { success: true, text: cleanedResponse, model };
    } catch (error) {
        console.error('Error calling Groq image API:', error);
        logTransportEvent('groq.image.error', {
            error: error.message,
            stack: error.stack,
        });
        return { success: false, error: error.message };
    }
}

async function sendToOpenRouter(transcription) {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
        console.log('No OpenRouter API key configured, skipping OpenRouter response');
        return { success: false, error: 'No OpenRouter API key configured' };
    }

    if (!transcription || transcription.trim() === '') {
        console.log('Empty transcription, skipping OpenRouter');
        return { success: false, error: 'Empty transcription' };
    }

    const model = getConfig().openrouterModel;

    console.log(`Sending to OpenRouter (${model}):`, transcription.substring(0, 100) + '...');
    logTransportEvent('openrouter.text.request', {
        model,
        transcription,
    });

    try {
        const result = await streamOpenAiCompletions({
            endpoint: 'https://openrouter.ai/api/v1/chat/completions',
            apiKey,
            model,
            messages: [
                { role: 'system', content: getEffectiveSystemPrompt() },
                { role: 'user', content: transcription.trim() },
            ],
            label: 'OpenRouter',
            prefix: 'openrouter.text',
        });

        if (!result.ok) {
            sendToRenderer('update-status', `OpenRouter error: ${result.status}`);
            return { success: false, error: `OpenRouter error: ${result.status}` };
        }

        const cleanedResponse = stripThinkingTags(result.fullText, true);
        if (!cleanedResponse) {
            console.warn(`OpenRouter returned no final answer (${model})`);
            sendToRenderer('update-status', 'OpenRouter returned an empty response');
            return { success: false, error: 'OpenRouter returned an empty response' };
        }

        saveConversationTurn(transcription, cleanedResponse);
        logTransportEvent('openrouter.text.completed', {
            model,
            response: cleanedResponse,
        });
        console.log(`OpenRouter response completed (${model})`);
        sendToRenderer('update-status', 'Ready');
        return { success: true, text: cleanedResponse, model };
    } catch (error) {
        console.error('Error calling OpenRouter API:', error);
        sendToRenderer('update-status', 'OpenRouter error: ' + error.message);
        return { success: false, error: error.message };
    }
}

async function sendImageToOpenRouter(base64Data, prompt, emitToRenderer = true) {
    const apiKey = getOpenRouterApiKey();
    const model = getConfig().openrouterImageModel;

    const imageList = Array.isArray(base64Data) ? base64Data : [base64Data];
    const totalBytes = imageList.reduce((acc, img) => acc + (typeof img === 'string' ? Buffer.byteLength(img, 'base64') : 0), 0);

    logTransportEvent('openrouter.image.request', {
        model,
        prompt,
        imageBytes: totalBytes,
        imageCount: imageList.length,
    });

    try {
        const imageContentItems = imageList.map(img => ({
            type: 'image_url',
            image_url: {
                url: `data:image/jpeg;base64,${img}`,
            },
        }));

        const result = await streamOpenAiCompletions({
            endpoint: 'https://openrouter.ai/api/v1/chat/completions',
            apiKey,
            model,
            messages: [
                { role: 'system', content: getEffectiveSystemPrompt() },
                {
                    role: 'user',
                    content: [{ type: 'text', text: prompt }, ...imageContentItems],
                },
            ],
            label: 'OpenRouter image',
            prefix: 'openrouter.image',
            emitToRenderer,
        });

        if (!result.ok) {
            return { success: false, error: `OpenRouter error: ${result.status}` };
        }

        const cleanedResponse = stripThinkingTags(result.fullText, true);
        if (!cleanedResponse) {
            return { success: false, error: 'OpenRouter returned an empty response' };
        }

        saveScreenAnalysis(prompt, cleanedResponse, model);
        logTransportEvent('openrouter.image.completed', {
            model,
            response: cleanedResponse,
        });
        sendToRenderer('update-status', 'Ready');
        return { success: true, text: cleanedResponse, model };
    } catch (error) {
        console.error('Error calling OpenRouter image API:', error);
        logTransportEvent('openrouter.image.error', {
            error: error.message,
            stack: error.stack,
        });
        return { success: false, error: error.message };
    }
}

const EXTRACT_TEXT_PROMPT = 'Extract ALL text from this image verbatim, preserving structure. Output only the extracted text.';

async function extractTextFromImage(base64Data) {
    let result = null;
    if (hasOpenRouterKey()) {
        result = await sendImageToOpenRouter(base64Data, EXTRACT_TEXT_PROMPT, false);
    }
    if ((!result || !result.success) && hasGroqKey()) {
        result = await sendImageToGroq(base64Data, EXTRACT_TEXT_PROMPT, false);
    }
    if (!result || !result.success) {
        result = await sendImageToGeminiHttp(base64Data, EXTRACT_TEXT_PROMPT);
    }
    return result && result.success ? result.text : '';
}

async function processScreenText(combinedPrompt) {
    if (hasOpenRouterKey()) {
        return sendToOpenRouter(combinedPrompt);
    }
    if (hasGroqKey()) {
        return sendToGroq(combinedPrompt);
    }
    if (directProvider()) return sendToDirectProvider(combinedPrompt);
    return { success: false, error: 'No text provider configured' };
}

async function sendToGemma(transcription, _rotations = 0) {
    const apiKey = getApiKey();
    if (!apiKey) {
        console.log('No Gemini API key configured');
        return;
    }

    if (!transcription || transcription.trim() === '') {
        console.log('Empty transcription, skipping Gemma');
        return;
    }

    console.log('Sending to Gemma:', transcription.substring(0, 100) + '...');

    groqConversationHistory.push({
        role: 'user',
        content: transcription.trim(),
    });

    const trimmedHistory = trimConversationHistoryForGemma(groqConversationHistory, 42000);

    try {
        const ai = getAiClient(apiKey);

        const messages = trimmedHistory.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        }));

        const systemPrompt = currentSystemPrompt || 'You are a helpful assistant.';
        const messagesWithSystem = [
            { role: 'user', parts: [{ text: systemPrompt }] },
            { role: 'model', parts: [{ text: 'Understood. I will follow these instructions.' }] },
            ...messages,
        ];

        const response = await ai.models.generateContentStream({
            model: 'gemma-4-26b-a4b-it',
            contents: messagesWithSystem,
            // Was unset: default temp ~1.0 and no output cap, so answers were slow and
            // rambly despite the prompt asking for 1-3 sentences. Bound both.
            // Raised from 800 → 8192 so coding and subjective answers are not truncated.
            config: {
                temperature: 0.3,
                maxOutputTokens: 8192,
                safetySettings: [
                    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                ],
            },
        });

        let fullText = '';
        let isFirst = true;

        try {
            for await (const chunk of response) {
                let chunkText = '';
                try {
                    chunkText = chunk.text;
                } catch (_chunkErr) {
                    const parts = chunk?.candidates?.[0]?.content?.parts;
                    if (Array.isArray(parts)) {
                        chunkText = parts.map(p => p.text || '').join('');
                    }
                }
                if (chunkText) {
                    fullText += chunkText;
                    sendToRenderer(isFirst ? 'new-response' : 'update-response', fullText);
                    isFirst = false;
                }
            }
        } catch (streamError) {
            console.warn(`Gemma stream interrupted: ${streamError.message}`);
            if (!fullText.trim()) throw streamError;
        }

        const systemPromptChars = (currentSystemPrompt || 'You are a helpful assistant.').length;
        const historyChars = trimmedHistory.reduce((sum, msg) => sum + (msg.content || '').length, 0);
        const inputChars = systemPromptChars + historyChars;
        const outputChars = fullText.length;

        incrementCharUsage('gemini', 'gemma-4-26b-a4b-it', inputChars + outputChars);

        if (fullText.trim()) {
            groqConversationHistory.push({
                role: 'assistant',
                content: fullText.trim(),
            });

            if (groqConversationHistory.length > 40) {
                groqConversationHistory = groqConversationHistory.slice(-40);
            }

            saveConversationTurn(transcription, fullText);
        }

        console.log('Gemma response completed');
        sendToRenderer('update-status', 'Listening...');
    } catch (error) {
        const msg = (error.message || '').toLowerCase();
        const isBillingDepleted = isCreditsOrBillingDepleted(error);
        const isRateLimited =
            !isBillingDepleted && (error.status === 429 || msg.includes('resource_exhausted') || msg.includes('rate limit') || msg.includes('quota'));
        const isAuthError =
            error.status === 401 ||
            error.status === 403 ||
            (error.status === 400 &&
                (msg.includes('api key') || msg.includes('api_key') || msg.includes('key not valid') || msg.includes('unauthenticated')));

        if (isBillingDepleted) {
            markKeyInvalid(apiKey, 'prepayment credits depleted (402)');
            const nextKey = getNextHealthyKey();
            if (nextKey && nextKey !== apiKey && _rotationsLeft(_rotations) > 0) {
                console.log(`[Gemini] Key ...${apiKey.slice(-4)} credits depleted (402) — rotated to next key, retrying...`);
                sendToRenderer('update-status', 'Credits depleted — switched to next key');
                groqConversationHistory.pop();
                return sendToGemma(transcription, _rotations + 1);
            }
            sendToRenderer('update-status', 'Gemini credits depleted (402)');
            sendToRenderer(
                'new-response',
                '> ⚠️ **Gemini Billing Error (HTTP 402)**: Your Google Gemini prepayment credits are depleted. Please top up at [Google AI Studio](https://ai.studio/projects) or configure a new key in Settings.'
            );
            return;
        }

        if (isRateLimited) {
            markKeyRateLimited(apiKey);
        }
        if (isAuthError) {
            markKeyInvalid(apiKey, 'invalid key');
        }

        if ((isRateLimited || isAuthError) && _rotationsLeft(_rotations) > 0) {
            const nextKey = rotateGeminiApiKey();
            if (nextKey) {
                console.log(`Gemma key error (${isAuthError ? 'auth/invalid' : 'quota'}) — rotated to next key, retrying...`);
                sendToRenderer('update-status', `Key issue (${isAuthError ? 'invalid' : 'quota'}) — switched to next key`);
                // Pop the user message we just added, sendToGemma will re-add it
                groqConversationHistory.pop();
                return sendToGemma(transcription, _rotations + 1);
            }
        }
        if (isRateLimited) {
            sendToRenderer('update-status', 'All Gemini keys rate-limited — wait a bit and retry');
        }

        console.error('Error calling Gemma API:', error);
        sendToRenderer('update-status', 'Gemma error: ' + error.message);
    }
}

function normalizeGeminiModel(modelName) {
    if (!modelName || typeof modelName !== 'string' || !modelName.trim()) {
        return 'gemini-2.5-flash';
    }
    let cleaned = modelName.trim();
    if (cleaned.startsWith('models/')) {
        cleaned = cleaned.substring(7);
    }
    if (
        cleaned === 'gemini-2.0-flash' ||
        cleaned === 'gemini-2.0-flash-lite' ||
        cleaned === 'gemini-1.5-flash' ||
        cleaned === 'gemini-3.7-flash' ||
        cleaned === 'gemini-3.8-flash'
    ) {
        return 'gemini-2.5-flash';
    }
    return cleaned;
}

async function switchActiveSessionKey(nextKey) {
    if (!nextKey) nextKey = getApiKey();
    if (!nextKey) return { success: false, error: 'No Gemini key available' };

    console.log('[Gemini] Rotating active session key to:', nextKey.slice(0, 6) + '...');

    const hasActiveRef = global.geminiSessionRef && global.geminiSessionRef.current;
    if (hasActiveRef) {
        try {
            isUserClosing = false;
            const oldRef = global.geminiSessionRef.current;
            global.geminiSessionRef.current = null;
            await oldRef.close().catch(() => {});
        } catch (e) {
            console.warn('[Gemini] Error closing previous session socket:', e.message);
        }
    }

    if (sessionParams) {
        sessionParams.apiKey = nextKey;
        reconnectAttempts = 0;
        sendToRenderer('update-status', 'API key switched — reconnecting live session...');

        const newSession = await initializeGeminiSession(nextKey, sessionParams.customPrompt, sessionParams.profile, sessionParams.language, true);
        if (newSession && global.geminiSessionRef) {
            global.geminiSessionRef.current = newSession;
        }
        return { success: true, reconnected: true };
    }

    return { success: true, reconnected: false };
}

async function initializeGeminiSession(
    apiKey,
    customPrompt = '',
    profile = 'interview',
    language = 'en-US',
    isReconnect = false,
    overrideModel = null,
    _rotations = 0
) {
    if (isInitializingSession) {
        console.log('Session initialization already in progress');
        return false;
    }

    // Live audio disabled — skip opening the live session entirely (no connect, no reconnect)
    if (getPreferences().liveAudioEnabled === false) {
        console.log('Live audio disabled — skipping live session');
        return null;
    }

    isInitializingSession = true;
    if (!isReconnect) {
        sendToRenderer('session-initializing', true);
    }

    // Store params for reconnection
    if (!isReconnect) {
        sessionParams = { apiKey, customPrompt, profile, language };
        reconnectAttempts = 0;
    }

    const client = getAiClient(apiKey, {
        vertexai: false,
        httpOptions: { apiVersion: 'v1alpha' },
    });

    // Get enabled tools first to determine Google Search status
    const enabledTools = await getEnabledTools();
    const googleSearchEnabled = enabledTools.some(tool => tool.googleSearch);

    const systemPrompt = getSystemPrompt(profile, customPrompt, googleSearchEnabled);
    currentSystemPrompt = systemPrompt; // Store for Groq

    // Initialize new conversation session only on first connect
    if (!isReconnect) {
        initializeNewSession(profile, customPrompt);
    }

    // Live API WebSocket connection requires a live audio model (gemini-2.0-flash-exp)
    let configuredModel = normalizeGeminiModel(overrideModel || getConfig().geminiLiveModel || 'gemini-3.8-live');
    if (!configuredModel.includes('live') && !configuredModel.includes('native-audio')) {
        configuredModel = 'gemini-3.8-live';
    }

    try {
        const session = await client.live.connect({
            model: configuredModel,
            callbacks: {
                onopen: function () {
                    logTransportEvent('gemini.live.opened', {});
                    sendToRenderer('update-status', 'Live session connected');
                },
                onmessage: function (message) {
                    console.log('----------------', message);
                    logTransportEvent('gemini.live.message', message);

                    // Handle input transcription (what was spoken)
                    if (message.serverContent?.inputTranscription?.results) {
                        currentTranscription += formatSpeakerResults(message.serverContent.inputTranscription.results);
                    } else if (message.serverContent?.inputTranscription?.text) {
                        const text = message.serverContent.inputTranscription.text;
                        if (text.trim() !== '') {
                            currentTranscription += text;
                        }
                    }

                    if (message.serverContent?.inputTranscription) {
                        if (currentTranscription.trim() !== '') {
                            sendToRenderer('live-transcription', currentTranscription.trim());
                        }
                        sendFinalTranscriptionToGroq();
                    }

                    if (!hasGroqKey() && message.serverContent?.outputTranscription?.text) {
                        const isFirstChunk = messageBuffer === '';
                        messageBuffer += message.serverContent.outputTranscription.text;
                        sendToRenderer(isFirstChunk ? 'new-response' : 'update-response', messageBuffer);
                    }

                    if (message.serverContent?.generationComplete) {
                        if (currentTranscription.trim() !== '') {
                            if (!hasGroqKey() && messageBuffer.trim() !== '') {
                                saveConversationTurn(currentTranscription, messageBuffer);
                            }
                            currentTranscription = '';
                        }
                        messageBuffer = '';
                    }

                    if (message.serverContent?.turnComplete) {
                        currentTranscription = '';
                        messageBuffer = '';
                        groqRequestStartedForTurn = false;
                        sendToRenderer('update-status', 'Listening...');
                    }
                },
                onerror: function (e) {
                    console.log('Session error:', e.message);
                    logTransportEvent('gemini.live.error', {
                        error: e.message,
                    });
                    sendToRenderer('update-status', 'Error: ' + e.message);
                },
                onclose: function (e) {
                    console.log('Session closed:', e.reason);
                    logTransportEvent('gemini.live.closed', {
                        reason: e.reason,
                    });

                    // Don't reconnect if user intentionally closed
                    if (isUserClosing) {
                        isUserClosing = false;
                        closeTransportLog();
                        sendToRenderer('update-status', 'Session closed');
                        return;
                    }

                    // Attempt reconnection
                    if (sessionParams && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                        attemptReconnect();
                    } else {
                        closeTransportLog();
                        sendToRenderer('update-status', 'Session closed');
                    }
                },
            },
            config: {
                responseModalities: [Modality.AUDIO],
                proactivity: { proactiveAudio: true },
                outputAudioTranscription: {},
                tools: enabledTools,
                // Enable speaker diarization
                inputAudioTranscription: {
                    enableSpeakerDiarization: true,
                    minSpeakerCount: 2,
                    maxSpeakerCount: 2,
                },
                contextWindowCompression: { slidingWindow: {} },
                speechConfig: { languageCode: language },
                systemInstruction: {
                    parts: [{ text: systemPrompt }],
                },
            },
        });

        isInitializingSession = false;
        if (!isReconnect) {
            sendToRenderer('session-initializing', false);
        }
        return session;
    } catch (error) {
        console.error('Failed to initialize Gemini session:', error);
        const msg = (error.message || '').toLowerCase();

        // Fallback for unsupported or missing live models
        const isModelError = error.status === 404 || msg.includes('not found') || msg.includes('unsupported') || msg.includes('invalid_argument');
        if (isModelError && configuredModel !== 'gemini-2.0-flash-exp') {
            console.warn(`Model '${configuredModel}' not supported for live stream — falling back to 'gemini-2.0-flash-exp'...`);
            sendToRenderer('update-status', `Model issue (${configuredModel}) — falling back to gemini-2.0-flash-exp...`);
            isInitializingSession = false;
            return initializeGeminiSession(apiKey, customPrompt, profile, language, isReconnect, 'gemini-2.0-flash-exp', _rotations);
        }

        // Auto-rotate to next key on rate-limit (429) or invalid key (401/403/400)
        const isBillingDepleted = isCreditsOrBillingDepleted(error);
        const isRateLimited = !isBillingDepleted && (error.status === 429 || msg.includes('resource_exhausted') || msg.includes('quota_exceeded'));
        const isAuthError =
            error.status === 401 ||
            error.status === 403 ||
            (error.status === 400 &&
                (msg.includes('api key') || msg.includes('api_key') || msg.includes('key not valid') || msg.includes('unauthenticated')));

        if (isBillingDepleted) {
            markKeyInvalid(apiKey, 'prepayment credits depleted (402)');
            const nextKey = getNextHealthyKey();
            if (nextKey && nextKey !== apiKey && !isReconnect && _rotationsLeft(_rotations) > 0) {
                console.log(`[Gemini] Key ...${apiKey.slice(-4)} credits depleted (402) on session init — rotated to next key...`);
                sendToRenderer('update-status', 'Credits depleted — trying next key...');
                isInitializingSession = false;
                return initializeGeminiSession(nextKey, customPrompt, profile, language, false, null, _rotations + 1);
            }
            sendToRenderer('update-status', 'Gemini credits depleted (402)');
            sendToRenderer(
                'new-response',
                '> ⚠️ **Gemini Billing Error (HTTP 402)**: Your Google Gemini prepayment credits are depleted. Please top up at [Google AI Studio](https://ai.studio/projects) or configure a new key in Settings.'
            );
            isInitializingSession = false;
            if (!isReconnect) {
                sendToRenderer('session-initializing', false);
            }
            return null;
        }

        if (isRateLimited) {
            markKeyRateLimited(apiKey);
        }
        if (isAuthError) {
            markKeyInvalid(apiKey, 'invalid key');
        }

        if ((isRateLimited || isAuthError) && !isReconnect && _rotationsLeft(_rotations) > 0) {
            const nextKey = rotateGeminiApiKey();
            if (nextKey) {
                console.log(`Gemini key error (${isAuthError ? 'auth/invalid' : 'quota'}) on session init — rotated to next key, retrying...`);
                sendToRenderer('update-status', `Key issue (${isAuthError ? 'invalid' : 'quota'}) — trying next key...`);
                isInitializingSession = false;
                return initializeGeminiSession(nextKey, customPrompt, profile, language, false, null, _rotations + 1);
            }
        }
        if (isRateLimited && !isReconnect) {
            sendToRenderer('update-status', 'All Gemini keys rate-limited — wait a bit and retry');
        }

        isInitializingSession = false;
        if (!isReconnect) {
            sendToRenderer('session-initializing', false);
        }
        return null;
    }
}

async function attemptReconnect() {
    reconnectAttempts++;
    console.log(`Reconnection attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`);

    // Clear stale buffers
    messageBuffer = '';
    currentTranscription = '';
    // Don't reset groqConversationHistory to preserve context across reconnects

    sendToRenderer('update-status', `Reconnecting... (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);

    // Wait before attempting
    await new Promise(resolve => setTimeout(resolve, RECONNECT_DELAY));

    try {
        const session = await initializeGeminiSession(
            sessionParams.apiKey,
            sessionParams.customPrompt,
            sessionParams.profile,
            sessionParams.language,
            true // isReconnect
        );

        if (session && global.geminiSessionRef) {
            global.geminiSessionRef.current = session;

            // Restore context from conversation history via text message
            const contextMessage = buildContextMessage();
            if (contextMessage) {
                try {
                    console.log('Restoring conversation context...');
                    await session.sendRealtimeInput({ text: contextMessage });
                } catch (contextError) {
                    console.error('Failed to restore context:', contextError);
                    // Continue without context - better than failing
                }
            }

            // Don't reset reconnectAttempts here - let it reset on next fresh session
            sendToRenderer('update-status', 'Reconnected! Listening...');
            console.log('Session reconnected successfully');
            return true;
        }
    } catch (error) {
        console.error(`Reconnection attempt ${reconnectAttempts} failed:`, error);
    }

    // If we still have attempts left, try again
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        return attemptReconnect();
    }

    // Max attempts reached - notify frontend
    console.log('Max reconnection attempts reached');
    sendToRenderer('reconnect-failed', {
        message: 'Tried 3 times to reconnect. Must be upstream/network issues. Try restarting or download updated app from site.',
    });
    sessionParams = null;
    return false;
}

function killExistingSystemAudioDump() {
    return new Promise(resolve => {
        console.log('Checking for existing SystemAudioDump processes...');

        // Kill any existing SystemAudioDump processes
        const killProc = spawn('pkill', ['-f', 'SystemAudioDump'], {
            stdio: 'ignore',
        });

        killProc.on('close', code => {
            if (code === 0) {
                console.log('Killed existing SystemAudioDump processes');
            } else {
                console.log('No existing SystemAudioDump processes found');
            }
            resolve();
        });

        killProc.on('error', err => {
            console.log('Error checking for existing processes (this is normal):', err.message);
            resolve();
        });

        // Timeout after 2 seconds
        setTimeout(() => {
            killProc.kill();
            resolve();
        }, 2000);
    });
}

async function startMacOSAudioCapture(geminiSessionRef) {
    if (process.platform !== 'darwin') return false;

    // Kill any existing SystemAudioDump processes first
    await killExistingSystemAudioDump();

    console.log('Starting macOS audio capture with SystemAudioDump...');

    const { app } = require('electron');
    const path = require('path');

    let systemAudioPath;
    if (app.isPackaged) {
        systemAudioPath = path.join(process.resourcesPath, 'SystemAudioDump');
    } else {
        systemAudioPath = path.join(__dirname, '../assets', 'SystemAudioDump');
    }

    console.log('SystemAudioDump path:', systemAudioPath);

    try {
        const fs = require('fs');
        fs.chmodSync(systemAudioPath, 0o755);
    } catch (_) {}

    const spawnOptions = {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
            ...process.env,
        },
    };

    systemAudioProc = spawn(systemAudioPath, [], spawnOptions);
    systemAudioProc.on('error', err => {
        console.error('SystemAudioDump spawn error:', err.message);
    });

    if (!systemAudioProc.pid) {
        console.error('Failed to start SystemAudioDump');
        return false;
    }

    console.log('SystemAudioDump started with PID:', systemAudioProc.pid);

    const CHUNK_DURATION = 0.1;
    const SAMPLE_RATE = 24000;
    const BYTES_PER_SAMPLE = 2;
    const CHANNELS = 2;
    const CHUNK_SIZE = SAMPLE_RATE * BYTES_PER_SAMPLE * CHANNELS * CHUNK_DURATION;

    let audioBuffer = Buffer.alloc(0);

    systemAudioProc.stdout.on('data', data => {
        audioBuffer = Buffer.concat([audioBuffer, data]);

        while (audioBuffer.length >= CHUNK_SIZE) {
            const chunk = audioBuffer.slice(0, CHUNK_SIZE);
            audioBuffer = audioBuffer.slice(CHUNK_SIZE);

            const monoChunk = CHANNELS === 2 ? convertStereoToMono(chunk) : chunk;

            if (currentProviderMode === 'cloud') {
                sendCloudAudio(monoChunk);
            } else if (currentProviderMode === 'local') {
                getLocalAi().processLocalAudio(monoChunk);
            } else if (!geminiSessionRef?.current && (hasGroqKey() || getApiKey())) {
                processGroqSttAudio(monoChunk);
            } else {
                const base64Data = monoChunk.toString('base64');
                sendAudioToGemini(base64Data, geminiSessionRef);
            }

            if (process.env.DEBUG_AUDIO) {
                console.log(`Processed audio chunk: ${chunk.length} bytes`);
                saveDebugAudio(monoChunk, 'system_audio');
            }
        }

        const maxBufferSize = SAMPLE_RATE * BYTES_PER_SAMPLE * 1;
        if (audioBuffer.length > maxBufferSize) {
            audioBuffer = audioBuffer.slice(-maxBufferSize);
        }
    });

    systemAudioProc.stderr.on('data', data => {
        console.error('SystemAudioDump stderr:', data.toString());
    });

    systemAudioProc.on('close', code => {
        console.log('SystemAudioDump process closed with code:', code);
        systemAudioProc = null;
    });

    systemAudioProc.on('error', err => {
        console.error('SystemAudioDump process error:', err);
        systemAudioProc = null;
    });

    return true;
}

function convertStereoToMono(stereoBuffer) {
    if (!stereoBuffer || !Buffer.isBuffer(stereoBuffer) || stereoBuffer.length < 4) {
        return Buffer.alloc(0);
    }
    const samples = Math.floor(stereoBuffer.length / 4);
    const monoBuffer = Buffer.alloc(samples * 2);

    for (let i = 0; i < samples; i++) {
        const leftSample = stereoBuffer.readInt16LE(i * 4);
        monoBuffer.writeInt16LE(leftSample, i * 2);
    }

    return monoBuffer;
}

function stopMacOSAudioCapture() {
    if (systemAudioProc) {
        console.log('Stopping SystemAudioDump...');
        systemAudioProc.kill('SIGTERM');
        systemAudioProc = null;
    }
}

async function sendAudioToGemini(base64Data, geminiSessionRef) {
    if (!geminiSessionRef.current) return;

    try {
        await geminiSessionRef.current.sendRealtimeInput({
            audio: {
                data: base64Data,
                mimeType: 'audio/pcm;rate=24000',
            },
        });
    } catch (error) {
        console.error('Error sending audio to Gemini:', error);
    }
}

async function sendImageToGeminiHttp(base64Data, prompt, _isRetry = false, overrideModel = null, _rotations = 0, overrideApiKey = null) {
    // Get available model based on rate limits
    const model = overrideModel || getAvailableModel();

    // Proactive Round-Robin Auto-Rotation:
    // Automatically rotate to the next healthy key on every single request
    // to distribute quota evenly and prevent any single key from hitting rate limits.
    const apiKey = overrideApiKey || getNextHealthyKey();
    if (!apiKey) {
        const configuredKeys = [...new Set([...getGeminiApiKeys(), ...parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)])];
        const allDepletedOrInvalid = configuredKeys.length > 0 && configuredKeys.every(k => isKeyInvalid(k));
        const errorMsg = allDepletedOrInvalid
            ? 'All configured Gemini API keys are depleted or invalid (HTTP 402). Please add credits at https://ai.studio or add a new free-tier key in Settings.'
            : 'No Gemini API key configured. Please configure an API key in Settings.';
        sendToRenderer('update-status', allDepletedOrInvalid ? 'Credits depleted (402)' : `Error: ${errorMsg}`);
        sendToRenderer(
            'new-response',
            allDepletedOrInvalid
                ? '> ⚠️ **Gemini Billing Error (HTTP 402)**: Your configured Gemini API key credits are depleted.\n>\n> Please top up your prepayment balance at [Google AI Studio](https://ai.studio/projects) or configure a new free-tier key (or Groq/OpenRouter fallback) in **Settings**.'
                : `> ⚠️ **Error**: ${errorMsg}`
        );
        return { success: false, error: errorMsg, creditsDepleted: allDepletedOrInvalid };
    }

    const availablePool = [
        ...new Set([...getGeminiApiKeys(), ...parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)]),
    ].filter(k => !isKeyInvalid(k));
    if (availablePool.length > 1) {
        console.log(
            `[Gemini Auto-Rotate] Using key ...${apiKey.slice(-4)} (${availablePool.indexOf(apiKey) + 1} of ${availablePool.length} active keys)`
        );
    }

    try {
        const ai = getAiClient(apiKey);
        const imageList = Array.isArray(base64Data) ? base64Data : base64Data ? [base64Data] : [];

        const contents = [
            ...imageList.map(img => ({
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: img,
                },
            })),
            { text: prompt },
        ];

        const customPrompt = (getPreferences().customPrompt || '').trim();
        const assessmentRules =
            '1. For Single MCQ: Do NOT include unnecessary information. State ONLY the correct option on line 1 immediately: **Answer: [Option Letter]) [Option Text]**. Do NOT add explanations or justifications. If multi-select (multiple checkboxes/answers correct), list only the correct options: **Answer: [Letter 1]) [Text 1], [Letter 2]) [Text 2]**. ' +
            '2. For Multiple Questions on Screen (any count: 2, 3, 4, 5+ questions, or sub-questions Q1, Q2... or (a), (b)... or passage questions): Systematically solve and label EVERY SINGLE question present on screen in sequential order with only the correct options: ' +
            '**Q1: Answer: [Option Letter]) [Option Text]**\n' +
            '**Q2: Answer: [Option Letter]) [Option Text]**\n' +
            'CRITICAL: Answer ALL questions shown. For MCQs give only the correct option. NEVER answer only one question and stop; ALWAYS solve ALL visible questions without skipping any. ' +
            '3. For Subjective/Theory questions: Provide direct, on-the-point, sufficient answers directly addressing what is asked. Deliver comprehensive points with bold key terms and sufficient technical depth to secure full marks. Elaborate responses, essay padding, and conversational filler are strictly prohibited. STRICT RULE: DO NOT output Time Complexity or Space Complexity for subjective, theory, essay, ethics, or non-coding questions. ' +
            '4. For Coding questions & Debugging: Thoroughly analyze any code, test cases, or compiler errors shown on screen. If existing code has bugs or errors, pinpoint each bug clearly (Line number, root cause, and fix) in 1-2 bullet points before the code. Inspect the code editor on screen: if an existing class name, method signature, template, or standard I/O harness (e.g. Scanner, BufferedReader, reading from System.in) is present, adapt the solution to match that EXACT boilerplate structure, class name, and method signature so it drops seamlessly into the platform. STRICTLY NO COMMENTS inside the code block (no "//", "/*", or "#" comments). Provide the complete, most optimized bug-free runnable solution in a fenced code block without placeholders (NEVER use "// TODO", "...", or omit code). Follow code immediately with Time & Space complexity (for coding problems only). Zero line-by-line prose walkthrough, zero conversational filler, zero preamble. ' +
            '5. STRICT COMPLEXITY RULE: Time Complexity and Space Complexity belong exclusively to programming implementations in coding problems. NEVER include Time Complexity or Space Complexity on subjective questions, essays, theory questions, case studies, or MCQs.';
        const systemInstruction = customPrompt
            ? `${customPrompt}\n\nRules:\n${assessmentRules}`
            : `You are an ultra-fast assessment solver. Rules:\n${assessmentRules}`;

        const maxTokens = 2048;
        console.log(`Sending ${imageList.length} image(s) to ${model} (streaming, maxTokens: ${maxTokens}, key ${apiKey.slice(0, 6)}…)...`);

        const config = {
            systemInstruction: systemInstruction,
            temperature: 0.0,
            // 2,048 tokens is optimal for full runnable code + complexity or theory, avoiding huge memory allocation latency.
            maxOutputTokens: maxTokens,
            // Disable safety filters so assessment/exam content is not blocked.
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
            ],
        };

        // CRITICAL FOR SPEED:
        // In Gemini 2.5 and Gemini 3.x Flash models, thinking budget defaults to an internal reasoning phase
        // that pauses 4–12 seconds before generating any visible tokens.
        // Explicitly setting thinkingBudget: 0 disables reasoning tokens and makes
        // the model start generating the direct answer immediately (<1s TTFT).
        // Lite models (e.g. gemini-3.5-flash-lite) do not support thinkingConfig (returns 400).
        if (!model.includes('lite') && (model.includes('2.5') || model.includes('3.') || model.includes('3-'))) {
            config.thinkingConfig = {
                thinkingBudget: 0,
            };
        }

        const streamPromise = ai.models.generateContentStream({
            model: model,
            contents: contents,
            config: config,
        });

        // 25-second timeout guard to prevent UI freezes on hung connections
        let timeoutId;
        const timeoutPromise = new Promise((_, reject) => {
            timeoutId = setTimeout(() => reject(new Error('Gemini API connection timed out (25s)')), 25000);
            if (timeoutId && timeoutId.unref) timeoutId.unref();
        });

        let response;
        try {
            response = await Promise.race([streamPromise, timeoutPromise]);
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
        }

        // Increment count after successful call
        incrementLimitCount(model);

        // Stream the response
        let fullText = '';
        let isFirst = true;
        let lastSendTime = 0;
        try {
            for await (const chunk of response) {
                let chunkText = '';
                const parts = chunk?.candidates?.[0]?.content?.parts;
                if (Array.isArray(parts)) {
                    chunkText = parts
                        .filter(p => !p.thought)
                        .map(p => p.text || '')
                        .join('');
                }
                if (!chunkText) {
                    try {
                        chunkText = chunk.text || '';
                    } catch (_) {}
                }
                if (chunkText) {
                    fullText += chunkText;
                    currentStreamingResponse = fullText;
                    const now = Date.now();
                    // Instant TTFT on first token; 40ms batching thereafter to prevent IPC flooding
                    if (isFirst || now - lastSendTime >= 40) {
                        sendToRenderer(isFirst ? 'new-response' : 'update-response', fullText);
                        isFirst = false;
                        lastSendTime = now;
                    }
                }
            }
            // Ensure complete final text is delivered to renderer upon stream end
            if (!isFirst) {
                sendToRenderer('update-response', fullText);
            }
        } catch (streamError) {
            console.warn(`Gemini stream interrupted: ${streamError.message}`);
            if (fullText.trim().length > 0) {
                markModelHealthy(model);
                saveScreenAnalysis(prompt, fullText, model);
                sendToRenderer('update-status', 'Ready');
                return { success: true, text: fullText, model: model, partial: true };
            }
            throw streamError;
        }

        if (fullText.trim().length === 0) {
            console.warn(`Gemini model '${model}' returned empty response. Retrying with fallback...`);
            if (!_isRetry) {
                const FALLBACK_CHAIN = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
                const nextCandidate = FALLBACK_CHAIN.find(m => m !== model) || 'gemini-3.5-flash-lite';
                return sendImageToGeminiHttp(base64Data, prompt, true, nextCandidate, _rotations, apiKey);
            }
            const emptyNotice = 'No response text received from model. Please retake screenshot.';
            sendToRenderer('update-status', 'Ready');
            sendToRenderer('new-response', `> ⚠️ **Notice**: ${emptyNotice}`);
            return { success: false, error: emptyNotice };
        }

        // Fast-path: Mark this model as healthy so all future calls execute in zero overhead!
        markModelHealthy(model);
        console.log(`Image response completed from ${model}`);

        // Save screen analysis to history
        saveScreenAnalysis(prompt, fullText, model);

        sendToRenderer('update-status', 'Ready');
        return { success: true, text: fullText, model: model };
    } catch (error) {
        const msg = (error.message || '').toLowerCase();

        // 0. Timeout handling with fast model failover and key rotation
        const isTimeout = msg.includes('timed out') || msg.includes('timeout') || msg.includes('etimedout') || msg.includes('econnreset');
        if (isTimeout && _rotations < 4) {
            markModelCongested(model, 15 * 1000);
            const FAST_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
            const nextCandidate =
                FAST_MODELS.find(m => m !== model && !isModelInCooldown(m)) || FAST_MODELS.find(m => m !== model) || 'gemini-3.5-flash-lite';
            console.warn(`Gemini API connection timed out on model '${model}' (key ...${apiKey.slice(-4)}) — retrying with '${nextCandidate}'...`);
            sendToRenderer('update-status', `Timeout on ${model} — trying ${nextCandidate}...`);

            const nextKey = getNextHealthyKey();
            const targetKey = nextKey && nextKey !== apiKey && !isKeyInvalid(nextKey) ? nextKey : apiKey;
            return sendImageToGeminiHttp(base64Data, prompt, true, nextCandidate, _rotations + 1, targetKey);
        }
        if (isTimeout && hasGroqKey()) {
            sendToRenderer('update-status', 'Gemini timed out — failover to Groq');
            return await sendImageToGroq(base64Data, prompt);
        }

        // 1. High Demand / 503 Service Unavailable handling with model failover chain
        const isHighDemand = error.status === 503 || msg.includes('high demand') || msg.includes('unavailable') || msg.includes('overloaded');
        if (isHighDemand && _rotations < 5) {
            markModelCongested(model);
            const FALLBACK_CHAIN = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
            const nextCandidate = FALLBACK_CHAIN.find(m => m !== model && !isModelInCooldown(m)) || 'gemini-3.5-flash-lite';
            console.warn(`Gemini model '${model}' is experiencing high demand (503) — falling back to '${nextCandidate}'...`);
            sendToRenderer('update-status', `High demand on ${model} — trying ${nextCandidate}...`);
            await new Promise(r => setTimeout(r, 200));
            return sendImageToGeminiHttp(base64Data, prompt, true, nextCandidate, _rotations + 1, apiKey);
        }

        // 2. Model fallback if requested model is deprecated / 404
        const isModelError = error.status === 404 || msg.includes('no longer available') || msg.includes('not_found') || msg.includes('not found');
        if (isModelError && _rotations < 5) {
            markModelCongested(model);
            const FALLBACK_CHAIN = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
            const fallbackModel = FALLBACK_CHAIN.find(m => m !== model && !isModelInCooldown(m)) || 'gemini-3.5-flash-lite';
            console.warn(`Model '${model}' not available — retrying with '${fallbackModel}'...`);
            sendToRenderer('update-status', `Model unavailable — falling back to ${fallbackModel}...`);
            return sendImageToGeminiHttp(base64Data, prompt, true, fallbackModel, _rotations + 1, apiKey);
        }

        // 3. Auto-rotate to next Gemini key on rate-limit / quota / auth / credits errors with intelligent backoff
        const isBillingDepleted = isCreditsOrBillingDepleted(error);
        const isRateLimited =
            !isBillingDepleted && (error.status === 429 || msg.includes('resource_exhausted') || msg.includes('rate limit') || msg.includes('quota'));
        const isAuthError =
            error.status === 401 ||
            error.status === 403 ||
            (error.status === 400 &&
                (msg.includes('api key') ||
                    msg.includes('api_key') ||
                    msg.includes('key not valid') ||
                    msg.includes('invalid_argument') ||
                    msg.includes('unauthenticated')));

        if (isBillingDepleted) {
            markKeyInvalid(apiKey, 'prepayment credits depleted (402)');
            console.warn(`[Gemini] Key ...${apiKey.slice(-4)} prepayment credits depleted (HTTP 402). Checking other keys or fallback...`);

            const candidateKeys = [
                ...new Set([...getGeminiApiKeys(), ...parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)]),
            ].filter(k => !isKeyInvalid(k) && k !== apiKey);

            if (candidateKeys.length > 0 && _rotations < Math.max(candidateKeys.length * 2, 4)) {
                const nextKey = getNextHealthyKey();
                if (nextKey && nextKey !== apiKey && !isKeyInvalid(nextKey)) {
                    console.log(`[Gemini] Switched to next key ...${nextKey.slice(-4)} after credits depleted (402)`);
                    sendToRenderer('update-status', 'Credits depleted — switched to next key');
                    return sendImageToGeminiHttp(base64Data, prompt, true, overrideModel, _rotations + 1, nextKey);
                }
            }

            // Immediately fail over to Groq or OpenRouter without retrying the dead key
            if (hasGroqKey()) {
                console.warn('[Gemini] Key credits depleted (402) — failing over to Groq...');
                sendToRenderer('update-status', 'Gemini credits depleted — failover to Groq');
                return await sendImageToGroq(base64Data, prompt);
            }
            if (hasOpenRouterKey()) {
                console.warn('[Gemini] Key credits depleted (402) — failing over to OpenRouter...');
                sendToRenderer('update-status', 'Gemini credits depleted — failover to OpenRouter');
                return await sendImageToOpenRouter(base64Data, prompt);
            }

            // Immediate user-actionable error without looping or freezing
            const creditNotice =
                'Google Gemini prepayment credits are depleted (HTTP 402). Please top up your prepayment balance at https://ai.studio/projects or configure a new key in Settings.';
            console.error(`[Gemini] All keys depleted/exhausted: ${creditNotice}`);
            sendToRenderer('update-status', 'Gemini credits depleted (402)');
            sendToRenderer(
                'new-response',
                '> ⚠️ **Gemini Billing Error (HTTP 402)**: Your Google Gemini prepayment credits are depleted.\n>\n> Please top up your prepayment balance at [Google AI Studio](https://ai.studio/projects) or configure a new free-tier key (or Groq/OpenRouter fallback) in **Settings**.'
            );
            return { success: false, error: creditNotice, creditsDepleted: true };
        }

        if (isRateLimited) {
            markKeyRateLimited(apiKey);
        }
        if (isAuthError) {
            markKeyInvalid(apiKey, 'invalid key');
        }

        const candidateKeys = [
            ...new Set([...getGeminiApiKeys(), ...parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)]),
        ].filter(k => !isKeyInvalid(k));
        const maxRotationsAllowed = Math.max(candidateKeys.length * 2, 4);

        if ((isRateLimited || isAuthError) && _rotations < maxRotationsAllowed) {
            if (candidateKeys.length > 0) {
                const nextKey = getNextHealthyKey();
                if (nextKey && nextKey !== apiKey) {
                    console.log(`Gemini key issue (${isAuthError ? 'auth/invalid' : 'rate limit'}) — instantly rotated to next key, retrying...`);
                    sendToRenderer('update-status', `Key issue (${isAuthError ? 'invalid' : 'quota'}) — switched to next key`);
                    return sendImageToGeminiHttp(base64Data, prompt, true, overrideModel, _rotations + 1, nextKey);
                }
            }

            // Single key or all keys currently in cooldown: backoff retry before failing
            if (isRateLimited) {
                const delayMs = _rotations === 0 ? 1500 : 3000;
                console.warn(`All Gemini keys rate-limited or in cooldown. Waiting ${delayMs}ms before retry ${_rotations + 1}...`);
                sendToRenderer('update-status', `Rate limit reached — waiting ${Math.round(delayMs / 1000)}s for token bucket...`);
                await new Promise(r => setTimeout(r, delayMs));
                const retryKey = getNextHealthyKey() || apiKey;
                return sendImageToGeminiHttp(base64Data, prompt, true, overrideModel, _rotations + 1, retryKey);
            }
        }

        // 4. Fallback to alternative configured providers (Groq / OpenRouter) if Gemini fails
        if (hasGroqKey()) {
            console.warn('Gemini temporarily unavailable — failing over to Groq...');
            sendToRenderer('update-status', 'Gemini unavailable — failover to Groq');
            return await sendImageToGroq(base64Data, prompt);
        }
        if (hasOpenRouterKey()) {
            console.warn('Gemini temporarily unavailable — failing over to OpenRouter...');
            sendToRenderer('update-status', 'Gemini unavailable — failover to OpenRouter');
            return await sendImageToOpenRouter(base64Data, prompt);
        }

        let userNotice = error.message;
        if (isRateLimited) {
            userNotice =
                'Google Gemini rate limit / quota exceeded across available keys. Please wait 30 seconds or add more API keys in Settings to automatically rotate.';
        } else if (isAuthError) {
            userNotice = 'Invalid or expired Gemini API key. Please verify your API key in Settings.';
        } else if (isHighDemand) {
            userNotice = 'Google Gemini is currently experiencing temporary high demand (503). Retrying shortly or configure a Groq/OpenRouter key.';
        }

        console.error('Error sending image to Gemini HTTP:', error);
        sendToRenderer('update-status', `Error: ${userNotice}`);
        sendToRenderer('new-response', `> ⚠️ **Error**: ${userNotice}`);
        return { success: false, error: userNotice };
    }
}

function setupGeminiIpcHandlers(geminiSessionRef) {
    // Store the geminiSessionRef globally for reconnection access
    global.geminiSessionRef = geminiSessionRef;

    ipcMain.handle('license:verify', async (_event, licenseKey) => {
        try {
            const key = licenseKey || getCredentials().licenseKey || '';
            return await verifyLicenseKey(key);
        } catch (err) {
            return { valid: false, error: err.message || 'Verification failed' };
        }
    });

    ipcMain.handle('initialize-cloud', async (event, token, profile, userContext) => {
        try {
            currentProviderMode = 'cloud';
            initializeNewSession(profile);
            setOnTurnComplete((transcription, response) => {
                saveConversationTurn(transcription, response);
            });
            sendToRenderer('session-initializing', true);
            await connectCloud(token, profile, userContext);
            sendToRenderer('session-initializing', false);
            return true;
        } catch (err) {
            console.error('[Cloud] Init error:', err);
            currentProviderMode = 'byok';
            sendToRenderer('session-initializing', false);
            return false;
        }
    });

    ipcMain.handle('initialize-gemini', async (event, apiKey, customPrompt, profile = 'interview', language = 'en-US') => {
        currentProviderMode = 'byok';
        const session = await initializeGeminiSession(apiKey, customPrompt, profile, language);
        if (session) {
            geminiSessionRef.current = session;
            return true;
        }
        return false;
    });

    ipcMain.handle('initialize-local', async (event, localLlmModel, whisperModel, profile, customPrompt) => {
        currentProviderMode = 'local';
        const success = await getLocalAi().initializeLocalSession(localLlmModel, whisperModel, profile, customPrompt);
        if (!success) {
            currentProviderMode = 'byok';
        }
        return success;
    });

    ipcMain.handle('cancel-local-initialization', async () => {
        const cancelled = await getLocalAi().cancelLocalInitialization();
        if (cancelled) {
            currentProviderMode = 'byok';
        }
        return cancelled;
    });

    ipcMain.handle('send-audio-content', async (event, { data, mimeType }) => {
        if (currentProviderMode === 'cloud') {
            try {
                const pcmBuffer = Buffer.from(data, 'base64');
                sendCloudAudio(pcmBuffer);
                return { success: true };
            } catch (error) {
                console.error('Error sending cloud audio:', error);
                return { success: false, error: error.message };
            }
        }
        if (currentProviderMode === 'local') {
            try {
                const pcmBuffer = Buffer.from(data, 'base64');
                getLocalAi().processLocalAudio(pcmBuffer);
                return { success: true };
            } catch (error) {
                console.error('Error sending local audio:', error);
                return { success: false, error: error.message };
            }
        }
        if (!geminiSessionRef.current) {
            if (hasGroqKey() || getApiKey()) {
                try {
                    processGroqSttAudio(Buffer.from(data, 'base64'));
                    return { success: true };
                } catch (err) {
                    return { success: false, error: err.message };
                }
            }
            return { success: false, error: 'No active Gemini session' };
        }
        try {
            await geminiSessionRef.current.sendRealtimeInput({
                audio: { data: data, mimeType: mimeType },
            });
            return { success: true };
        } catch (error) {
            console.error('Error sending system audio:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('send-image-content', async (event, payload) => {
        try {
            if (!payload) {
                return { success: false, error: 'Empty payload received' };
            }

            const rawImages = payload.images || payload.data;
            const images = normalizeImagePayload(rawImages);

            if (!images || images.length === 0) {
                console.error('Invalid or missing image data received');
                return { success: false, error: 'Invalid or missing image data' };
            }

            let prompt = payload.prompt || 'Analyze this question and provide the direct, accurate answer.';
            if (payload.questionType) {
                prompt = buildQuestionPrompt(payload.questionType, {
                    passageText: payload.passageText,
                    customInstructions: prompt,
                    programmingLanguage: payload.programmingLanguage,
                    subQuestionCount: payload.subQuestionCount,
                });
            }

            const primaryImage = images[0];

            const imageArg = images.length === 1 ? primaryImage : images;

            const resolveImageResult = async () => {
                if (currentProviderMode === 'cloud') {
                    const sent = sendCloudImage(primaryImage);
                    if (!sent) {
                        return { success: false, error: 'Cloud connection not active' };
                    }
                    return { success: true, model: 'cloud' };
                }

                if (currentProviderMode === 'local') {
                    return await getLocalAi().sendLocalImage(imageArg, prompt);
                }

                // Paid HONEST License Key bundled AI proxy (enforces monthly usage cap)
                const activeLicenseKey = (getCredentials().licenseKey || '').trim();
                if (activeLicenseKey) {
                    sendToRenderer('update-status', 'Reading screen (OCR)...');
                    const ocrResult = await ocr.extractTextFromImages(images);
                    if (!ocrResult.success || !ocrResult.text) {
                        return { success: false, error: ocrResult.error || 'Could not extract text from screen' };
                    }
                    sendToRenderer('update-status', 'Thinking...');
                    const combinedPrompt = `${prompt}\n\nScreen text (OCR):\n${ocrResult.text}`;
                    const proxied = await sendProxiedAiRequest({
                        licenseKey: activeLicenseKey,
                        messages: [
                            { role: 'system', content: getEffectiveSystemPrompt() },
                            { role: 'user', content: combinedPrompt },
                        ],
                    });
                    if (!proxied.success) {
                        return { success: false, error: proxied.error || 'Licensed AI request failed' };
                    }
                    const answer = stripThinkingTags(proxied.text, true);
                    saveConversationTurn(combinedPrompt, answer);
                    sendToRenderer('update-status', proxied.remaining !== null ? `Ready (${proxied.remaining} left)` : 'Ready');
                    return { success: true, text: answer, model: proxied.model, remaining: proxied.remaining };
                }

                // If user prefers DeepSeek or is in Exam Assistant mode, use direct vision if supported, else local Vision OCR -> DeepSeek
                if (shouldPreferDeepSeek() && directProvider('deepseek')) {
                    const ds = directProvider('deepseek');
                    if (ds.supportsVision) {
                        const directRes = await sendToDirectProvider(prompt, images, 'deepseek');
                        if (directRes && directRes.success) {
                            return directRes;
                        }
                    }
                    const ocrDeepSeek = await sendImagesViaOcr(images, prompt, 'deepseek');
                    if (ocrDeepSeek && ocrDeepSeek.success) {
                        return ocrDeepSeek;
                    }
                }

                // 1. Direct native multimodal vision (highest accuracy for diagrams, MCQs, code layout)
                if (getApiKey()) {
                    let result = await sendImageToGeminiHttp(imageArg, prompt);
                    if (!result || !result.success) {
                        if (hasGroqKey()) {
                            console.warn('Gemini vision failed, attempting Groq fallback...', result?.error);
                            result = await sendImageToGroq(imageArg, prompt);
                        } else if (hasOpenRouterKey()) {
                            console.warn('Gemini vision failed, attempting OpenRouter fallback...', result?.error);
                            result = await sendImageToOpenRouter(imageArg, prompt);
                        }
                    }
                    return result;
                }

                // 2. Groq vision if configured
                if (hasGroqKey()) {
                    let result = await sendImageToGroq(imageArg, prompt);
                    if (!result || !result.success) {
                        if (hasOpenRouterKey()) {
                            result = await sendImageToOpenRouter(imageArg, prompt);
                        }
                    }
                    return result;
                }

                // 3. OpenRouter vision if configured
                if (hasOpenRouterKey()) {
                    return await sendImageToOpenRouter(imageArg, prompt);
                }

                const direct = directProvider();
                if (direct && direct.supportsVision) return await sendToDirectProvider(prompt, images);
                if (directProvider('deepseek')) {
                    return await sendImagesViaOcr(images, prompt, 'deepseek');
                }
                // 4. Default attempt via Gemini HTTP
                return await sendImageToGeminiHttp(imageArg, prompt);
            };

            const result = await resolveImageResult();
            if (payload.forceLedPulse) {
                const config = getConfig();
                const alreadyAutoPulsed = Boolean(config.ledEnabled && config.ledAutoPulseMcq !== false);
                if (result && result.success && result.text) {
                    if (!alreadyAutoPulsed || !capsLed.parseMcqAnswerToPattern(result.text)) {
                        capsLed.pulseMcqAnswer(result.text, { fallbackError: true }).catch(() => {});
                    }
                } else {
                    capsLed.pulseError().catch(() => {});
                }
            }
            return result;
        } catch (error) {
            console.error('Error sending image:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('send-versatile-question', async (event, questionPackage) => {
        try {
            const { images, questionText, questionType, passageText, programmingLanguage, subQuestionCount } = questionPackage || {};
            const normalizedImages = normalizeImagePayload(images);
            const prompt = buildQuestionPrompt(questionType || QUESTION_TYPES.AUTO, {
                passageText,
                customInstructions: questionText,
                programmingLanguage,
                subQuestionCount,
            });

            if (normalizedImages.length > 0) {
                const imageArg = normalizedImages.length === 1 ? normalizedImages[0] : normalizedImages;
                if (shouldPreferDeepSeek() && directProvider('deepseek')) {
                    const ds = directProvider('deepseek');
                    if (ds.supportsVision) {
                        const directRes = await sendToDirectProvider(prompt, normalizedImages, 'deepseek');
                        if (directRes && directRes.success) {
                            return directRes;
                        }
                    }
                    const ocrDeepSeek = await sendImagesViaOcr(normalizedImages, prompt, 'deepseek');
                    if (ocrDeepSeek && ocrDeepSeek.success) {
                        return ocrDeepSeek;
                    }
                }
                if (getApiKey()) {
                    let result = await sendImageToGeminiHttp(imageArg, prompt);
                    if (!result || !result.success) {
                        if (hasGroqKey()) {
                            result = await sendImageToGroq(imageArg, prompt);
                        } else if (hasOpenRouterKey()) {
                            result = await sendImageToOpenRouter(imageArg, prompt);
                        }
                    }
                    return result;
                }
                if (hasGroqKey()) {
                    let result = await sendImageToGroq(imageArg, prompt);
                    if ((!result || !result.success) && hasOpenRouterKey()) {
                        result = await sendImageToOpenRouter(imageArg, prompt);
                    }
                    return result;
                }
                if (hasOpenRouterKey()) {
                    return await sendImageToOpenRouter(imageArg, prompt);
                }
                const direct = directProvider();
                if (direct && direct.supportsVision) return await sendToDirectProvider(prompt, normalizedImages);
                return await sendImageToGeminiHttp(imageArg, prompt);
            } else {
                return await sendToConfiguredTextProvider(prompt);
            }
        } catch (error) {
            console.error('Error in send-versatile-question:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('send-text-message', async (event, text) => {
        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            return { success: false, error: 'Invalid text message' };
        }

        if (currentProviderMode === 'cloud') {
            try {
                console.log('Sending text to cloud:', text);
                sendCloudText(text.trim());
                return { success: true };
            } catch (error) {
                console.error('Error sending cloud text:', error);
                return { success: false, error: error.message };
            }
        }

        if (currentProviderMode === 'local') {
            try {
                console.log('Sending text to local Llama:', text);
                return await getLocalAi().sendLocalText(text.trim());
            } catch (error) {
                console.error('Error sending local text:', error);
                return { success: false, error: error.message };
            }
        }

        // Without live audio, answer through the configured HTTP text provider
        if (getPreferences().liveAudioEnabled !== true && (hasOpenRouterKey() || hasGroqKey() || directProvider() || getApiKey())) {
            const result = await sendToConfiguredTextProvider(text.trim());
            return result && result.success ? { success: true } : { success: false, error: (result && result.error) || 'Text provider failed' };
        }

        if (!geminiSessionRef.current) {
            if (getApiKey()) {
                const result = await sendImageToGeminiHttp([], text.trim());
                return result && result.success ? { success: true } : { success: false, error: (result && result.error) || 'Failed to send text' };
            }
            return { success: false, error: 'No active Gemini session or API key configured' };
        }

        try {
            console.log('Sending text message:', text);

            if (hasGroqKey()) {
                groqRequestStartedForTurn = true;
                sendToGroq(text.trim());
            }

            await geminiSessionRef.current.sendRealtimeInput({ text: text.trim() });
            return { success: true };
        } catch (error) {
            console.error('Error sending text:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('start-macos-audio', async event => {
        if (process.platform !== 'darwin') {
            return {
                success: false,
                error: 'macOS audio capture only available on macOS',
            };
        }

        try {
            const success = await startMacOSAudioCapture(geminiSessionRef);
            return { success };
        } catch (error) {
            console.error('Error starting macOS audio capture:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('stop-macos-audio', async event => {
        try {
            stopMacOSAudioCapture();
            return { success: true };
        } catch (error) {
            console.error('Error stopping macOS audio capture:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('close-session', async event => {
        try {
            stopMacOSAudioCapture();
            resetGroqSttStream();

            if (currentProviderMode === 'cloud') {
                closeCloud();
                currentProviderMode = 'byok';
                closeTransportLog();
                return { success: true };
            }

            if (currentProviderMode === 'local') {
                getLocalAi().closeLocalSession();
                currentProviderMode = 'byok';
                closeTransportLog();
                return { success: true };
            }

            // Set flag to prevent reconnection attempts
            isUserClosing = true;
            sessionParams = null;

            // Cleanup session
            if (geminiSessionRef.current) {
                await geminiSessionRef.current.close();
                geminiSessionRef.current = null;
            } else {
                closeTransportLog();
            }

            return { success: true };
        } catch (error) {
            console.error('Error closing session:', error);
            return { success: false, error: error.message };
        }
    });

    // Conversation history IPC handlers
    ipcMain.handle('get-current-session', async event => {
        try {
            return { success: true, data: getCurrentSessionData() };
        } catch (error) {
            console.error('Error getting current session:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('start-new-session', async event => {
        try {
            initializeNewSession();
            return { success: true, sessionId: currentSessionId };
        } catch (error) {
            console.error('Error starting new session:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('update-google-search-setting', async (event, enabled) => {
        try {
            console.log('Google Search setting updated to:', enabled);
            // The setting is already saved in localStorage by the renderer
            // This is just for logging/confirmation
            return { success: true };
        } catch (error) {
            console.error('Error updating Google Search setting:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = {
    sendToDirectProvider,
    sendToOpenRouter,
    sendImageToOpenRouter,
    initializeGeminiSession,
    getEnabledTools,
    sendToRenderer,
    initializeNewSession,
    saveConversationTurn,
    getCurrentSessionData,
    killExistingSystemAudioDump,
    startMacOSAudioCapture,
    convertStereoToMono,
    stopMacOSAudioCapture,
    sendAudioToGemini,
    sendImageToGeminiHttp,
    setupGeminiIpcHandlers,
    formatSpeakerResults,
    switchActiveSessionKey,
    normalizeGeminiModel,
    getLatestResponse,
    isCreditsOrBillingDepleted,
};
