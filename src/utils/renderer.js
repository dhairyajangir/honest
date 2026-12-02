// renderer.js
const { ipcRenderer } = window.electronAPI || (window.require ? window.require('electron') : {});

let mediaStream = null;
let screenshotInterval = null;
let audioContext = null;
let audioProcessor = null;
let audioBuffer = [];
const SAMPLE_RATE = 24000;
const AUDIO_CHUNK_DURATION = 0.1; // seconds
const BUFFER_SIZE = 4096; // Increased buffer size for smoother audio

let hiddenVideo = null;
let offscreenCanvas = null;
let offscreenContext = null;
let currentImageQuality = 'medium'; // Store current image quality for manual screenshots

const runtimePlatform = window.electronAPI?.platform || (typeof process !== 'undefined' ? process.platform : '');
const isLinux = runtimePlatform === 'linux';
const isMacOS = runtimePlatform === 'darwin';

// ============ STORAGE API ============
// Wrapper for IPC-based storage access
const storage = {
    // Config
    async getConfig() {
        const result = await ipcRenderer.invoke('storage:get-config');
        return result.success ? result.data : {};
    },
    async setConfig(config) {
        return ipcRenderer.invoke('storage:set-config', config);
    },
    async updateConfig(key, value) {
        return ipcRenderer.invoke('storage:update-config', key, value);
    },

    // Credentials
    async getCredentials() {
        const result = await ipcRenderer.invoke('storage:get-credentials');
        return result.success ? result.data : {};
    },
    async setCredentials(credentials) {
        return ipcRenderer.invoke('storage:set-credentials', credentials);
    },
    async getApiKey() {
        const result = await ipcRenderer.invoke('storage:get-api-key');
        return result.success ? result.data : '';
    },
    async setApiKey(apiKey) {
        return ipcRenderer.invoke('storage:set-api-key', apiKey);
    },
    async getGroqApiKey() {
        const result = await ipcRenderer.invoke('storage:get-groq-api-key');
        return result.success ? result.data : '';
    },
    async setGroqApiKey(groqApiKey) {
        return ipcRenderer.invoke('storage:set-groq-api-key', groqApiKey);
    },
    async getOpenRouterApiKey() {
        const result = await ipcRenderer.invoke('storage:get-openrouter-api-key');
        return result.success ? result.data : '';
    },
    async setOpenRouterApiKey(openrouterApiKey) {
        return ipcRenderer.invoke('storage:set-openrouter-api-key', openrouterApiKey);
    },

    // Gemini multi-key
    async getGeminiApiKeys() {
        const result = await ipcRenderer.invoke('storage:get-gemini-api-keys');
        return result.success ? result.data : [];
    },
    async setGeminiApiKeys(keys) {
        return ipcRenderer.invoke('storage:set-gemini-api-keys', keys);
    },
    async rotateGeminiApiKey() {
        const result = await ipcRenderer.invoke('storage:rotate-gemini-api-key');
        if (!result || !result.success || !result.data) return null;
        return typeof result.data === 'string' ? result.data : result.data.nextKey || null;
    },

    // Preferences
    async getPreferences() {
        const result = await ipcRenderer.invoke('storage:get-preferences');
        return result.success ? result.data : {};
    },
    async setPreferences(preferences) {
        return ipcRenderer.invoke('storage:set-preferences', preferences);
    },
    async updatePreference(key, value) {
        return ipcRenderer.invoke('storage:update-preference', key, value);
    },

    // Keybinds
    async getKeybinds() {
        const result = await ipcRenderer.invoke('storage:get-keybinds');
        return result.success ? result.data : null;
    },
    async setKeybinds(keybinds) {
        return ipcRenderer.invoke('storage:set-keybinds', keybinds);
    },

    // Sessions (History)
    async getAllSessions() {
        const result = await ipcRenderer.invoke('storage:get-all-sessions');
        return result.success ? result.data : [];
    },
    async getSession(sessionId) {
        const result = await ipcRenderer.invoke('storage:get-session', sessionId);
        return result.success ? result.data : null;
    },
    async saveSession(sessionId, data) {
        return ipcRenderer.invoke('storage:save-session', sessionId, data);
    },
    async deleteSession(sessionId) {
        return ipcRenderer.invoke('storage:delete-session', sessionId);
    },
    async deleteAllSessions() {
        return ipcRenderer.invoke('storage:delete-all-sessions');
    },

    // Clear all
    async clearAll() {
        return ipcRenderer.invoke('storage:clear-all');
    },

    // Limits
    async getTodayLimits() {
        const result = await ipcRenderer.invoke('storage:get-today-limits');
        return result.success ? result.data : { flash: { count: 0 }, flashLite: { count: 0 } };
    },
};

// Cache for preferences to avoid async calls in hot paths
let preferencesCache = null;

async function loadPreferencesCache() {
    preferencesCache = await storage.getPreferences();
    return preferencesCache;
}

// Initialize preferences cache
loadPreferencesCache();

function convertFloat32ToInt16(float32Array, length = float32Array.length) {
    const int16Array = new Int16Array(length);
    for (let i = 0; i < length; i++) {
        // Clamp to [-1, 1] then scale, to prevent clipping
        const v = float32Array[i];
        const s = v > 1 ? 1 : v < -1 ? -1 : v;
        int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16Array;
}

// Building the binary string one character at a time was the single hottest line in
// the audio path (~4800 string concatenations, ten times a second, per stream).
// String.fromCharCode.apply over 8KB slices does the same job far more cheaply.
const B64_CHUNK = 0x8000;
function arrayBufferToBase64(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length <= B64_CHUNK) {
        return btoa(String.fromCharCode.apply(null, bytes));
    }
    const parts = [];
    for (let i = 0; i < bytes.length; i += B64_CHUNK) {
        parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + B64_CHUNK)));
    }
    return btoa(parts.join(''));
}

async function initializeGemini(profile = 'interview', language = 'en-US') {
    const apiKey = await storage.getApiKey();
    if (apiKey) {
        const prefs = await storage.getPreferences();
        const success = await ipcRenderer.invoke('initialize-gemini', apiKey, prefs.customPrompt || '', profile, language);
        if (success) {
            cheatingDaddy.setStatus('Live');
        } else {
            cheatingDaddy.setStatus('error');
        }
    }
}

async function initializeLocal(profile = 'interview') {
    const prefs = await storage.getPreferences();
    const localLlmModel = prefs.localLlmModel || 'unsloth/Qwen3.5-4B-GGUF:Q4_K_M';
    const whisperModel = prefs.whisperModel || 'tiny.en';
    const customPrompt = prefs.customPrompt || '';

    const success = await ipcRenderer.invoke('initialize-local', localLlmModel, whisperModel, profile, customPrompt);
    if (success) {
        cheatingDaddy.setStatus('Local AI Live');
        return true;
    } else {
        cheatingDaddy.setStatus('error');
        return false;
    }
}

async function cancelLocalInitialization() {
    return ipcRenderer.invoke('cancel-local-initialization');
}

async function initializeCloud(profile = 'interview') {
    const creds = await storage.getCredentials();
    const token = creds.cloudToken;
    if (!token || !token.trim()) {
        cheatingDaddy.setStatus('error');
        return false;
    }

    const prefs = await storage.getPreferences();
    const success = await ipcRenderer.invoke('initialize-cloud', token, profile, prefs.customPrompt || '');
    if (success) {
        cheatingDaddy.setStatus('Live');
        return true;
    } else {
        cheatingDaddy.setStatus('error');
        return false;
    }
}

// Listen for status updates
ipcRenderer.on('update-status', (event, status) => {
    console.log('Status update:', status);
    cheatingDaddy.setStatus(status);
});

// Listen for session initializing state
ipcRenderer.on('session-initializing', (event, isInitializing) => {
    if (isInitializing) {
        cheatingDaddy.setStatus('Initializing session...');
    }
});

// Show extracted screen text before the streamed answer
ipcRenderer.on('extracted-text', (event, text) => {
    if (text) cheatingDaddy.addNewResponse('**Screen text:**\n' + text);
});

async function startCapture(screenshotIntervalSeconds = 5, imageQuality = 'medium') {
    // Store the image quality for manual screenshots
    currentImageQuality = imageQuality;

    // Refresh preferences cache
    await loadPreferencesCache();
    const liveAudioEnabled = preferencesCache.liveAudioEnabled === true;
    const groqKey = await storage.getGroqApiKey().catch(() => '');
    const geminiKey = await storage.getApiKey().catch(() => '');
    const shouldCaptureAudio =
        liveAudioEnabled ||
        ((Boolean(groqKey && groqKey.trim()) || Boolean(geminiKey && geminiKey.trim())) &&
            preferencesCache.selectedProfile === 'interview');

    try {
        if (shouldCaptureAudio && isMacOS) {
            // On macOS, use SystemAudioDump for audio and getDisplayMedia for screen
            console.log('Starting macOS capture with SystemAudioDump...');

            // Start macOS audio capture
            const audioResult = await ipcRenderer.invoke('start-macos-audio');
            if (!audioResult.success) {
                throw new Error('Failed to start macOS audio capture: ' + audioResult.error);
            }

            // Get screen capture for screenshots
            mediaStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    frameRate: 1,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                },
                audio: false, // Don't use browser audio on macOS
            });

            console.log('macOS screen capture started - audio handled by SystemAudioDump');
        } else if (shouldCaptureAudio && isLinux) {
            // Linux - use display media for screen capture and try to get system audio
            try {
                // First try to get system audio via getDisplayMedia (works on newer browsers)
                mediaStream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        frameRate: 1,
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                    },
                    audio: {
                        sampleRate: SAMPLE_RATE,
                        channelCount: 1,
                        echoCancellation: false, // Don't cancel system audio
                        noiseSuppression: false,
                        autoGainControl: false,
                    },
                });

                console.log('Linux system audio capture via getDisplayMedia succeeded');

                // Setup audio processing for Linux system audio
                setupLinuxSystemAudioProcessing();
            } catch (systemAudioError) {
                console.warn('System audio via getDisplayMedia failed, trying screen-only capture:', systemAudioError);

                // Fallback to screen-only capture
                mediaStream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        frameRate: 1,
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                    },
                    audio: false,
                });
            }

            console.log('Linux capture started - system audio:', mediaStream.getAudioTracks().length > 0);
        } else if (shouldCaptureAudio) {
            // Windows - use display media with loopback for system audio
            mediaStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    frameRate: 1,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                },
                audio: {
                    sampleRate: SAMPLE_RATE,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            });

            console.log('Windows capture started with loopback audio');

            // Setup audio processing for Windows loopback audio only
            setupWindowsLoopbackProcessing();
        } else {
            // Live audio disabled - on-demand native desktop capture is used via shortcut (no background WebRTC stream)
            console.log('Live audio disabled - native on-demand screen capture active');
        }

        if (mediaStream) {
            console.log('MediaStream obtained:', {
                hasVideo: mediaStream.getVideoTracks().length > 0,
                hasAudio: mediaStream.getAudioTracks().length > 0,
                videoTrack: mediaStream.getVideoTracks()[0]?.getSettings(),
            });
        }

        // Manual mode only - screenshots captured on demand via shortcut
        console.log('Manual mode enabled - screenshots will be captured on demand only');
    } catch (err) {
        console.error('Error starting capture:', err);
        cheatingDaddy.setStatus('error');
    }
}

// ============ AUDIO CAPTURE ============
// All three platforms ran byte-identical copies of this logic, each one doing
// `buffer.push(...inputData)` (a 4096-argument spread) and `buffer.splice()` on a plain
// JS array, ten-plus times a second. That churned the GC hard enough to be audible as
// dropped chunks on slower machines. One shared implementation backed by a preallocated
// Float32Array carry-over buffer replaces all of it.

const SAMPLES_PER_CHUNK = Math.round(SAMPLE_RATE * AUDIO_CHUNK_DURATION);

function createPcmStreamer(context, sourceNode, channel) {
    const processor = context.createScriptProcessor(BUFFER_SIZE, 1, 1);

    // Carry-over buffer: holds at most one chunk's worth of leftover samples.
    const carry = new Float32Array(SAMPLES_PER_CHUNK + BUFFER_SIZE);
    let carryLength = 0;
    let inFlight = 0;

    processor.onaudioprocess = e => {
        const input = e.inputBuffer.getChannelData(0);
        carry.set(input, carryLength);
        carryLength += input.length;

        let offset = 0;
        while (carryLength - offset >= SAMPLES_PER_CHUNK) {
            const chunk = carry.subarray(offset, offset + SAMPLES_PER_CHUNK);
            offset += SAMPLES_PER_CHUNK;

            // Back-pressure: if the main process is already behind, drop this chunk
            // rather than queueing an unbounded backlog of stale audio.
            if (inFlight > 8) continue;

            const pcm16 = convertFloat32ToInt16(chunk, SAMPLES_PER_CHUNK);
            const base64Data = arrayBufferToBase64(new Uint8Array(pcm16.buffer));

            inFlight++;
            // Deliberately not awaited - awaiting a full IPC round trip inside
            // onaudioprocess stalls the audio thread and causes stutter.
            ipcRenderer
                .invoke(channel, { data: base64Data, mimeType: 'audio/pcm;rate=24000' })
                .catch(err => console.error(`Error sending audio on ${channel}:`, err))
                .finally(() => {
                    inFlight--;
                });
        }

        // Move whatever is left to the front of the carry buffer.
        carryLength -= offset;
        if (carryLength > 0 && offset > 0) {
            carry.copyWithin(0, offset, offset + carryLength);
        }
    };

    // A ScriptProcessorNode only runs while it is connected to the graph, but routing
    // captured system audio straight at the speakers risks a feedback loop, so the
    // signal goes through a muted gain node instead.
    const mute = context.createGain();
    mute.gain.value = 0;
    sourceNode.connect(processor);
    processor.connect(mute);
    mute.connect(context.destination);

    processor._muteNode = mute;
    return processor;
}

function setupLinuxSystemAudioProcessing() {
    // System audio via getDisplayMedia on Linux
    audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });
    const source = audioContext.createMediaStreamSource(mediaStream);
    audioProcessor = createPcmStreamer(audioContext, source, 'send-audio-content');
}

function setupWindowsLoopbackProcessing() {
    // System audio via Windows loopback
    audioContext = new AudioContext({ sampleRate: SAMPLE_RATE });
    const source = audioContext.createMediaStreamSource(mediaStream);
    audioProcessor = createPcmStreamer(audioContext, source, 'send-audio-content');
}

// NOTE: the old automated `captureScreenshot()` was dead code - nothing ever called it,
// and it did a full-resolution draw plus a synchronous getImageData() readback (a GPU
// pipeline stall) on every shot. Manual capture below is the only path that runs.

const MANUAL_SCREENSHOT_PROMPT =
    'Answer EXACTLY and ONLY what is asked in the screenshot with 100% precision following the assessment rules. Deliver direct, accurate answers immediately with zero conversational fluff.';

let isProcessingScreenshot = false;
let stagedScreenshots = [];

async function getRawScreenshotBase64(quality = null) {
    const q = quality || currentImageQuality;
    let lastNativeError = null;
    // 1. Try native Electron desktopCapturer capture first (instant, guaranteed fresh)
    try {
        const nativeCap = await ipcRenderer.invoke('capture-native-screen', q);
        if (nativeCap && nativeCap.success && nativeCap.base64Data) {
            return nativeCap.base64Data;
        }
        if (nativeCap && !nativeCap.success) {
            lastNativeError = nativeCap.error;
        }
    } catch (nativeErr) {
        lastNativeError = nativeErr.message;
        console.warn('Native screen capture failed, falling back to video stream capture:', nativeErr);
    }

    // 2. Video stream fallback (initialize on-demand if not already active)
    if (!mediaStream && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        try {
            mediaStream = await navigator.mediaDevices.getDisplayMedia({
                video: { frameRate: 1, width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: false,
            });
        } catch (streamErr) {
            if (!lastNativeError) lastNativeError = streamErr.message;
        }
    }

    if (!mediaStream) {
        const detail = lastNativeError ? `: ${lastNativeError}` : '. Please check screen recording permissions in System Settings.';
        throw new Error(`Screen capture unavailable${detail}`);
    }

    // Lazy init of video element
    if (!hiddenVideo) {
        hiddenVideo = document.createElement('video');
        hiddenVideo.srcObject = mediaStream;
        hiddenVideo.muted = true;
        hiddenVideo.playsInline = true;
        await hiddenVideo.play();

        await new Promise(resolve => {
            if (hiddenVideo.readyState >= 2) return resolve();
            hiddenVideo.onloadedmetadata = () => resolve();
        });

        offscreenCanvas = document.createElement('canvas');
        offscreenContext = offscreenCanvas.getContext('2d', { alpha: false, desynchronized: true });
    }

    if (hiddenVideo.readyState < 2) {
        throw new Error('Video not ready yet');
    }

    const MAX_WIDTH = 1280;
    const srcW = hiddenVideo.videoWidth;
    const srcH = hiddenVideo.videoHeight;
    let destW = srcW;
    let destH = srcH;
    if (srcW > MAX_WIDTH) {
        destW = MAX_WIDTH;
        destH = Math.round(srcH * (MAX_WIDTH / srcW));
    }
    if (offscreenCanvas.width !== destW || offscreenCanvas.height !== destH) {
        offscreenCanvas.width = destW;
        offscreenCanvas.height = destH;
    }
    offscreenContext.drawImage(hiddenVideo, 0, 0, destW, destH);

    let qualityValue = 0.6;
    if (q === 'high') qualityValue = 0.85;
    if (q === 'low') qualityValue = 0.4;

    return new Promise((resolve, reject) => {
        offscreenCanvas.toBlob(
            blob => {
                if (!blob) return reject(new Error('Canvas blob generation failed'));
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64data = reader.result?.split(',')[1];
                    if (base64data && base64data.length > 100) resolve(base64data);
                    else reject(new Error('Invalid base64 screenshot data generated'));
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            },
            'image/jpeg',
            qualityValue
        );
    });
}

// Stage screenshot without giving an answer (triggered by Shift+Ctrl+Enter)
async function stageScreenshot() {
    try {
        console.log('Staging screenshot without answering...');
        cheatingDaddy.setStatus('Capturing screenshot...');
        const base64 = await getRawScreenshotBase64();
        if (!base64) throw new Error('Failed to capture screen');

        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const item = {
            id: `screen_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            base64: base64,
            previewUrl: `data:image/jpeg;base64,${base64}`,
            timestamp: timeStr,
        };

        stagedScreenshots.push(item);
        const count = stagedScreenshots.length;
        console.log(`[Queue] Staged screenshot #${count}. Total in context window: ${count}`);

        const msg = `📸 Context Window: Screenshot #${count} added (${count} total). Press Ctrl+Enter to solve all.`;
        cheatingDaddy.setStatus(msg);

        // Update assistant view UI
        const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
        if (assistantView && typeof assistantView.updateStagedScreenshots === 'function') {
            assistantView.updateStagedScreenshots(stagedScreenshots);
        } else if (assistantView && typeof assistantView.updateStagedCount === 'function') {
            assistantView.updateStagedCount(count);
        }

        return { success: true, count, item };
    } catch (err) {
        console.error('Error in stageScreenshot:', err);
        cheatingDaddy.setStatus('Error capturing screenshot: ' + err.message);
        return { success: false, error: err.message };
    }
}

function getStagedScreenshots() {
    return [...stagedScreenshots];
}

function removeStagedScreenshot(index) {
    if (index >= 0 && index < stagedScreenshots.length) {
        stagedScreenshots.splice(index, 1);
        const count = stagedScreenshots.length;
        const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
        if (assistantView && typeof assistantView.updateStagedScreenshots === 'function') {
            assistantView.updateStagedScreenshots(stagedScreenshots);
        } else if (assistantView && typeof assistantView.updateStagedCount === 'function') {
            assistantView.updateStagedCount(count);
        }
        if (count > 0) {
            cheatingDaddy.setStatus(`📸 Context Window: ${count} screenshot(s) ready`);
        } else {
            cheatingDaddy.setStatus('Screenshot queue cleared');
        }
    }
}

function clearStagedScreenshots() {
    stagedScreenshots = [];
    const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
    if (assistantView && typeof assistantView.updateStagedScreenshots === 'function') {
        assistantView.updateStagedScreenshots([]);
    } else if (assistantView && typeof assistantView.updateStagedCount === 'function') {
        assistantView.updateStagedCount(0);
    }
}

async function captureManualScreenshot(imageQuality = null, customPrompt = null, questionType = null, options = {}) {
    if (isProcessingScreenshot) {
        console.warn('Screenshot capture/analysis already in progress, skipping duplicate trigger');
        return;
    }
    isProcessingScreenshot = true;
    const activePrompt = customPrompt || MANUAL_SCREENSHOT_PROMPT;
    const forceLedPulse = Boolean(options && options.forceLedPulse);

    try {
        let imagesToAnalyze = [];
        let promptToUse = activePrompt;

        if (stagedScreenshots.length > 0) {
            // User queued screenshots via Shift+Ctrl+Enter: solve all submitted screenshots together!
            const items = [...stagedScreenshots];
            imagesToAnalyze = items.map(it => (typeof it === 'string' ? it : it.base64));
            const count = imagesToAnalyze.length;
            stagedScreenshots = []; // Consume queue

            const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
            if (assistantView && typeof assistantView.updateStagedScreenshots === 'function') {
                assistantView.updateStagedScreenshots([]);
            } else if (assistantView && typeof assistantView.updateStagedCount === 'function') {
                assistantView.updateStagedCount(0);
            }

            console.log(`Analyzing ${count} queued screenshot(s) as a single unified context window...`);
            cheatingDaddy.setStatus(`Analyzing ${count} screenshot context window as a single question...`);
            promptToUse = `You are provided with ${count} sequential screenshots submitted in the same session belonging to a single question/problem (multi-page question, code context, options, test cases, or scrolled views). Treat all ${count} images together as a single unified context window. If this involves coding or existing code on screen, analyze the code thoroughly across all screenshots, find and diagnose any bugs or errors present, and provide the fully corrected, most optimized runnable solution with Time & Space complexity according to the assessment rules. If this is a subjective, theory, essay, or non-coding question, provide a direct, comprehensive answer without Time or Space complexity (complexity analysis is strictly forbidden on non-coding questions).`;
        } else {
            // Normal mode: capture current single screen and solve immediately
            console.log('Manual screenshot triggered');
            cheatingDaddy.setStatus('thinking');
            const base64 = await getRawScreenshotBase64(imageQuality);
            if (!base64) throw new Error('Failed to capture screen');
            imagesToAnalyze = [base64];
        }

        const result = await ipcRenderer.invoke('send-image-content', {
            images: imagesToAnalyze,
            prompt: promptToUse,
            questionType: questionType,
            forceLedPulse: forceLedPulse,
        });

        if (result && result.success) {
            console.log(`Image response completed from ${result.model}`);
            cheatingDaddy.setStatus('Ready');
        } else {
            const errText = (result && result.error) || 'Failed to get image response';
            console.error('Failed to get image response:', errText);
            cheatingDaddy.setStatus('Error');
            cheatingDaddy.addNewResponse(`> ⚠️ **Error**: ${errText}`);
        }
    } catch (err) {
        console.error('Error in captureManualScreenshot:', err);
        cheatingDaddy.setStatus('Error');
        cheatingDaddy.addNewResponse(`> ⚠️ **Error**: ${err.message || 'Screenshot failed'}`);
    } finally {
        isProcessingScreenshot = false;
    }
}

async function captureMultiScreenshots(options = {}) {
    if (isProcessingScreenshot) {
        console.warn('Screenshot capture/analysis already in progress, skipping duplicate multi-screenshot');
        return { success: false, error: 'Capture already in progress' };
    }
    isProcessingScreenshot = true;
    try {
        const { count = 2, delayMs = 1500, prompt = null, questionType = null } = options;
        console.log(`Starting multi-screenshot capture: ${count} captures...`);
        cheatingDaddy.setStatus(`Capturing screen 1 of ${count}...`);
        const capturedImages = [];

        for (let i = 0; i < count; i++) {
            try {
                const cap = await ipcRenderer.invoke('capture-native-screen', currentImageQuality);
                if (cap && cap.success && cap.base64Data) {
                    capturedImages.push(cap.base64Data);
                    console.log(`Captured multi-screen image ${i + 1}/${count} (${cap.width}x${cap.height})`);
                }
            } catch (err) {
                console.warn(`Multi-screenshot capture ${i + 1} failed:`, err);
            }

            if (i < count - 1) {
                cheatingDaddy.setStatus(`Screen ${i + 1}/${count} captured. Scroll / switch window for next...`);
                await new Promise(r => setTimeout(r, delayMs));
            }
        }

        if (capturedImages.length === 0) {
            console.error('No screenshots captured');
            cheatingDaddy.setStatus('Error');
            cheatingDaddy.addNewResponse('> ⚠️ **Error**: No screenshots captured');
            return { success: false, error: 'No screenshots captured' };
        }

        cheatingDaddy.setStatus(`Analyzing ${capturedImages.length} screens...`);
        const result = await ipcRenderer.invoke('send-image-content', {
            images: capturedImages,
            prompt: prompt || MANUAL_SCREENSHOT_PROMPT,
            questionType: questionType,
        });
        if (!result || !result.success) {
            const errText = (result && result.error) || 'Failed to analyze multi-screenshot';
            console.error('Failed to get multi-image response:', errText);
            cheatingDaddy.setStatus('Error');
            cheatingDaddy.addNewResponse(`> ⚠️ **Error**: ${errText}`);
        } else {
            cheatingDaddy.setStatus('Ready');
        }
        return result;
    } finally {
        isProcessingScreenshot = false;
    }
}

async function sendVersatileQuestion(questionPackage) {
    cheatingDaddy.setStatus('thinking');
    return ipcRenderer.invoke('send-versatile-question', questionPackage);
}

// Expose functions to global scope for external access
window.captureManualScreenshot = captureManualScreenshot;
window.stageScreenshot = stageScreenshot;
window.clearStagedScreenshots = clearStagedScreenshots;
window.getStagedScreenshots = getStagedScreenshots;
window.removeStagedScreenshot = removeStagedScreenshot;
window.captureMultiScreenshots = captureMultiScreenshots;
window.sendVersatileQuestion = sendVersatileQuestion;

function stopCapture() {
    if (screenshotInterval) {
        clearInterval(screenshotInterval);
        screenshotInterval = null;
    }

    if (audioProcessor) {
        audioProcessor.onaudioprocess = null;
        audioProcessor.disconnect();
        if (audioProcessor._muteNode) audioProcessor._muteNode.disconnect();
        audioProcessor = null;
    }

    if (audioContext) {
        audioContext.close().catch(() => {});
        audioContext = null;
    }

    if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
        mediaStream = null;
    }

    // Stop macOS audio capture if running
    if (isMacOS) {
        ipcRenderer.invoke('stop-macos-audio').catch(err => {
            console.error('Error stopping macOS audio:', err);
        });
    }

    // Clean up hidden elements
    if (hiddenVideo) {
        hiddenVideo.pause();
        hiddenVideo.srcObject = null;
        hiddenVideo = null;
    }
    offscreenCanvas = null;
    offscreenContext = null;
    stagedScreenshots = [];
    isProcessingScreenshot = false;
}

// Send text message to Gemini
async function sendTextMessage(text) {
    if (!text || text.trim().length === 0) {
        console.warn('Cannot send empty text message');
        return { success: false, error: 'Empty message' };
    }

    try {
        const result = await ipcRenderer.invoke('send-text-message', text);
        if (result.success) {
            console.log('Text message sent successfully');
        } else {
            console.error('Failed to send text message:', result.error);
        }
        return result;
    } catch (error) {
        console.error('Error sending text message:', error);
        return { success: false, error: error.message };
    }
}

// Listen for conversation data from main process and save to storage
ipcRenderer.on('save-conversation-turn', async (event, data) => {
    try {
        await storage.saveSession(data.sessionId, { conversationHistory: data.fullHistory });
        console.log('Conversation session saved:', data.sessionId);
    } catch (error) {
        console.error('Error saving conversation session:', error);
    }
});

// Listen for session context (profile info) when session starts
ipcRenderer.on('save-session-context', async (event, data) => {
    try {
        await storage.saveSession(data.sessionId, {
            profile: data.profile,
            customPrompt: data.customPrompt,
        });
        console.log('Session context saved:', data.sessionId, 'profile:', data.profile);
    } catch (error) {
        console.error('Error saving session context:', error);
    }
});

// Listen for screen analysis responses (from ctrl+enter)
ipcRenderer.on('save-screen-analysis', async (event, data) => {
    try {
        await storage.saveSession(data.sessionId, {
            screenAnalysisHistory: data.fullHistory,
            profile: data.profile,
            customPrompt: data.customPrompt,
        });
        console.log('Screen analysis saved:', data.sessionId);
    } catch (error) {
        console.error('Error saving screen analysis:', error);
    }
});

// Listen for emergency erase command from main process
ipcRenderer.on('clear-sensitive-data', async () => {
    console.log('Clearing all data...');
    await storage.clearAll();
});

// Listen for auto-write trigger from global shortcut
ipcRenderer.on('trigger-autowrite', async (event, data) => {
    const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
    if (assistantView) {
        if (data?.handledByMain) {
            assistantView.isAutoWriting = true;
            assistantView.autoWriteProgress = 0;
            assistantView.autoWriteStatus = 'Writing...';
            assistantView.requestUpdate();
        } else if (typeof assistantView.handleAutoWriteToggle === 'function') {
            assistantView.handleAutoWriteToggle(data?.text, data?.type);
        }
    }
});

// Handle shortcuts based on current view
function handleShortcut(shortcutKey) {
    const currentView = cheatingDaddy.getCurrentView();

    if (shortcutKey === 'ctrl+enter' || shortcutKey === 'cmd+enter') {
        const appEl = cheatingDaddy.element();
        if (currentView !== 'assistant') {
            if (appEl && typeof appEl.handleStart === 'function') {
                appEl.handleStart();
            } else {
                const mainView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('main-view');
                if (mainView && typeof mainView._handleStart === 'function') {
                    mainView._handleStart();
                }
            }
        } else {
            const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
            if (assistantView && typeof assistantView.handleScreenAnswer === 'function') {
                assistantView.handleScreenAnswer();
            } else {
                captureManualScreenshot();
            }
        }
    } else if (shortcutKey === 'ctrl+shift+enter' || shortcutKey === 'cmd+shift+enter') {
        if (currentView !== 'main') {
            const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
            if (assistantView && typeof assistantView.handleStageScreenshot === 'function') {
                assistantView.handleStageScreenshot();
            } else if (typeof stageScreenshot === 'function') {
                stageScreenshot();
            }
        }
    } else if (shortcutKey === 'cmd+shift+l' || shortcutKey === 'ctrl+shift+l') {
        captureManualScreenshot(null, null, 'mcq_single', { forceLedPulse: true });
    } else if (shortcutKey === 'toggle_teleprompter') {
        const assistantView = document.querySelector('cheating-daddy-app')?.shadowRoot?.querySelector('assistant-view');
        if (assistantView && typeof assistantView._toggleTeleprompter === 'function') {
            assistantView._toggleTeleprompter();
        }
    }
}

// ============ THEME SYSTEM ============
const theme = {
    themes: {
        dark: {
            background: '#121316',
            text: '#e2e5ea',
            textSecondary: '#8b919c',
            textMuted: '#5c626d',
            border: 'transparent',
            accent: '#d1d5db',
            btnPrimaryBg: '#e2e5ea',
            btnPrimaryText: '#121316',
            btnPrimaryHover: '#ffffff',
            tooltipBg: '#202329',
            tooltipText: '#e2e5ea',
            keyBg: 'rgba(255,255,255,0.07)',
        },
        light: {
            background: '#f2f3f5',
            text: '#1c1e21',
            textSecondary: '#5f6368',
            textMuted: '#8a8f98',
            border: 'transparent',
            accent: '#2c3036',
            btnPrimaryBg: '#1c1e21',
            btnPrimaryText: '#ffffff',
            btnPrimaryHover: '#353940',
            tooltipBg: '#1c1e21',
            tooltipText: '#ffffff',
            keyBg: 'rgba(0,0,0,0.06)',
        },
        midnight: {
            background: '#0d1117',
            text: '#c9d1d9',
            textSecondary: '#8b949e',
            textMuted: '#6e7681',
            border: '#30363d',
            accent: '#58a6ff',
            btnPrimaryBg: '#58a6ff',
            btnPrimaryText: '#0d1117',
            btnPrimaryHover: '#79b8ff',
            tooltipBg: '#161b22',
            tooltipText: '#c9d1d9',
            keyBg: 'rgba(88,166,255,0.15)',
        },
        sepia: {
            background: '#f4ecd8',
            text: '#5c4b37',
            textSecondary: '#7a6a56',
            textMuted: '#998875',
            border: '#d4c8b0',
            accent: '#8b4513',
            btnPrimaryBg: '#5c4b37',
            btnPrimaryText: '#f4ecd8',
            btnPrimaryHover: '#7a6a56',
            tooltipBg: '#5c4b37',
            tooltipText: '#f4ecd8',
            keyBg: 'rgba(92,75,55,0.15)',
        },
        catppuccin: {
            background: '#1e1e2e',
            text: '#cdd6f4',
            textSecondary: '#a6adc8',
            textMuted: '#585b70',
            border: '#313244',
            accent: '#cba6f7',
            btnPrimaryBg: '#cba6f7',
            btnPrimaryText: '#1e1e2e',
            btnPrimaryHover: '#b4befe',
            tooltipBg: '#313244',
            tooltipText: '#cdd6f4',
            keyBg: 'rgba(203,166,247,0.12)',
        },
        gruvbox: {
            background: '#1d2021',
            text: '#ebdbb2',
            textSecondary: '#a89984',
            textMuted: '#665c54',
            border: '#3c3836',
            accent: '#fe8019',
            btnPrimaryBg: '#fe8019',
            btnPrimaryText: '#1d2021',
            btnPrimaryHover: '#fabd2f',
            tooltipBg: '#3c3836',
            tooltipText: '#ebdbb2',
            keyBg: 'rgba(254,128,25,0.12)',
        },
        rosepine: {
            background: '#191724',
            text: '#e0def4',
            textSecondary: '#908caa',
            textMuted: '#6e6a86',
            border: '#26233a',
            accent: '#ebbcba',
            btnPrimaryBg: '#ebbcba',
            btnPrimaryText: '#191724',
            btnPrimaryHover: '#f6c177',
            tooltipBg: '#26233a',
            tooltipText: '#e0def4',
            keyBg: 'rgba(235,188,186,0.12)',
        },
        solarized: {
            background: '#002b36',
            text: '#93a1a1',
            textSecondary: '#839496',
            textMuted: '#586e75',
            border: '#073642',
            accent: '#2aa198',
            btnPrimaryBg: '#2aa198',
            btnPrimaryText: '#002b36',
            btnPrimaryHover: '#268bd2',
            tooltipBg: '#073642',
            tooltipText: '#93a1a1',
            keyBg: 'rgba(42,161,152,0.12)',
        },
        tokyonight: {
            background: '#1a1b26',
            text: '#c0caf5',
            textSecondary: '#9aa5ce',
            textMuted: '#565f89',
            border: '#292e42',
            accent: '#7aa2f7',
            btnPrimaryBg: '#7aa2f7',
            btnPrimaryText: '#1a1b26',
            btnPrimaryHover: '#bb9af7',
            tooltipBg: '#292e42',
            tooltipText: '#c0caf5',
            keyBg: 'rgba(122,162,247,0.12)',
        },
    },

    current: 'dark',

    get(name) {
        return this.themes[name] || this.themes.dark;
    },

    getAll() {
        const names = {
            dark: 'Dark',
            light: 'Light',
            midnight: 'Midnight Blue',
            sepia: 'Sepia',
            catppuccin: 'Catppuccin Mocha',
            gruvbox: 'Gruvbox Dark',
            rosepine: 'Ros\u00e9 Pine',
            solarized: 'Solarized Dark',
            tokyonight: 'Tokyo Night',
        };
        return Object.keys(this.themes).map(key => ({
            value: key,
            name: names[key] || key,
            colors: this.themes[key],
        }));
    },

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result
            ? {
                  r: parseInt(result[1], 16),
                  g: parseInt(result[2], 16),
                  b: parseInt(result[3], 16),
              }
            : { r: 30, g: 30, b: 30 };
    },

    lightenColor(rgb, amount) {
        return {
            r: Math.min(255, rgb.r + amount),
            g: Math.min(255, rgb.g + amount),
            b: Math.min(255, rgb.b + amount),
        };
    },

    darkenColor(rgb, amount) {
        return {
            r: Math.max(0, rgb.r - amount),
            g: Math.max(0, rgb.g - amount),
            b: Math.max(0, rgb.b - amount),
        };
    },

    applyBackgrounds(backgroundColor, alpha = 0.8) {
        const root = document.documentElement;
        const baseRgb = this.hexToRgb(backgroundColor);

        // For light themes, darken; for dark themes, lighten
        const isLight = (baseRgb.r + baseRgb.g + baseRgb.b) / 3 > 128;
        const adjust = isLight ? this.darkenColor.bind(this) : this.lightenColor.bind(this);

        const secondary = adjust(baseRgb, 10);
        const tertiary = adjust(baseRgb, 22);
        const hover = adjust(baseRgb, 28);

        const bgBase = `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, ${alpha})`;
        const bgSurface = `rgba(${secondary.r}, ${secondary.g}, ${secondary.b}, ${alpha})`;
        const bgElevated = `rgba(${tertiary.r}, ${tertiary.g}, ${tertiary.b}, ${alpha})`;
        const bgHover = `rgba(${hover.r}, ${hover.g}, ${hover.b}, ${alpha})`;

        // New design tokens (used by components)
        root.style.setProperty('--bg-app', bgBase);
        root.style.setProperty('--bg-surface', bgSurface);
        root.style.setProperty('--bg-elevated', bgElevated);
        root.style.setProperty('--bg-hover', bgHover);

        // Legacy aliases
        root.style.setProperty('--header-background', bgBase);
        root.style.setProperty('--main-content-background', bgBase);
        root.style.setProperty('--bg-primary', bgBase);
        root.style.setProperty('--bg-secondary', bgSurface);
        root.style.setProperty('--bg-tertiary', bgElevated);
        root.style.setProperty('--input-background', bgElevated);
        root.style.setProperty('--input-focus-background', bgElevated);
        root.style.setProperty('--hover-background', bgHover);
        root.style.setProperty('--scrollbar-background', bgBase);
    },

    apply(themeName, alpha = 0.8) {
        const colors = this.get(themeName);
        this.current = themeName;
        const root = document.documentElement;

        // New design tokens (used by components)
        root.style.setProperty('--text-primary', colors.text);
        root.style.setProperty('--text-secondary', colors.textSecondary);
        root.style.setProperty('--text-muted', colors.textMuted);
        root.style.setProperty('--border', colors.border);
        root.style.setProperty('--border-strong', colors.accent);
        root.style.setProperty('--accent', colors.btnPrimaryBg);
        root.style.setProperty('--accent-hover', colors.btnPrimaryHover);

        // Legacy aliases
        root.style.setProperty('--text-color', colors.text);
        root.style.setProperty('--border-color', colors.border);
        root.style.setProperty('--border-default', colors.accent);
        root.style.setProperty('--placeholder-color', colors.textMuted);
        root.style.setProperty('--scrollbar-thumb', colors.border);
        root.style.setProperty('--scrollbar-thumb-hover', colors.textMuted);
        root.style.setProperty('--key-background', colors.keyBg);
        // Primary button
        root.style.setProperty('--btn-primary-bg', colors.btnPrimaryBg);
        root.style.setProperty('--btn-primary-text', colors.btnPrimaryText);
        root.style.setProperty('--btn-primary-hover', colors.btnPrimaryHover);
        // Start button (same as primary)
        root.style.setProperty('--start-button-background', colors.btnPrimaryBg);
        root.style.setProperty('--start-button-color', colors.btnPrimaryText);
        root.style.setProperty('--start-button-hover-background', colors.btnPrimaryHover);
        // Tooltip
        root.style.setProperty('--tooltip-bg', colors.tooltipBg);
        root.style.setProperty('--tooltip-text', colors.tooltipText);
        // Error color (stays constant)
        root.style.setProperty('--error-color', '#f14c4c');
        root.style.setProperty('--success-color', '#4caf50');

        // Also apply background colors from theme
        this.applyBackgrounds(colors.background, alpha);
    },

    async load() {
        try {
            const prefs = await storage.getPreferences();
            const themeName = prefs.theme || 'dark';
            const alpha = prefs.backgroundTransparency ?? 0.8;
            this.apply(themeName, alpha);
            return themeName;
        } catch (err) {
            this.apply('dark');
            return 'dark';
        }
    },

    async save(themeName) {
        await storage.updatePreference('theme', themeName);
        this.apply(themeName);
    },
};

// ============ UPDATE CHECK ============
// AppHeader and CheatingDaddyApp each fired their own identical request to GitHub on
// startup. One memoized, idle-deferred fetch now serves both.
const UPDATE_MANIFEST_URL = 'https://raw.githubusercontent.com/dhairyajangir/honest/main/package.json';
let _latestVersionPromise = null;

function whenIdle(fn) {
    if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(fn, { timeout: 4000 });
    } else {
        setTimeout(fn, 1500);
    }
}

function getLatestVersion() {
    if (!_latestVersionPromise) {
        _latestVersionPromise = new Promise(resolve => {
            whenIdle(async () => {
                try {
                    const info = await ipcRenderer.invoke('updater:check');
                    if (info && info.latestVersion) {
                        return resolve(info.latestVersion);
                    }
                    const res = await fetch(UPDATE_MANIFEST_URL, { cache: 'no-cache' });
                    if (!res.ok) return resolve(null);
                    const remote = await res.json();
                    resolve(remote.version || null);
                } catch {
                    resolve(null);
                }
            });
        });
    }
    return _latestVersionPromise;
}

function isNewerVersion(remote, current) {
    if (!remote || !current) return false;
    const r = String(remote).split('.').map(Number);
    const c = String(current).split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        if ((r[i] || 0) > (c[i] || 0)) return true;
        if ((r[i] || 0) < (c[i] || 0)) return false;
    }
    return false;
}

// Helper to get app element safely
const getApp = () => document.querySelector('cheating-daddy-app');

// Consolidated cheatingDaddy object - all functions in one place
const cheatingDaddy = {
    // App version
    getVersion: async () => ipcRenderer.invoke('get-app-version'),

    // Element access
    element: () => getApp(),
    e: () => getApp(),

    // App state functions - access properties directly from the app element
    getCurrentView: () => getApp()?.currentView || 'main',
    getLayoutMode: () => getApp()?.layoutMode || 'normal',

    // Status and response functions
    setStatus: text => getApp()?.setStatus(text),
    addNewResponse: response => getApp()?.addNewResponse(response),
    updateCurrentResponse: response => getApp()?.updateCurrentResponse(response),

    // Core functionality
    initializeGemini,
    initializeCloud,
    initializeLocal,
    cancelLocalInitialization,
    startCapture,
    stopCapture,
    sendTextMessage,
    handleShortcut,

    // Storage API
    storage,

    // Theme API
    theme,

    // Refresh preferences cache (call after updating preferences)
    refreshPreferencesCache: loadPreferencesCache,

    // Update check & in-app installer
    getLatestVersion,
    isNewerVersion,
    checkForUpdates: async () => ipcRenderer.invoke('updater:check'),
    installUpdate: async () => ipcRenderer.invoke('updater:install'),
    onUpdateStatus: callback => {
        const handler = (_, status) => callback(status);
        ipcRenderer.on('updater:status', handler);
        return () => ipcRenderer.removeListener('updater:status', handler);
    },

    // Auto-Write API
    autoWrite: {
        extract: async (text, options) => {
            const res = await ipcRenderer.invoke('autowrite:extract', text, options);
            return res.success ? res.data : { type: 'empty', text: '', hasCode: false, language: '' };
        },
        start: async (text, options) => {
            return ipcRenderer.invoke('autowrite:start', text, options);
        },
        stop: async () => {
            return ipcRenderer.invoke('autowrite:stop');
        },
        pause: async () => {
            return ipcRenderer.invoke('autowrite:pause');
        },
        resume: async () => {
            return ipcRenderer.invoke('autowrite:resume');
        },
        status: async () => {
            const res = await ipcRenderer.invoke('autowrite:status');
            return res.success ? { isWriting: res.isWriting, isPaused: res.isPaused } : { isWriting: false, isPaused: false };
        },
    },

    // Caps Lock LED signaling API (macOS)
    testCapsLed: async () => ipcRenderer.invoke('led:test-ready'),
    pulseLatestCapsLed: async () => ipcRenderer.invoke('led:pulse-latest'),
    stopCapsLed: async () => ipcRenderer.invoke('led:stop'),

    // Platform detection
    isLinux: isLinux,
    isMacOS: isMacOS,
};

// Make it globally available
window.cheatingDaddy = cheatingDaddy;
window.honest = cheatingDaddy;

// Load theme after DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => theme.load());
} else {
    theme.load();
}
