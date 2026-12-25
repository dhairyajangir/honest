const fs = require('fs');
const path = require('path');
const os = require('os');

const CONFIG_VERSION = 1;

// Default values
const DEFAULT_CONFIG = {
    configVersion: CONFIG_VERSION,
    onboarded: true,
    layout: 'normal',
    windowBounds: null,
    geminiLiveModel: 'gemini-3.5-flash-lite',
    groqModel: 'llama-3.3-70b-versatile',
    groqImageModel: 'meta-llama/llama-4-scout-17b-16e-instruct',
    disableGroqThinking: true,
    openrouterModel: 'google/gemma-4-26b-a4b-it:free',
    openrouterImageModel: 'openrouter/free',
    aiResponseProvider: 'deepseek',
    deepseekModel: 'deepseek-flash',
    ledEnabled: true,
    ledAutoPulseMcq: true,
    ledStealthOnly: false,
    teleprompterEnabled: false,
    teleprompterSpeed: 1.5,
    teleprompterFontSize: 28,
    teleprompterAutoInterview: true,
};

const DEFAULT_CREDENTIALS = {
    apiKey: '',
    geminiApiKeys: [],
    geminiKeyIndex: 0,
    groqApiKey: '',
    openrouterApiKey: '',
    xaiApiKey: '',
    deepseekApiKey: '',
    openaiKey: '',
    cloudToken: '',
    licenseKey: '',
};

const DEFAULT_PREFERENCES = {
    customPrompt: '',
    userResume: '',
    includeResumeInAi: true,
    targetRole: '',
    experienceLevel: 'auto',
    responseTone: 'natural',
    responseLength: 'balanced',
    preferredLanguage: '',
    examSubject: '',
    examFormat: 'auto',
    studyNotes: '',
    includeStudyNotesInAi: true,
    codingConstraints: '',
    salesProduct: '',
    salesAudience: '',
    salesPlaybook: '',
    includeSalesPlaybookInAi: true,
    meetingGoal: '',
    meetingAudience: '',
    meetingNotes: '',
    includeMeetingNotesInAi: true,
    providerMode: 'byok',
    selectedProfile: 'exam',
    selectedLanguage: 'en-US',
    selectedScreenshotInterval: '5',
    selectedImageQuality: 'medium',
    advancedMode: false,
    liveAudioEnabled: false,
    audioMode: 'speaker_only',
    fontSize: 'medium',
    backgroundTransparency: 0.8,
    googleSearchEnabled: false,
    localLlmModel: 'unsloth/Qwen3.5-4B-GGUF:Q4_K_M',
    whisperModel: 'tiny.en',
    liveAudioEnabled: false,
    autoWriteMode: 'type',
    autoWriteSpeed: '150wpm',
    autoWriteTarget: 'auto',
    autoWriteDelay: 500,
};

const DEFAULT_KEYBINDS = null; // null means use system defaults

const DEFAULT_LIMITS = {
    data: [], // Array of { date: 'YYYY-MM-DD', flash: { count }, flashLite: { count }, groq: { ... }, gemini: { ... } }
};

// Get the config directory path based on OS
function getConfigDir() {
    if (process.env.HONEST_CONFIG_DIR) {
        return process.env.HONEST_CONFIG_DIR;
    }
    if (process.env.BSDK_CONFIG_DIR) {
        return process.env.BSDK_CONFIG_DIR;
    }
    const platform = os.platform();
    let configDir;

    if (platform === 'win32') {
        configDir = path.join(os.homedir(), 'AppData', 'Roaming', 'honest-config');
    } else if (platform === 'darwin') {
        configDir = path.join(os.homedir(), 'Library', 'Application Support', 'honest-config');
    } else {
        configDir = path.join(os.homedir(), '.config', 'honest-config');
    }

    return configDir;
}

// File paths
function getConfigPath() {
    return path.join(getConfigDir(), 'config.json');
}

function getCredentialsPath() {
    return path.join(getConfigDir(), 'credentials.json');
}

function getPreferencesPath() {
    return path.join(getConfigDir(), 'preferences.json');
}

function getKeybindsPath() {
    return path.join(getConfigDir(), 'keybinds.json');
}

function getLimitsPath() {
    return path.join(getConfigDir(), 'limits.json');
}

function getHistoryDir() {
    return path.join(getConfigDir(), 'history');
}

// ============ PERF: in-memory cache + coalesced writes ============
const _cache = new Map(); // filePath -> parsed value
const _pendingWrites = new Map(); // filePath -> data awaiting flush
let _flushTimer = null;
let _flushHooksInstalled = false;

function _ensureDir(filePath) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
}

function _writeNow(filePath, data) {
    try {
        _ensureDir(filePath);
        const pretty = !filePath.includes(`${path.sep}history${path.sep}`);
        fs.writeFileSync(filePath, pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data), { encoding: 'utf8', mode: 0o600 });
        return true;
    } catch (error) {
        console.error(`[STORAGE] Error writing ${filePath}:`, error.message);
        return false;
    }
}

function flushPendingWrites() {
    if (_flushTimer) {
        clearTimeout(_flushTimer);
        _flushTimer = null;
    }
    if (_pendingWrites.size === 0) return;
    for (const [filePath, data] of _pendingWrites) {
        _writeNow(filePath, data);
    }
    _pendingWrites.clear();
}

function _installFlushHooks() {
    if (_flushHooksInstalled) return;
    _flushHooksInstalled = true;
    process.on('exit', flushPendingWrites);
    try {
        require('electron').app.on('before-quit', flushPendingWrites);
    } catch {
        // Not running inside Electron - process 'exit' is enough.
    }
}

// Helper to read JSON file safely (memoized)
function readJsonFile(filePath, defaultValue) {
    if (_pendingWrites.has(filePath)) return _pendingWrites.get(filePath);
    if (_cache.has(filePath)) return _cache.get(filePath);
    let value = defaultValue;
    try {
        if (fs.existsSync(filePath)) {
            value = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        }
    } catch (error) {
        console.warn(`[STORAGE] Error reading ${filePath}:`, error.message);
    }
    _cache.set(filePath, value);
    return value;
}

// Helper to write JSON file safely (write-through cache, immediate)
function writeJsonFile(filePath, data) {
    _cache.set(filePath, data);
    _pendingWrites.delete(filePath);
    return _writeNow(filePath, data);
}

// Deferred write: keeps the value readable immediately but batches the disk hit.
function writeJsonFileDeferred(filePath, data, delayMs = 400) {
    _installFlushHooks();
    _cache.set(filePath, data);
    _pendingWrites.set(filePath, data);
    if (!_flushTimer) {
        _flushTimer = setTimeout(() => {
            _flushTimer = null;
            flushPendingWrites();
        }, delayMs);
        if (_flushTimer.unref) _flushTimer.unref();
    }
    return true;
}

function _pendingFileNamesIn(dir) {
    const names = [];
    for (const filePath of _pendingWrites.keys()) {
        if (path.dirname(filePath) === dir) names.push(path.basename(filePath));
    }
    return names;
}

function _invalidateCache(prefix) {
    for (const key of Array.from(_cache.keys())) {
        if (!prefix || key.startsWith(prefix)) _cache.delete(key);
    }
    for (const key of Array.from(_pendingWrites.keys())) {
        if (!prefix || key.startsWith(prefix)) _pendingWrites.delete(key);
    }
}

function needsReset() {
    const configPath = getConfigPath();
    if (!fs.existsSync(configPath)) {
        return true;
    }
    try {
        const config = readJsonFile(configPath, null);
        if (!config) return true;
        return !config.configVersion || config.configVersion !== CONFIG_VERSION;
    } catch {
        return true;
    }
}

// Wipe and reinitialize the config directory (manual clear all data)
function resetConfigDir() {
    const configDir = getConfigDir();

    console.log('[STORAGE] Resetting config directory...');
    _invalidateCache();

    if (fs.existsSync(configDir)) {
        fs.rmSync(configDir, { recursive: true, force: true });
    }

    fs.mkdirSync(configDir, { recursive: true });
    fs.mkdirSync(getHistoryDir(), { recursive: true });

    writeJsonFile(getConfigPath(), DEFAULT_CONFIG);
    writeJsonFile(getCredentialsPath(), DEFAULT_CREDENTIALS);
    writeJsonFile(getPreferencesPath(), DEFAULT_PREFERENCES);

    console.log('[STORAGE] Config directory reset to defaults');
}

function migrateLegacyConfig(configDir) {
    const platform = os.platform();
    let legacyDir;
    if (platform === 'win32') {
        legacyDir = path.join(os.homedir(), 'AppData', 'Roaming', 'honest-legacy-config');
    } else if (platform === 'darwin') {
        legacyDir = path.join(os.homedir(), 'Library', 'Application Support', 'honest-legacy-config');
    } else {
        legacyDir = path.join(os.homedir(), '.config', 'honest-legacy-config');
    }

    if (fs.existsSync(legacyDir)) {
        console.log(`[STORAGE] Migrating legacy configuration from ${legacyDir}...`);
        try {
            const entries = fs.readdirSync(legacyDir, { withFileTypes: true });
            for (const entry of entries) {
                const srcPath = path.join(legacyDir, entry.name);
                const destPath = path.join(configDir, entry.name);
                if (!fs.existsSync(destPath)) {
                    if (entry.isFile()) {
                        fs.copyFileSync(srcPath, destPath);
                    } else if (entry.isDirectory()) {
                        fs.mkdirSync(destPath, { recursive: true });
                        const subEntries = fs.readdirSync(srcPath);
                        for (const sub of subEntries) {
                            fs.copyFileSync(path.join(srcPath, sub), path.join(destPath, sub));
                        }
                    }
                }
            }
            console.log('[STORAGE] Migration completed successfully.');
        } catch (migErr) {
            console.error('[STORAGE] Error migrating legacy configuration:', migErr);
        }
    }
}

// Safe storage initialization on app startup
function initializeStorage() {
    const configDir = getConfigDir();
    console.log(`[STORAGE] Initializing storage at: ${configDir}`);

    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }

    migrateLegacyConfig(configDir);

    const historyDir = getHistoryDir();
    if (!fs.existsSync(historyDir)) {
        fs.mkdirSync(historyDir, { recursive: true });
    }

    // Initialize or heal config.json without wiping credentials/preferences
    const configPath = getConfigPath();
    if (!fs.existsSync(configPath)) {
        console.log('[STORAGE] Creating default config.json...');
        writeJsonFile(configPath, DEFAULT_CONFIG);
    } else {
        try {
            const existingConfig = readJsonFile(configPath, {});
            let geminiLiveModel = existingConfig.geminiLiveModel || DEFAULT_CONFIG.geminiLiveModel;
            if (
                !geminiLiveModel ||
                geminiLiveModel === 'gemini-3.7-flash' ||
                geminiLiveModel === 'gemini-3.8-flash' ||
                (geminiLiveModel && geminiLiveModel.includes('2.0-flash')) ||
                (geminiLiveModel && geminiLiveModel.includes('1.5-flash'))
            ) {
                geminiLiveModel = 'gemini-3.5-flash-lite';
            }
            const mergedConfig = { ...DEFAULT_CONFIG, ...existingConfig, geminiLiveModel, configVersion: CONFIG_VERSION };
            writeJsonFile(configPath, mergedConfig);
        } catch (err) {
            console.error('[STORAGE] Error healing config.json, writing defaults:', err.message);
            writeJsonFile(configPath, DEFAULT_CONFIG);
        }
    }

    const credsPath = getCredentialsPath();
    if (!fs.existsSync(credsPath)) {
        console.log('[STORAGE] Creating default credentials.json...');
        writeJsonFile(credsPath, DEFAULT_CREDENTIALS);
    }

    const prefsPath = getPreferencesPath();
    if (!fs.existsSync(prefsPath)) {
        console.log('[STORAGE] Creating default preferences.json...');
        writeJsonFile(prefsPath, DEFAULT_PREFERENCES);
    }

    console.log('[STORAGE] Initialization complete.');
}

// ============ CONFIG ============

function getConfig() {
    const saved = readJsonFile(getConfigPath(), {});
    const merged = { ...DEFAULT_CONFIG, ...saved };
    if (merged.openrouterImageModel === 'nvidia/nemotron-nano-12b-v2-vl:free') {
        merged.openrouterImageModel = DEFAULT_CONFIG.openrouterImageModel;
    }
    if (!merged.groqModel || merged.groqModel === 'qwen/qwen3.6-27b') {
        merged.groqModel = DEFAULT_CONFIG.groqModel;
    }
    if (!merged.groqImageModel || merged.groqImageModel === 'qwen/qwen3.6-27b') {
        merged.groqImageModel = DEFAULT_CONFIG.groqImageModel;
    }
    if (
        !merged.geminiLiveModel ||
        merged.geminiLiveModel === 'gemini-3.7-flash' ||
        merged.geminiLiveModel === 'gemini-3.8-flash' ||
        (merged.geminiLiveModel && merged.geminiLiveModel.includes('2.0-flash')) ||
        (merged.geminiLiveModel && merged.geminiLiveModel.includes('1.5-flash'))
    ) {
        merged.geminiLiveModel = 'gemini-3.5-flash-lite';
    }
    return merged;
}

function setConfig(config) {
    const current = getConfig();
    const updated = { ...current, ...config, configVersion: CONFIG_VERSION };
    return writeJsonFile(getConfigPath(), updated);
}

function updateConfig(key, value) {
    const config = getConfig();
    config[key] = value;
    return writeJsonFile(getConfigPath(), config);
}

// ============ OS SAFE STORAGE ENCRYPTION ============

function _getSafeStorage() {
    try {
        const electron = require('electron');
        if (electron && electron.app && typeof electron.app.isReady === 'function' && !electron.app.isReady()) {
            return null;
        }
        return electron ? electron.safeStorage : null;
    } catch {
        return null;
    }
}

function encryptSecret(text) {
    if (!text || typeof text !== 'string' || !text.trim()) return text;
    if (text.startsWith('enc_v1:')) return text;
    try {
        const safeStorage = _getSafeStorage();
        if (safeStorage && safeStorage.isEncryptionAvailable()) {
            const buf = safeStorage.encryptString(text);
            return 'enc_v1:' + buf.toString('base64');
        }
    } catch (e) {
        console.warn('[STORAGE] safeStorage encryption failed:', e.message);
    }
    return text;
}

function decryptSecret(text) {
    if (!text || typeof text !== 'string' || !text.startsWith('enc_v1:')) return text;
    try {
        const safeStorage = _getSafeStorage();
        if (safeStorage && safeStorage.isEncryptionAvailable()) {
            const raw = text.substring(7);
            const buf = Buffer.from(raw, 'base64');
            return safeStorage.decryptString(buf);
        }
    } catch (e) {
        console.warn('[STORAGE] safeStorage decryption failed:', e.message);
    }
    // Decryption failed (keyring locked, different machine/profile, etc.). Return the
    // ciphertext untouched rather than '' — an empty return would let the UI overwrite
    // good secrets with blanks on the next save. encryptSecret() is a no-op on enc_v1:
    // strings, so the value round-trips back to disk intact.
    return text;
}

// ============ CREDENTIALS ============

function persistSecret(value) {
    if (value == null || value === '') return '';
    const text = String(value).trim();
    if (!text) return '';
    if (text.startsWith('enc_v1:')) return text;
    return encryptSecret(text);
}

function revealSecret(value) {
    if (typeof value !== 'string' || !value) return '';
    if (!value.startsWith('enc_v1:')) return value;
    const decrypted = decryptSecret(value);
    return typeof decrypted === 'string' && decrypted.startsWith('enc_v1:') ? value : decrypted;
}

function getCredentials() {
    const creds = readJsonFile(getCredentialsPath(), DEFAULT_CREDENTIALS) || { ...DEFAULT_CREDENTIALS };
    const rawKeys = creds.geminiApiKeys || [];
    const decryptedKeys = (Array.isArray(rawKeys) ? rawKeys : [rawKeys])
        .map(k => (typeof k === 'string' && k.startsWith('enc_v1:') ? decryptSecret(k) : k))
        .filter(k => k && typeof k === 'string' && !k.startsWith('enc_v1:'));

    let decryptedApiKey = creds.apiKey || '';
    if (typeof decryptedApiKey === 'string' && decryptedApiKey.startsWith('enc_v1:')) {
        const decrypted = decryptSecret(decryptedApiKey);
        decryptedApiKey = !decrypted.startsWith('enc_v1:') ? decrypted : '';
    }

    return {
        ...creds,
        apiKey: revealSecret(decryptedApiKey),
        xaiApiKey: revealSecret(creds.xaiApiKey) || (process.env.XAI_API_KEY || '').trim(),
        deepseekApiKey: revealSecret(creds.deepseekApiKey) || (process.env.DEEPSEEK_API_KEY || '').trim(),
        groqApiKey: revealSecret(creds.groqApiKey),
        openrouterApiKey: revealSecret(creds.openrouterApiKey),
        openaiKey: revealSecret(creds.openaiKey),
        cloudToken: revealSecret(creds.cloudToken),
        licenseKey: revealSecret(creds.licenseKey),
        geminiApiKeys: decryptedKeys,
    };
}

function setCredentials(credentials) {
    if (!credentials || typeof credentials !== 'object') return false;

    // Patch raw stored file directly to ensure clean, resilient storage across restarts
    const rawDiskData = readJsonFile(getCredentialsPath(), DEFAULT_CREDENTIALS) || { ...DEFAULT_CREDENTIALS };
    const diskData = { ...rawDiskData };

    if ('geminiApiKeys' in credentials) {
        const keys = Array.isArray(credentials.geminiApiKeys) ? credentials.geminiApiKeys : [];
        diskData.geminiApiKeys = keys
            .map(k => (k && typeof k === 'string' ? k.trim() : ''))
            .filter(k => k && !k.startsWith('enc_v1:'))
            .map(k => encryptSecret(k));
    }
    if ('apiKey' in credentials) {
        diskData.apiKey = persistSecret(credentials.apiKey);
    }
    if ('groqApiKey' in credentials) {
        diskData.groqApiKey = persistSecret(credentials.groqApiKey);
    }
    if ('openrouterApiKey' in credentials) {
        diskData.openrouterApiKey = persistSecret(credentials.openrouterApiKey);
    }
    for (const name of ['xaiApiKey', 'deepseekApiKey']) {
        if (name in credentials) diskData[name] = persistSecret(credentials[name]);
    }
    if ('openaiKey' in credentials) {
        diskData.openaiKey = persistSecret(credentials.openaiKey);
    }
    if ('cloudToken' in credentials) {
        diskData.cloudToken = persistSecret(credentials.cloudToken);
    }
    if ('licenseKey' in credentials) {
        const raw = credentials.licenseKey ? String(credentials.licenseKey).trim() : '';
        diskData.licenseKey = raw.startsWith('enc_v1:') ? raw : persistSecret(raw ? raw.toUpperCase() : '');
    }
    if ('geminiKeyIndex' in credentials) {
        diskData.geminiKeyIndex = typeof credentials.geminiKeyIndex === 'number' ? credentials.geminiKeyIndex : 0;
    }

    // High-frequency key rotations only modify geminiKeyIndex - defer disk write to prevent I/O blocking
    if (Object.keys(credentials).length === 1 && 'geminiKeyIndex' in credentials) {
        return writeJsonFileDeferred(getCredentialsPath(), diskData, 300);
    }

    return writeJsonFile(getCredentialsPath(), diskData);
}

// Sanitizes API keys adhering to Google AI Studio standards:
// - Strips leading/trailing whitespace, quotes, newlines, carriage returns, tabs, zero-width spaces
// - Removes optional trailing semicolons, commas, export prefixes, or variable assignment prefixes
// - Preserves base64/token padding '=' and supports both standard AIzaSy... and AQ.Ab8... keys
function sanitizeApiKey(k) {
    if (!k || typeof k !== 'string') return '';
    let cleaned = k.trim();

    // Remove invisible control characters, zero-width spaces, and newlines
    cleaned = cleaned.replace(/[\r\n\t\u200B\uFEFF]/g, '').trim();

    // Strip "export " prefix if present
    if (cleaned.toLowerCase().startsWith('export ')) {
        cleaned = cleaned.slice(7).trim();
    }

    // Strip "ENV_VAR=" prefix if present (only if prefix is a valid identifier)
    if (cleaned.includes('=')) {
        const firstEquals = cleaned.indexOf('=');
        const prefix = cleaned.substring(0, firstEquals).trim();
        if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(prefix)) {
            cleaned = cleaned.substring(firstEquals + 1).trim();
        }
    }

    // Strip trailing semicolons or commas
    cleaned = cleaned.replace(/[;,]+$/, '').trim();

    // Strip outer quotes and any nested trailing punctuation
    while ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
        cleaned = cleaned.slice(1, -1).trim();
        cleaned = cleaned.replace(/[;,]+$/, '').trim();
    }

    return cleaned;
}

function parseGeminiApiKeys(rawInput) {
    if (!rawInput) return [];
    if (Array.isArray(rawInput)) {
        return rawInput.map(sanitizeApiKey).filter(_isUsableKey);
    }
    if (typeof rawInput === 'string') {
        return rawInput
            .split(/[\n,;]+/)
            .map(sanitizeApiKey)
            .filter(_isUsableKey);
    }
    return [];
}

// A usable key: non-empty, decrypted, and passes basic sanity checks
function _isUsableKey(k) {
    if (!k || typeof k !== 'string') return false;
    const cleaned = sanitizeApiKey(k);
    return Boolean(cleaned && !cleaned.startsWith('enc_v1:'));
}

// Permanent in-memory blacklist for invalid keys (e.g. 400 API_KEY_INVALID)
const _invalidKeys = new Set();

function markKeyInvalid(key, reason = 'invalid key 400') {
    if (!key) return;
    const clean = sanitizeApiKey(key);
    _invalidKeys.add(clean);
    console.warn(`[STORAGE] Key ...${clean.slice(-4)} permanently blacklisted (${reason})`);
}

function _isKeyInvalid(key) {
    if (!key) return false;
    const clean = sanitizeApiKey(key);
    return _invalidKeys.has(clean);
}

function isKeyInvalid(key) {
    return _isKeyInvalid(key);
}

function clearInvalidKeys() {
    _invalidKeys.clear();
}

function getApiKey() {
    const creds = getCredentials();
    const allKeys = getGeminiApiKeys();
    const validKeys = allKeys.filter(k => !_isKeyInvalid(k));
    const pool = validKeys.length > 0 ? validKeys : allKeys;
    if (pool.length > 0) {
        const idx = Math.max(0, Math.min(creds.geminiKeyIndex || 0, pool.length - 1));
        return pool[idx];
    }
    const single = sanitizeApiKey(creds.apiKey);
    if (_isUsableKey(single) && !_isKeyInvalid(single)) return single;
    const envKeys = parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY);
    const validEnv = envKeys.filter(k => !_isKeyInvalid(k));
    const envPool = validEnv.length > 0 ? validEnv : envKeys;
    return envPool.length > 0 ? envPool[0] : '';
}

function setApiKey(apiKey) {
    const parsed = parseGeminiApiKeys(apiKey);
    const uniqueKeys = [...new Set(parsed)];
    const primaryKey = uniqueKeys.length > 0 ? uniqueKeys[0] : '';
    return setCredentials({ geminiApiKeys: uniqueKeys, apiKey: primaryKey, geminiKeyIndex: 0 });
}

function getGeminiApiKeys() {
    const creds = getCredentials();
    const rawList = creds.geminiApiKeys || [];
    let keys = (Array.isArray(rawList) ? rawList : [rawList])
        .flatMap(k => (typeof k === 'string' ? k.split(/[\n,;]+/) : [k]))
        .map(sanitizeApiKey)
        .filter(_isUsableKey);

    if (keys.length === 0 && creds.apiKey) {
        keys = parseGeminiApiKeys(creds.apiKey);
    }
    // Stored keys belong to the user. Environment variables are a local-dev override only.
    if (keys.length === 0 || keys.every(_isKeyInvalid)) {
        const envKeys = parseGeminiApiKeys(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY);
        if (envKeys.length > 0) {
            keys = [...keys, ...envKeys];
        }
    }
    return [...new Set(keys)];
}

function setGeminiApiKeys(keys) {
    const parsed = parseGeminiApiKeys(keys);
    // Deduplicate preserving original order
    const uniqueKeys = [...new Set(parsed)];
    const primaryKey = uniqueKeys.length > 0 ? uniqueKeys[0] : '';
    return setCredentials({ geminiApiKeys: uniqueKeys, apiKey: primaryKey, geminiKeyIndex: 0 });
}

function rotateGeminiApiKey() {
    const creds = getCredentials();
    const allKeys = getGeminiApiKeys();
    if (allKeys.length === 0) return null;

    const validKeys = allKeys.filter(k => !_isKeyInvalid(k));
    const pool = validKeys.length > 0 ? validKeys : allKeys;
    if (pool.length === 1) return pool[0];

    const currentIdx = typeof creds.geminiKeyIndex === 'number' ? creds.geminiKeyIndex : 0;
    const nextIdx = (currentIdx + 1) % pool.length;
    setCredentials({ geminiKeyIndex: nextIdx });
    console.log(`[STORAGE] Rotated Gemini API key: ${currentIdx} → ${nextIdx} (of ${pool.length})`);
    return pool[nextIdx];
}

function getGroqApiKey() {
    return getCredentials().groqApiKey || (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()) || '';
}

function setGroqApiKey(groqApiKey) {
    return setCredentials({ groqApiKey });
}

function getOpenRouterApiKey() {
    return getCredentials().openrouterApiKey || (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim()) || '';
}

function setOpenRouterApiKey(openrouterApiKey) {
    return setCredentials({ openrouterApiKey });
}

// ============ PREFERENCES ============

function getPreferences() {
    const saved = readJsonFile(getPreferencesPath(), {});
    const preferences = { ...DEFAULT_PREFERENCES, ...saved };
    // Auto-write strictly runs as a background typing process; never copy-paste
    preferences.autoWriteMode = 'type';
    // Migrate legacy 'fast' default or unconfigured speed to '150wpm' (150 words per minute)
    if (!saved.autoWriteSpeed || saved.autoWriteSpeed === 'fast') {
        preferences.autoWriteSpeed = '150wpm';
    }
    const legacyWhisperModels = {
        'Xenova/whisper-tiny': 'tiny.en',
        'Xenova/whisper-base': 'base.en',
        'Xenova/whisper-small': 'small.en',
    };

    preferences.whisperModel = legacyWhisperModels[preferences.whisperModel] || preferences.whisperModel;
    return preferences;
}

function setPreferences(preferences) {
    const current = getPreferences();
    const updated = { ...current, ...preferences };
    return writeJsonFile(getPreferencesPath(), updated);
}

function updatePreference(key, value) {
    const preferences = getPreferences();
    preferences[key] = value;
    return writeJsonFile(getPreferencesPath(), preferences);
}

// ============ KEYBINDS ============

function getKeybinds() {
    return readJsonFile(getKeybindsPath(), DEFAULT_KEYBINDS);
}

function setKeybinds(keybinds) {
    return writeJsonFile(getKeybindsPath(), keybinds);
}

// ============ LIMITS (Rate Limiting) ============

function getLimits() {
    return readJsonFile(getLimitsPath(), DEFAULT_LIMITS);
}

function setLimits(limits) {
    return writeJsonFile(getLimitsPath(), limits);
}

function getTodayDateString() {
    const now = new Date();
    return now.toISOString().split('T')[0];
}

function getTodayLimits() {
    const limits = getLimits();
    const today = getTodayDateString();
    const todayEntry = limits.data.find(entry => entry.date === today);

    if (todayEntry) {
        let mutated = false;
        if (!todayEntry.groq) {
            todayEntry.groq = {
                'qwen3-32b': { chars: 0, limit: 1500000 },
                'gpt-oss-120b': { chars: 0, limit: 600000 },
                'gpt-oss-20b': { chars: 0, limit: 600000 },
                'kimi-k2-instruct': { chars: 0, limit: 600000 },
            };
            mutated = true;
        }
        if (!todayEntry.gemini) {
            todayEntry.gemini = {
                'gemma-4-26b-a4b-it': { chars: 0 },
            };
            mutated = true;
        }
        if (limits.data.length > 1) {
            limits.data = [todayEntry];
            mutated = true;
        }
        if (mutated) setLimits(limits);
        return todayEntry;
    }

    limits.data = limits.data.filter(entry => entry.date === today);
    const newEntry = {
        date: today,
        flash: { count: 0 },
        flashLite: { count: 0 },
        groq: {
            'qwen3-32b': { chars: 0, limit: 1500000 },
            'gpt-oss-120b': { chars: 0, limit: 600000 },
            'gpt-oss-20b': { chars: 0, limit: 600000 },
            'kimi-k2-instruct': { chars: 0, limit: 600000 },
        },
        gemini: {
            'gemma-4-26b-a4b-it': { chars: 0 },
        },
    };
    limits.data.push(newEntry);
    setLimits(limits);

    return newEntry;
}

function incrementLimitCount(model) {
    const limits = getLimits();
    const today = getTodayDateString();
    let todayEntry = limits.data.find(entry => entry.date === today);

    if (!todayEntry) {
        limits.data = [];
        todayEntry = {
            date: today,
            flash: { count: 0 },
            flashLite: { count: 0 },
        };
        limits.data.push(todayEntry);
    } else {
        limits.data = limits.data.filter(entry => entry.date === today);
    }

    if (!todayEntry.flash) todayEntry.flash = { count: 0 };
    if (!todayEntry.flashLite) todayEntry.flashLite = { count: 0 };

    if (typeof model === 'string') {
        if (model.includes('flash') && !model.includes('lite')) {
            todayEntry.flash.count++;
        } else if (model.includes('lite')) {
            todayEntry.flashLite.count++;
        }
    }

    setLimits(limits);
    return todayEntry;
}

function incrementCharUsage(provider, model, charCount) {
    getTodayLimits();
    const limits = getLimits();
    const today = getTodayDateString();
    const todayEntry = limits.data.find(entry => entry.date === today);

    if (todayEntry && todayEntry[provider] && todayEntry[provider][model]) {
        todayEntry[provider][model].chars = (todayEntry[provider][model].chars || 0) + (charCount || 0);
        setLimits(limits);
    }

    return todayEntry;
}

// Model Circuit Breaker & High-Performance Fast Path
const _modelCooldowns = new Map();
let _activeHealthyModel = null;

function markModelCongested(modelName, cooldownMs = 45 * 1000) {
    if (!modelName) return;
    _modelCooldowns.set(modelName, Date.now() + cooldownMs);
    console.log(`[STORAGE] Model '${modelName}' marked congested (503) — cooldown active for ${cooldownMs / 1000}s`);
    if (_activeHealthyModel === modelName) {
        _activeHealthyModel = null;
    }
}

function markModelHealthy(modelName) {
    if (!modelName) return;
    _modelCooldowns.delete(modelName);
    _activeHealthyModel = modelName;
}

function isModelInCooldown(modelName) {
    if (!modelName) return false;
    const expiry = _modelCooldowns.get(modelName);
    if (!expiry) return false;
    if (Date.now() > expiry) {
        _modelCooldowns.delete(modelName);
        return false;
    }
    return true;
}

function getAvailableModel() {
    // 1. Zero-latency Fast Path: If a known healthy model answered recently and isn't congested, use it directly!
    if (_activeHealthyModel && !isModelInCooldown(_activeHealthyModel)) {
        return _activeHealthyModel;
    }

    const config = getConfig();
    const configured = config.geminiLiveModel;
    const isUnstable =
        configured &&
        (configured === 'gemini-3.7-flash' ||
            configured === 'gemini-3.8-flash' ||
            configured.includes('2.0-flash') ||
            configured.includes('1.5-flash'));
    if (configured && !isUnstable && !isModelInCooldown(configured)) {
        return configured;
    }

    // High reliability fallback order (fastest, high-availability models first)
    const CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview'];
    for (const m of CANDIDATES) {
        if (!isModelInCooldown(m)) {
            return m;
        }
    }

    return 'gemini-3.5-flash-lite';
}

function getModelForToday() {
    const todayEntry = getTodayLimits();
    const groq = todayEntry?.groq;
    if (!groq) return null;

    if (groq['gpt-oss-120b'] && groq['gpt-oss-120b'].chars < (groq['gpt-oss-120b'].limit || Infinity)) {
        return 'openai/gpt-oss-120b';
    }
    if (groq['gpt-oss-20b'] && groq['gpt-oss-20b'].chars < (groq['gpt-oss-20b'].limit || Infinity)) {
        return 'openai/gpt-oss-20b';
    }
    if (groq['kimi-k2-instruct'] && groq['kimi-k2-instruct'].chars < (groq['kimi-k2-instruct'].limit || Infinity)) {
        return 'moonshotai/kimi-k2-instruct';
    }

    return null;
}

// ============ HISTORY ============

function getSessionPath(sessionId) {
    return path.join(getHistoryDir(), `${sessionId}.json`);
}

function saveSession(sessionId, data) {
    const sessionPath = getSessionPath(sessionId);
    const existingSession = readJsonFile(sessionPath, null);

    const sessionData = {
        sessionId,
        createdAt: existingSession?.createdAt || parseInt(sessionId),
        lastUpdated: Date.now(),
        profile: data.profile || existingSession?.profile || null,
        customPrompt: data.customPrompt || existingSession?.customPrompt || null,
        conversationHistory: data.conversationHistory || existingSession?.conversationHistory || [],
        screenAnalysisHistory: data.screenAnalysisHistory || existingSession?.screenAnalysisHistory || [],
        notes: data.notes !== undefined ? data.notes : existingSession?.notes || null,
    };
    return writeJsonFileDeferred(sessionPath, sessionData);
}

function saveSessionNotes(sessionId, notes) {
    if (!sessionId) return null;
    const existing = getSession(sessionId) || { sessionId, createdAt: Date.now() };
    const normalized =
        typeof notes === 'string'
            ? { content: notes, updatedAt: Date.now(), generatedBy: 'manual' }
            : {
                  content: String(notes?.content || ''),
                  updatedAt: notes?.updatedAt || Date.now(),
                  generatedBy: notes?.generatedBy || 'manual',
              };
    saveSession(sessionId, { ...existing, notes: normalized });
    return normalized;
}

function getSession(sessionId) {
    return readJsonFile(getSessionPath(sessionId), null);
}

function getAllSessions() {
    const historyDir = getHistoryDir();

    try {
        if (!fs.existsSync(historyDir)) {
            return [];
        }

        const onDisk = fs.readdirSync(historyDir);
        const files = Array.from(new Set([...onDisk, ..._pendingFileNamesIn(historyDir)]))
            .filter(f => f.endsWith('.json'))
            .sort((a, b) => {
                const tsA = parseInt(a.replace('.json', ''), 10) || 0;
                const tsB = parseInt(b.replace('.json', ''), 10) || 0;
                return tsB - tsA;
            });

        return files
            .slice(0, 100)
            .map(file => {
                const sessionId = file.replace('.json', '');
                const data = readJsonFile(path.join(historyDir, file), null);
                if (data) {
                    return {
                        sessionId,
                        createdAt: data.createdAt,
                        lastUpdated: data.lastUpdated,
                        messageCount: data.conversationHistory?.length || 0,
                        screenAnalysisCount: data.screenAnalysisHistory?.length || 0,
                        profile: data.profile || null,
                        customPrompt: data.customPrompt || null,
                        hasNotes: Boolean(data.notes?.content && data.notes.content.trim()),
                    };
                }
                return null;
            })
            .filter(Boolean);
    } catch (error) {
        console.error('[STORAGE] Error reading sessions:', error.message);
        return [];
    }
}

function deleteSession(sessionId) {
    const sessionPath = getSessionPath(sessionId);
    try {
        _invalidateCache(sessionPath);
        if (fs.existsSync(sessionPath)) {
            fs.unlinkSync(sessionPath);
            return true;
        }
    } catch (error) {
        console.error('[STORAGE] Error deleting session:', error.message);
    }
    return false;
}

function deleteAllSessions() {
    const historyDir = getHistoryDir();
    try {
        _invalidateCache(historyDir);
        if (fs.existsSync(historyDir)) {
            const files = fs.readdirSync(historyDir).filter(f => f.endsWith('.json'));
            files.forEach(file => {
                fs.unlinkSync(path.join(historyDir, file));
            });
        }
        return true;
    } catch (error) {
        console.error('[STORAGE] Error deleting all sessions:', error.message);
        return false;
    }
}

// ============ CLEAR ALL DATA ============

function clearAllData() {
    resetConfigDir();
    return true;
}

module.exports = {
    initializeStorage,
    getConfigDir,
    getConfigPath,
    getCredentialsPath,
    getPreferencesPath,
    getKeybindsPath,
    getLimitsPath,

    getConfig,
    setConfig,
    updateConfig,

    getCredentials,
    setCredentials,
    getApiKey,
    setApiKey,
    getGeminiApiKeys,
    setGeminiApiKeys,
    rotateGeminiApiKey,
    getGroqApiKey,
    setGroqApiKey,
    getOpenRouterApiKey,
    setOpenRouterApiKey,

    getPreferences,
    setPreferences,
    updatePreference,

    getKeybinds,
    setKeybinds,

    getLimits,
    setLimits,
    getTodayLimits,
    incrementLimitCount,
    getAvailableModel,
    incrementCharUsage,
    getModelForToday,

    saveSession,
    getSession,
    getAllSessions,
    saveSessionNotes,
    deleteSession,
    deleteAllSessions,

    clearAllData,
    flushPendingWrites,
    _isUsableKey,
    decryptSecret,
    sanitizeApiKey,
    parseGeminiApiKeys,
    markModelCongested,
    markModelHealthy,
    isModelInCooldown,
    markKeyInvalid,
    isKeyInvalid,
    clearInvalidKeys,
};

// Self-check: node src/storage.js
if (require.main === module) {
    const assert = require('assert');
    // enc_v1: ciphertext that can't be decrypted (no safeStorage here) must NOT become ''
    assert.strictEqual(decryptSecret('enc_v1:not-real-ciphertext'), 'enc_v1:not-real-ciphertext');
    // plain values pass through
    assert.strictEqual(decryptSecret('AIzaPlainKey'), 'AIzaPlainKey');
    // usable-key filter: real key yes, blank/ciphertext no
    assert.strictEqual(_isUsableKey('AIzaReal'), true);
    assert.strictEqual(_isUsableKey('  '), false);
    assert.strictEqual(_isUsableKey('enc_v1:xxxx'), false);
    console.log('storage self-check OK');
}
