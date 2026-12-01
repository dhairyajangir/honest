import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';

const LOCAL_LLM_PRESETS = [
    { value: 'unsloth/Qwen3.5-0.8B-GGUF:Q4_K_M', label: 'Qwen 3.5 0.8B Q4 — 0.74 GB · Fastest' },
    { value: 'unsloth/Qwen3.5-0.8B-GGUF:Q8_0', label: 'Qwen 3.5 0.8B Q8 — 1.02 GB' },
    { value: 'unsloth/Qwen3.5-2B-GGUF:Q4_K_M', label: 'Qwen 3.5 2B Q4 — 1.95 GB' },
    { value: 'unsloth/Qwen3.5-2B-GGUF:Q8_0', label: 'Qwen 3.5 2B Q8 — 2.68 GB' },
    { value: 'unsloth/Qwen3.5-4B-GGUF:Q4_K_M', label: 'Qwen 3.5 4B Q4 — 3.42 GB · Recommended' },
    { value: 'unsloth/Qwen3.5-4B-GGUF:Q8_0', label: 'Qwen 3.5 4B Q8 — 5.16 GB' },
    { value: 'unsloth/Qwen3.5-9B-GGUF:Q4_K_M', label: 'Qwen 3.5 9B Q4 — 6.60 GB' },
    { value: 'unsloth/Qwen3.5-9B-GGUF:Q8_0', label: 'Qwen 3.5 9B Q8 — 10.45 GB' },
    { value: 'unsloth/Qwen3.5-27B-GGUF:Q4_K_M', label: 'Qwen 3.5 27B Q4 — 17.67 GB' },
    { value: 'unsloth/Qwen3.5-35B-A3B-GGUF:Q4_K_M', label: 'Qwen 3.5 35B-A3B Q4 — 22.92 GB · Largest' },
];

export class MainView extends LitElement {
    static styles = css`
        * {
            font-family: var(--font);
            cursor: default;
            user-select: none;
            box-sizing: border-box;
        }

        :host {
            height: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            overflow-y: auto;
            padding: 28px var(--space-lg) 40px;
        }

        .form-wrapper {
            width: 100%;
            max-width: 560px;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .page-title {
            font-size: 24px;
            font-weight: var(--font-weight-semibold);
            letter-spacing: -0.02em;
            color: var(--text-primary);
            margin-bottom: 2px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .page-title .mode-suffix {
            font-size: 11px;
            font-weight: var(--font-weight-semibold);
            padding: 3px 10px;
            border-radius: var(--radius-pill);
            background: var(--accent-soft);
            color: var(--accent);
            letter-spacing: 0.04em;
            opacity: 1;
        }

        .page-subtitle {
            font-size: var(--font-size-sm);
            color: var(--text-secondary);
            margin-bottom: var(--space-sm);
        }

        /* ── Cloud promo card ── */

        .cloud-promo {
            position: relative;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 14px 16px;
            border-radius: var(--radius-md);
            border: 1px solid rgba(59, 130, 246, 0.45);
            background: linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(139, 92, 246, 0.09) 100%);
            cursor: pointer;
            transition:
                border-color 0.2s,
                background 0.2s;
        }

        .cloud-promo:hover {
            border-color: rgba(59, 130, 246, 0.65);
            background: linear-gradient(135deg, rgba(59, 130, 246, 0.16) 0%, rgba(139, 92, 246, 0.12) 100%);
            box-shadow:
                0 0 20px rgba(59, 130, 246, 0.15),
                0 0 40px rgba(139, 92, 246, 0.08);
        }

        .cloud-promo-glow {
            position: absolute;
            top: -40%;
            right: -20%;
            width: 120px;
            height: 120px;
            background: radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%);
            pointer-events: none;
        }

        .cloud-promo-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .cloud-promo-title {
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-semibold);
            color: var(--text-primary);
        }

        .cloud-promo-arrow {
            color: var(--accent);
            font-size: 16px;
            transition: transform 0.2s;
        }

        .cloud-promo:hover .cloud-promo-arrow {
            transform: translateX(2px);
        }

        .cloud-promo-desc {
            font-size: var(--font-size-xs);
            color: var(--text-secondary);
            line-height: var(--line-height);
        }

        /* ── Form controls ── */

        .form-group {
            display: flex;
            flex-direction: column;
            gap: var(--space-xs);
        }

        .config-section {
            border: none;
            border-radius: var(--radius-md);
            background: var(--bg-surface);
            overflow: hidden;
            transition: background var(--transition);
        }

        .config-section:hover {
            background: #1b1e24;
        }

        .config-section[open] {
            background: var(--bg-surface);
        }

        .config-summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-md);
            padding: 13px 16px;
            cursor: pointer;
            list-style: none;
        }

        .config-summary::-webkit-details-marker {
            display: none;
        }

        .config-summary-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .config-summary-title {
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-medium);
            color: var(--text-primary);
        }

        .config-summary-description {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
        }

        .config-chevron {
            width: 16px;
            height: 16px;
            color: var(--text-muted);
            transition: transform var(--transition);
        }

        .config-section[open] .config-chevron {
            transform: rotate(180deg);
        }

        .config-content {
            display: flex;
            flex-direction: column;
            gap: var(--space-md);
            padding: 14px;
            border-top: 1px solid var(--border);
        }

        .config-note {
            padding: 10px 12px;
            border: 1px solid rgba(212, 160, 23, 0.28);
            border-radius: var(--radius-sm);
            background: rgba(212, 160, 23, 0.08);
            color: var(--text-secondary);
            font-size: var(--font-size-xs);
            line-height: var(--line-height);
        }

        .config-checkbox {
            display: flex;
            align-items: flex-start;
            gap: var(--space-sm);
            cursor: pointer;
        }

        .config-checkbox input {
            width: 16px;
            height: 16px;
            margin-top: 2px;
            padding: 0;
            accent-color: var(--accent);
            cursor: pointer;
        }

        .config-checkbox-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .form-label {
            font-size: var(--font-size-xs);
            font-weight: var(--font-weight-medium);
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        input,
        select,
        textarea {
            background: var(--bg-elevated);
            color: var(--text-primary);
            border: 1px solid var(--border);
            padding: 10px 12px;
            width: 100%;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-sm);
            font-family: var(--font);
            transition:
                border-color var(--transition),
                box-shadow var(--transition);
        }

        input:hover:not(:focus),
        select:hover:not(:focus),
        textarea:hover:not(:focus) {
            border-color: var(--text-muted);
        }

        input:focus,
        select:focus,
        textarea:focus {
            outline: none;
            background: var(--bg-hover);
        }

        input::placeholder,
        textarea::placeholder {
            color: var(--text-muted);
        }

        input.error {
            border-color: var(--danger, #ef4444);
        }

        select {
            cursor: pointer;
            appearance: none;
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23999' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
            background-position: right 8px center;
            background-repeat: no-repeat;
            background-size: 14px;
            padding-right: 28px;
        }

        textarea {
            resize: vertical;
            min-height: 80px;
            line-height: var(--line-height);
        }

        .form-hint {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
        }

        .form-hint a,
        .form-hint span.link {
            color: var(--accent);
            text-decoration: none;
            cursor: pointer;
        }

        .form-hint span.link:hover {
            text-decoration: underline;
        }

        .whisper-label-row {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .whisper-spinner {
            width: 12px;
            height: 12px;
            border: 2px solid var(--border);
            border-top-color: var(--accent);
            border-radius: 50%;
            animation: whisper-spin 0.8s linear infinite;
        }

        @keyframes whisper-spin {
            to {
                transform: rotate(360deg);
            }
        }

        /* ── Start button ── */

        .start-button {
            position: relative;
            overflow: hidden;
            background: #e2e5ea;
            color: #121316;
            border: none;
            padding: 12px 20px;
            border-radius: var(--radius-pill);
            font-size: var(--font-size-base);
            font-weight: var(--font-weight-semibold);
            cursor: pointer;
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-sm);
            transition:
                background var(--transition),
                opacity var(--transition);
        }

        .start-button .btn-label {
            position: relative;
            z-index: 2;
            display: flex;
            align-items: center;
            gap: var(--space-sm);
        }

        .start-button:hover {
            background: #ffffff;
        }

        .start-button.disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .secondary-btn {
            background: var(--bg-elevated);
            color: var(--text-primary);
            border: 1px solid var(--border-strong);
            padding: 8px 14px;
            border-radius: var(--radius-pill);
            font-size: var(--font-size-xs);
            font-weight: var(--font-weight-medium);
            cursor: pointer;
            transition:
                background var(--transition),
                border-color var(--transition);
        }

        .secondary-btn:hover {
            background: var(--bg-hover);
            border-color: var(--accent);
        }

        .start-button.disabled:hover {
            opacity: 0.5;
        }

        .download-progress-fill {
            position: absolute;
            inset: 0 auto 0 0;
            z-index: 2;
            width: 0;
            background: rgba(17, 17, 17, 0.16);
            transition: width 0.2s ease;
            pointer-events: none;
        }

        .download-progress-fill.indeterminate {
            width: 38%;
            animation: download-progress-slide 1.2s ease-in-out infinite;
        }

        .download-controls {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-md);
            margin-top: var(--space-xs);
            font-size: var(--font-size-xs);
            color: var(--text-muted);
        }

        .download-cancel {
            flex: none;
            padding: 0;
            border: none;
            background: none;
            color: var(--danger, #ef4444);
            font: inherit;
            cursor: pointer;
        }

        .download-cancel:hover {
            text-decoration: underline;
        }

        @keyframes download-progress-slide {
            from {
                transform: translateX(-105%);
            }
            to {
                transform: translateX(270%);
            }
        }

        .shortcut-hint {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            opacity: 0.5;
            font-family: var(--font-mono);
        }

        /* ── Divider ── */

        .divider {
            display: flex;
            align-items: center;
            gap: var(--space-md);
            margin: var(--space-sm) 0;
        }

        .divider-line {
            flex: 1;
            height: 1px;
            background: var(--border);
        }

        .divider-text {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            text-transform: lowercase;
        }

        /* ── Mode switch links ── */

        .mode-links {
            display: flex;
            justify-content: center;
            gap: var(--space-lg);
        }

        .mode-link {
            font-size: var(--font-size-sm);
            color: var(--text-secondary);
            cursor: pointer;
            background: none;
            border: none;
            padding: 0;
            transition: color var(--transition);
        }

        .mode-link:hover {
            color: var(--text-primary);
        }

        /* ── Mode option cards ── */

        .mode-cards {
            display: flex;
            gap: var(--space-sm);
        }

        .mode-card {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 12px 14px;
            border-radius: var(--radius-md);
            border: 1px solid var(--border);
            background: var(--bg-elevated);
            cursor: pointer;
            transition:
                border-color 0.2s,
                background 0.2s;
        }

        .mode-card:hover {
            border-color: var(--text-muted);
            background: var(--bg-hover);
        }

        .mode-card-title {
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-semibold);
            color: var(--text-primary);
        }

        .mode-card-desc {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            line-height: var(--line-height);
        }

        /* ── Title row with help ── */

        .title-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: var(--space-xs);
        }

        .title-row .page-title {
            margin-bottom: 0;
        }

        .help-btn {
            background: none;
            border: none;
            color: var(--text-muted);
            cursor: pointer;
            padding: 4px;
            border-radius: var(--radius-sm);
            transition: color 0.2s;
            display: flex;
            align-items: center;
        }

        .help-btn:hover {
            color: var(--text-secondary);
        }

        .help-btn * {
            pointer-events: none;
        }

        .help-dialog-backdrop {
            position: fixed;
            inset: 0;
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: var(--space-lg);
            background: rgba(0, 0, 0, 0.62);
        }

        .help-dialog {
            width: min(680px, 100%);
            max-height: calc(100vh - 48px);
            display: flex;
            flex-direction: column;
            gap: var(--space-md);
            padding: var(--space-lg);
            overflow: hidden;
            background: var(--bg-surface);
            border: 1px solid var(--border-strong);
            border-radius: var(--radius-lg);
            color: var(--text-primary);
        }

        .help-dialog-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-md);
        }

        .help-dialog-title {
            font-size: var(--font-size-lg);
            font-weight: var(--font-weight-semibold);
        }

        /* ── Help content ── */

        .help-content {
            display: flex;
            flex-direction: column;
            gap: var(--space-md);
            overflow-y: auto;
        }

        .help-section {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .help-section-title {
            font-size: var(--font-size-xs);
            font-weight: var(--font-weight-semibold);
            color: var(--text-primary);
        }

        .help-section-text {
            font-size: var(--font-size-xs);
            color: var(--text-secondary);
            line-height: var(--line-height);
        }

        .help-code {
            font-family: var(--font-mono);
            font-size: 11px;
            background: var(--bg-hover);
            padding: 6px 8px;
            border-radius: var(--radius-sm);
            border: 1px solid var(--border);
            color: var(--text-primary);
            display: block;
        }

        .model-chip {
            font-size: 11px;
            font-family: var(--font-mono);
            padding: 3px 8px;
            border-radius: 6px;
            border: 1px solid var(--border);
            background: var(--bg-elevated);
            color: var(--text-secondary);
            cursor: pointer;
            user-select: none;
            transition:
                background 0.15s,
                border-color 0.15s,
                color 0.15s;
        }

        .model-chip:hover {
            border-color: var(--accent);
            color: var(--text-primary);
            background: rgba(255, 255, 255, 0.08);
        }

        .model-chip.active {
            border-color: var(--accent);
            color: var(--accent);
            font-weight: 600;
        }

        .help-link {
            color: var(--accent);
            cursor: pointer;
            text-decoration: none;
        }

        .help-link:hover {
            text-decoration: underline;
        }

        .help-models {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .help-model {
            font-size: var(--font-size-xs);
            color: var(--text-secondary);
            display: flex;
            justify-content: space-between;
        }

        .help-model-name {
            font-family: var(--font-mono);
            font-size: 11px;
            color: var(--text-primary);
        }

        .help-divider {
            border: none;
            border-top: 1px solid var(--border);
            margin: 0;
        }

        .help-cloud-btn {
            background: #e8e8e8;
            color: #111111;
            border: none;
            padding: 10px var(--space-md);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-sm);
            font-family: var(--font);
            font-weight: var(--font-weight-semibold);
            cursor: pointer;
            width: 100%;
            transition: opacity 0.15s;
        }

        .help-cloud-btn:hover {
            opacity: 0.9;
        }

        .help-warn {
            font-size: var(--font-size-xs);
            color: var(--warning);
            line-height: var(--line-height);
        }
    `;

    static properties = {
        onStart: { type: Function },
        onExternalLink: { type: Function },
        selectedProfile: { type: String },
        onProfileChange: { type: Function },
        isInitializing: { type: Boolean },
        whisperDownloading: { type: Boolean },
        downloadProgress: { type: Object },
        onCancelDownload: { type: Function },
        // Internal state
        _mode: { state: true },
        _token: { state: true },
        _geminiKeys: { state: true },
        _groqKey: { state: true },
        _openaiKey: { state: true },
        _geminiLiveModel: { state: true },
        _groqModel: { state: true },
        _groqImageModel: { state: true },
        _disableGroqThinking: { state: true },
        _openrouterKey: { state: true },
        _openrouterModel: { state: true },
        _openrouterImageModel: { state: true },
        _xaiKey: { state: true },
        _deepseekKey: { state: true },
        _xaiModel: { state: true },
        _deepseekModel: { state: true },
        _aiResponseProvider: { state: true },
        _liveAudioEnabled: { state: true },
        _ledEnabled: { state: true },
        _ledAutoPulseMcq: { state: true },
        _ledStatus: { state: true },
        _tokenError: { state: true },
        _keyError: { state: true },
        _geminiKeyIndex: { state: true },
        _keySwitchToast: { state: true },
        // Local AI state
        _localLlmModel: { state: true },
        _useCustomLocalLlmModel: { state: true },
        _whisperModel: { state: true },
        _showLocalHelp: { state: true },
    };

    constructor() {
        super();
        this.onStart = () => {};
        this.onExternalLink = () => {};
        this.selectedProfile = 'interview';
        this.onProfileChange = () => {};
        this.isInitializing = false;
        this.whisperDownloading = false;
        this.downloadProgress = { active: false, label: '', percentage: null };
        this.onCancelDownload = () => {};

        this._mode = 'byok';
        this._token = '';
        this._geminiKeys = '';
        this._groqKey = '';
        this._openaiKey = '';
        this._geminiLiveModel = 'gemini-3.5-flash-lite';
        this._groqModel = 'qwen/qwen3.6-27b';
        this._groqImageModel = 'qwen/qwen3.6-27b';
        this._disableGroqThinking = true;
        this._openrouterKey = '';
        this._xaiKey = '';
        this._deepseekKey = '';
        this._xaiModel = 'grok-4.3';
        this._deepseekModel = 'deepseek-flash';
        this._aiResponseProvider = 'deepseek';
        this._openrouterModel = 'google/gemma-4-26b-a4b-it:free';
        this._openrouterImageModel = 'openrouter/free';
        this._liveAudioEnabled = false;
        this._ledEnabled = true;
        this._ledAutoPulseMcq = true;
        this._ledStatus = '';
        this._tokenError = false;
        this._keyError = false;
        this._geminiKeyIndex = 0;
        this._keySwitchToast = '';
        this._showLocalHelp = false;
        this._localLlmModel = 'unsloth/Qwen3.5-4B-GGUF:Q4_K_M';
        this._useCustomLocalLlmModel = false;
        this._whisperModel = 'tiny.en';

        this.boundKeydownHandler = this._handleKeydown.bind(this);
    }

    async _loadFromStorage() {
        try {
            this._loadToken = (this._loadToken || 0) + 1;
            const loadToken = this._loadToken;
            const [config, prefs, creds] = await Promise.all([
                cheatingDaddy.storage.getConfig(),
                cheatingDaddy.storage.getPreferences(),
                cheatingDaddy.storage.getCredentials().catch(() => ({})),
            ]);
            // A newer load started, or we were removed from the DOM mid-load: don't
            // clobber current state with this stale result.
            if (loadToken !== this._loadToken || !this.isConnected) return;

            const storedMode = prefs.providerMode || 'byok';
            this._mode = storedMode;

            // Load keys
            this._token = creds.cloudToken || '';
            this._geminiKeyIndex = creds.geminiKeyIndex || 0;
            // Load multi-key: join array into newline-separated string for the textarea
            const storedKeys = await cheatingDaddy.storage.getGeminiApiKeys().catch(() => []);
            const legacyKey = (await cheatingDaddy.storage.getApiKey().catch(() => '')) || '';
            if (storedKeys.length > 0) {
                this._geminiKeys = storedKeys.join('\n');
            } else if (legacyKey) {
                this._geminiKeys = legacyKey;
            } else {
                this._geminiKeys = '';
            }
            this._groqKey = (await cheatingDaddy.storage.getGroqApiKey().catch(() => '')) || '';
            this._openaiKey = creds.openaiKey || '';
            this._geminiLiveModel = config.geminiLiveModel || 'gemini-3.5-flash-lite';
            if (
                !this._geminiLiveModel ||
                this._geminiLiveModel === 'gemini-3.7-flash' ||
                this._geminiLiveModel === 'gemini-3.8-flash' ||
                this._geminiLiveModel.includes('2.0-flash') ||
                this._geminiLiveModel.includes('1.5-flash')
            ) {
                this._geminiLiveModel = 'gemini-3.5-flash-lite';
                await cheatingDaddy.storage.updateConfig('geminiLiveModel', 'gemini-3.5-flash-lite');
            }
            this._groqModel = config.groqModel || 'qwen/qwen3.6-27b';
            this._groqImageModel = config.groqImageModel || 'qwen/qwen3.6-27b';
            this._disableGroqThinking = config.disableGroqThinking === true;
            this._openrouterKey = (await cheatingDaddy.storage.getOpenRouterApiKey().catch(() => '')) || '';
            const directCredentials = await cheatingDaddy.storage.getCredentials();
            this._xaiKey = directCredentials.xaiApiKey || '';
            this._deepseekKey = directCredentials.deepseekApiKey || '';
            this._xaiModel = config.xaiModel || 'grok-4.3';
            this._deepseekModel = config.deepseekModel || 'deepseek-flash';
            this._aiResponseProvider = config.aiResponseProvider || 'deepseek';
            this._openrouterModel = config.openrouterModel || 'google/gemma-4-26b-a4b-it:free';
            this._openrouterImageModel = config.openrouterImageModel || 'openrouter/free';
            this._liveAudioEnabled = prefs.liveAudioEnabled === true;
            this._ledEnabled = config.ledEnabled !== false;
            this._ledAutoPulseMcq = config.ledAutoPulseMcq !== false;

            // Load local AI settings
            this._localLlmModel = prefs.localLlmModel || 'unsloth/Qwen3.5-4B-GGUF:Q4_K_M';
            this._useCustomLocalLlmModel = !LOCAL_LLM_PRESETS.some(preset => preset.value === this._localLlmModel);
            this._whisperModel = prefs.whisperModel || 'tiny.en';

            if (loadToken !== this._loadToken || !this.isConnected) return;
            this.requestUpdate();
        } catch (e) {
            console.error('Error loading MainView storage:', e);
        }
    }

    async _rotateKeyManually() {
        try {
            const keys = this._geminiKeys
                .split(/[\n,;]+/)
                .map(k => k.trim())
                .filter(Boolean);
            if (keys.length === 0) {
                this._keySwitchToast = 'No API keys configured';
            } else if (keys.length === 1) {
                this._keySwitchToast = `Key 1/1 active (...${keys[0].slice(-4)})`;
            } else {
                const rawRes = await cheatingDaddy.storage.rotateGeminiApiKey();
                const nextKey = typeof rawRes === 'object' && rawRes !== null ? rawRes.nextKey : rawRes;
                const creds = await cheatingDaddy.storage.getCredentials().catch(() => ({}));
                this._geminiKeyIndex = creds.geminiKeyIndex || 0;
                const activeKey = (typeof nextKey === 'string' && nextKey) || keys[this._geminiKeyIndex % keys.length] || '';
                const keySnippet = activeKey ? ` (...${activeKey.slice(-4)})` : '';
                this._keySwitchToast = `Switched to Key ${this._geminiKeyIndex + 1}/${keys.length}${keySnippet}`;
            }
            this.requestUpdate();
            setTimeout(() => {
                this._keySwitchToast = '';
                this.requestUpdate();
            }, 3500);
        } catch (err) {
            console.error('Error manually rotating Gemini key:', err);
        }
    }

    connectedCallback() {
        super.connectedCallback();
        document.addEventListener('keydown', this.boundKeydownHandler);
        // Reload persisted settings every time the view is (re)mounted. This view is
        // destroyed and rebuilt on every navigation, so a constructor-only load left
        // the mode toggle and other fields showing stale/default values after you
        // navigated away and came back.
        this._loadFromStorage();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        document.removeEventListener('keydown', this.boundKeydownHandler);
    }

    _handleKeydown(e) {
        if (e.key === 'Escape' && this._showLocalHelp) {
            this._closeLocalHelp();
            return;
        }

        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter';
        const isModifier = isMac ? e.metaKey || e.ctrlKey : e.ctrlKey || e.metaKey;

        if (isModifier && isEnter) {
            e.preventDefault();
            this._handleStart();
        }
    }

    // ── Persistence ──

    async _saveMode(mode) {
        this._mode = mode;
        this._tokenError = false;
        this._keyError = false;
        await cheatingDaddy.storage.updatePreference('providerMode', mode);
        this.requestUpdate();
    }

    async _saveToken(val) {
        this._token = val;
        this._tokenError = false;
        try {
            await cheatingDaddy.storage.setCredentials({ cloudToken: val });
        } catch (e) {}
        this.requestUpdate();
    }

    async _saveGeminiKeys(val) {
        this._geminiKeys = val;
        this._keyError = false;
        // Parse newline/comma/semicolon-separated keys, save as array
        const keys = val
            .split(/[\n,;]+/)
            .map(k => k.trim())
            .filter(k => k);
        await cheatingDaddy.storage.setGeminiApiKeys(keys);
        this.requestUpdate();
    }

    async _saveGroqKey(val) {
        this._groqKey = val;
        await cheatingDaddy.storage.setGroqApiKey(val);
        this.requestUpdate();
    }

    async _saveGeminiLiveModel(val) {
        this._geminiLiveModel = val;
        await cheatingDaddy.storage.updateConfig('geminiLiveModel', val);
        this.requestUpdate();
    }

    async _saveGroqModel(val) {
        this._groqModel = val;
        await cheatingDaddy.storage.updateConfig('groqModel', val);
        this.requestUpdate();
    }

    async _saveGroqImageModel(val) {
        this._groqImageModel = val;
        await cheatingDaddy.storage.updateConfig('groqImageModel', val);
        this.requestUpdate();
    }

    async _saveDisableGroqThinking(disabled) {
        this._disableGroqThinking = disabled;
        await cheatingDaddy.storage.updateConfig('disableGroqThinking', disabled);
        this.requestUpdate();
    }

    async _saveOpenRouterKey(val) {
        this._openrouterKey = val;
        await cheatingDaddy.storage.setOpenRouterApiKey(val);
        this.requestUpdate();
    }

    async _saveOpenRouterModel(val) {
        this._openrouterModel = val;
        await cheatingDaddy.storage.updateConfig('openrouterModel', val);
        this.requestUpdate();
    }

    async _saveOpenRouterImageModel(val) {
        this._openrouterImageModel = val;
        await cheatingDaddy.storage.updateConfig('openrouterImageModel', val);
        this.requestUpdate();
    }

    async _saveLiveAudioEnabled(checked) {
        this._liveAudioEnabled = checked;
        await cheatingDaddy.storage.updatePreference('liveAudioEnabled', checked);
        this.requestUpdate();
    }

    async _saveOpenaiKey(val) {
        this._openaiKey = val;
        try {
            await cheatingDaddy.storage.setCredentials({ openaiKey: val });
        } catch (e) {}
        this.requestUpdate();
    }

    async _saveLocalLlmModel(val) {
        this._localLlmModel = val;
        await cheatingDaddy.storage.updatePreference('localLlmModel', val);
        this.requestUpdate();
    }

    async _selectLocalLlmModel(value) {
        if (value === 'custom') {
            this._useCustomLocalLlmModel = true;
            this.requestUpdate();
            return;
        }

        this._useCustomLocalLlmModel = false;
        await this._saveLocalLlmModel(value);
    }

    async _saveWhisperModel(val) {
        this._whisperModel = val;
        await cheatingDaddy.storage.updatePreference('whisperModel', val);
        this.requestUpdate();
    }

    _handleProfileChange(e) {
        this.onProfileChange(e.target.value);
    }

    _openLocalHelp() {
        this._showLocalHelp = true;
    }

    _closeLocalHelp() {
        this._showLocalHelp = false;
    }

    _handleHelpDialogClick(e) {
        e.stopPropagation();
    }

    // ── Start ──

    _handleStart() {
        if (this.isInitializing || (this.downloadProgress && this.downloadProgress.active)) return;

        if (this._mode === 'byok') {
            const liveAudioOn = this._liveAudioEnabled !== false;
            const hasGemini = Boolean(this._geminiKeys && this._geminiKeys.trim());
            const hasGroq = Boolean(this._groqKey && this._groqKey.trim());
            const hasOpenRouter = Boolean(this._openrouterKey && this._openrouterKey.trim());

            if (liveAudioOn && !hasGemini) {
                this._keyError = true;
                this.requestUpdate();
                return;
            } else if (!liveAudioOn && !hasGemini && !hasGroq && !hasOpenRouter && !this._xaiKey.trim() && !this._deepseekKey.trim()) {
                this._keyError = true;
                this.requestUpdate();
                return;
            }
        } else if (this._mode === 'local') {
            if (!this._localLlmModel || !this._localLlmModel.trim()) {
                return;
            }
        } else if (this._mode === 'cloud') {
            if (!this._token || !this._token.trim()) {
                this._tokenError = true;
                this.requestUpdate();
                return;
            }
        }

        this.onStart();
    }

    triggerApiKeyError() {
        this._keyError = this._mode !== 'local';
        this.requestUpdate();
        setTimeout(() => {
            this._tokenError = false;
            this._keyError = false;
            this.requestUpdate();
        }, 2000);
    }

    // ── Render helpers ──

    _renderStartButton() {
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const isDownloading = this._mode === 'local' && this.downloadProgress.active;
        const percentage = this.downloadProgress.percentage;
        const hasPercentage = Number.isFinite(percentage);

        const cmdIcon = html`<svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            <path
                d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"
            />
        </svg>`;
        const ctrlIcon = html`<svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            <path d="M6 15l6-6 6 6" />
        </svg>`;
        const enterIcon = html`<svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            <path d="M9 10l-5 5 5 5" />
            <path d="M20 4v7a4 4 0 0 1-4 4H4" />
        </svg>`;

        return html`
            <button
                class="start-button ${this.isInitializing || isDownloading ? 'disabled' : ''}"
                ?disabled=${this.isInitializing || isDownloading}
                @click=${() => this._handleStart()}
            >
                ${
                    isDownloading
                        ? html`<span
                              class="download-progress-fill ${hasPercentage ? '' : 'indeterminate'}"
                              style=${hasPercentage ? `width: ${percentage}%` : ''}
                          ></span>`
                        : ''
                }
                <span class="btn-label">
                    ${isDownloading ? (hasPercentage ? `${percentage}%` : 'Preparing...') : 'Start Session'}
                    ${isDownloading ? '' : html`<span class="shortcut-hint">${isMac ? cmdIcon : ctrlIcon}${enterIcon}</span>`}
                </span>
            </button>
            ${
                isDownloading
                    ? html`
                          <div class="download-controls">
                              <span>Downloading: ${this.downloadProgress.label || 'Local AI files'}</span>
                              <button class="download-cancel" @click=${() => this.onCancelDownload()}>Cancel</button>
                          </div>
                      `
                    : ''
            }
        `;
    }

    _renderDivider() {
        return html`
            <div class="divider">
                <div class="divider-line"></div>
                <span class="divider-text">or</span>
                <div class="divider-line"></div>
            </div>
        `;
    }

    // ── Cloud mode ──
    // Cloud UI intentionally disabled. Backend cloud wiring is still present in
    // the codebase, but the renderer no longer exposes this setup path.

    // ── BYOK mode ──

    _renderConfigChevron() {
        return html`
            <svg class="config-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
        `;
    }

    _renderByokMode() {
        return html`
            <details class="config-section">
                <summary class="config-summary"><span class="config-summary-text"><span class="config-summary-title">xAI, DeepSeek & Routing</span><span class="config-summary-description">Direct API keys, text provider priority & Caps Lock LED</span></span>${this._renderConfigChevron()}</summary>
                <div class="config-content">
                    <div class="form-group">
                        <label class="form-label" for="ai-response-provider">Text Response Provider</label>
                        <select
                            id="ai-response-provider"
                            .value=${this._aiResponseProvider}
                            @change=${async e => {
                                this._aiResponseProvider = e.target.value;
                                await cheatingDaddy.storage.updateConfig('aiResponseProvider', this._aiResponseProvider);
                            }}
                        >
                            <option value="auto">Auto (OpenRouter → Groq → xAI → DeepSeek → Gemini)</option>
                            <option value="deepseek">DeepSeek</option>
                            <option value="xai">xAI (Grok)</option>
                            <option value="groq">Groq</option>
                            <option value="openrouter">OpenRouter</option>
                            <option value="gemini">Gemini</option>
                        </select>
                    </div>
                    <div class="form-group"><label class="form-label" for="xai-key">xAI API key</label><input id="xai-key" type="password" autocomplete="off" .value=${this._xaiKey} @input=${async e => { this._xaiKey = e.target.value; await cheatingDaddy.storage.setCredentials({ xaiApiKey: this._xaiKey }); }} /></div>
                    <div class="form-group"><label class="form-label" for="xai-model">xAI model</label><input id="xai-model" .value=${this._xaiModel} @change=${async e => { this._xaiModel = e.target.value; await cheatingDaddy.storage.updateConfig('xaiModel', this._xaiModel); }} /></div>
                    <div class="form-group"><label class="form-label" for="deepseek-key">DeepSeek API key</label><input id="deepseek-key" type="password" placeholder="sk-... (masked)" autocomplete="off" .value=${this._deepseekKey} @input=${async e => { this._deepseekKey = e.target.value; await cheatingDaddy.storage.setCredentials({ deepseekApiKey: this._deepseekKey }); }} /></div>
                    <div class="form-group">
                        <label class="form-label" for="deepseek-model">DeepSeek model</label>
                        <select
                            id="deepseek-model"
                            .value=${this._deepseekModel}
                            @change=${async e => {
                                this._deepseekModel = e.target.value;
                                await cheatingDaddy.storage.updateConfig('deepseekModel', this._deepseekModel);
                            }}
                        >
                            <option value="deepseek-chat">deepseek-chat (DeepSeek-V3)</option>
                            <option value="deepseek-reasoner">deepseek-reasoner (DeepSeek-R1)</option>
                            <option value="deepseek-flash">deepseek-flash</option>
                        </select>
                    </div>
                    <div class="form-hint">DeepSeek handles text responses; screenshots route to vision-capable providers (Gemini, Groq, OpenRouter, xAI).</div>
                </div>
            </details>
            <details class="config-section">
                <summary class="config-summary"><span class="config-summary-text"><span class="config-summary-title">Caps Lock LED</span><span class="config-summary-description">Pulse MCQ answers (A=1, B=2, C=3, D=4) on keyboard LED</span></span>${this._renderConfigChevron()}</summary>
                <div class="config-content">
                    <label class="config-checkbox">
                        <input
                            type="checkbox"
                            .checked=${this._ledEnabled}
                            @change=${async e => {
                                this._ledEnabled = e.target.checked;
                                await cheatingDaddy.storage.updateConfig('ledEnabled', this._ledEnabled);
                            }}
                        />
                        <span class="config-checkbox-text">
                            <span class="config-summary-title">Enable Caps Lock LED signaling</span>
                            <span class="config-summary-description">Works on macOS (Accessibility permission) & Windows; restores initial Caps Lock state</span>
                        </span>
                    </label>
                    <label class="config-checkbox">
                        <input
                            type="checkbox"
                            .checked=${this._ledAutoPulseMcq}
                            @change=${async e => {
                                this._ledAutoPulseMcq = e.target.checked;
                                await cheatingDaddy.storage.updateConfig('ledAutoPulseMcq', this._ledAutoPulseMcq);
                            }}
                        />
                        <span class="config-checkbox-text">
                            <span class="config-summary-title">Auto-pulse on MCQ answers</span>
                            <span class="config-summary-description">Also available anytime via ${cheatingDaddy.isMacOS ? 'Cmd+Shift+L' : 'Ctrl+Shift+L'}</span>
                        </span>
                    </label>
                    <div style="display:flex; align-items:center; gap:10px; margin-top:8px;">
                        <button
                            type="button"
                            class="secondary-btn"
                            @click=${async () => {
                                this._ledStatus = 'Pulsing...';
                                const res = await cheatingDaddy.testCapsLed();
                                this._ledStatus = res?.success ? 'Ready pulse sent' : res?.error || 'LED test failed';
                            }}
                        >
                            Test Caps Lock LED
                        </button>
                        ${this._ledStatus ? html`<span class="form-hint">${this._ledStatus}</span>` : ''}
                    </div>
                </div>
            </details>
            <details class="config-section">
                <summary class="config-summary">
                    <span class="config-summary-text">
                        <span class="config-summary-title">Transcription</span>
                        <span class="config-summary-description">Gemini Live connection</span>
                    </span>
                    ${this._renderConfigChevron()}
                </summary>
                <div class="config-content">
                    <div class="form-group">
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                            <label class="form-label" style="margin-bottom: 0;">
                                Gemini API
                                Key${this._geminiKeys.trim() ? html` <span style="opacity:0.5">(${this._geminiKeys.split(/[\n,]+/).filter(k => k.trim()).length} key${this._geminiKeys.split(/[\n,]+/).filter(k => k.trim()).length !== 1 ? 's' : ''}${this._geminiKeys.split(/[\n,]+/).filter(k => k.trim()).length > 1 ? `, active: #${(this._geminiKeyIndex % this._geminiKeys.split(/[\n,]+/).filter(k => k.trim()).length) + 1}` : ''})</span>` : ''}
                            </label>
                            ${
                                this._geminiKeys.split(/[\n,]+/).filter(k => k.trim()).length > 0
                                    ? html`
                                          <button
                                              class="mode-link"
                                              style="font-size: 11px; color: var(--accent); white-space: nowrap; cursor: pointer;"
                                              @click=${this._rotateKeyManually}
                                              title="Switch to next Gemini API key"
                                          >
                                              🔄 Switch Key
                                          </button>
                                      `
                                    : ''
                            }
                        </div>
                        ${
                            this._keySwitchToast
                                ? html`<div style="font-size: 11px; color: var(--accent); font-family: var(--font-mono);">
                                      ${this._keySwitchToast}
                                  </div>`
                                : ''
                        }
                        <textarea
                            rows="3"
                            placeholder="Paste one or more keys, one per line"
                            .value=${this._geminiKeys}
                            @input=${e => this._saveGeminiKeys(e.target.value)}
                            class=${this._keyError ? 'error' : ''}
                            style="font-family:var(--font-mono);font-size:var(--font-size-xs);resize:vertical;min-height:42px"
                        ></textarea>
                        <div class="form-hint">
                            <span class="link" @click=${() => this.onExternalLink('https://aistudio.google.com/apikey')}>Get Gemini key</span>
                            · Add multiple keys to auto-rotate or switch manually
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Gemini text and image model</label>
                        <div class="form-hint">Live audio uses a compatible Live model separately.</div>
                        <div style="display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap;">
                            <span
                                class="model-chip ${this._geminiLiveModel === 'gemini-3.5-flash-lite' ? 'active' : ''}"
                                @click=${() => this._saveGeminiLiveModel('gemini-3.5-flash-lite')}
                                >gemini-3.5-flash-lite (Ultra Fast · 30 RPM)</span
                            >
                            <span
                                class="model-chip ${this._geminiLiveModel === 'gemini-2.5-flash' ? 'active' : ''}"
                                @click=${() => this._saveGeminiLiveModel('gemini-2.5-flash')}
                                >gemini-2.5-flash</span
                            >
                            <span
                                class="model-chip ${this._geminiLiveModel === 'gemini-3.5-flash' ? 'active' : ''}"
                                @click=${() => this._saveGeminiLiveModel('gemini-3.5-flash')}
                                >gemini-3.5-flash</span
                            >
                            <span
                                class="model-chip ${this._geminiLiveModel === 'gemini-3-flash-preview' ? 'active' : ''}"
                                @click=${() => this._saveGeminiLiveModel('gemini-3-flash-preview')}
                                >gemini-3-flash-preview</span
                            >
                        </div>
                        <input type="text" .value=${this._geminiLiveModel} @input=${e => this._saveGeminiLiveModel(e.target.value)} />
                    </div>
                </div>
            </details>

            <details class="config-section">
                <summary class="config-summary">
                    <span class="config-summary-text">
                        <span class="config-summary-title">AI responses</span>
                        <span class="config-summary-description">Groq key and response model</span>
                    </span>
                    ${this._renderConfigChevron()}
                </summary>
                <div class="config-content">
                    <div class="form-group">
                        <label class="form-label">Groq API Key</label>
                        <input type="password" placeholder="Optional" .value=${this._groqKey} @input=${e => this._saveGroqKey(e.target.value)} />
                        <div class="form-hint">
                            <span class="link" @click=${() => this.onExternalLink('https://console.groq.com/keys')}>Get Groq key</span>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Groq Model</label>
                        <input type="text" .value=${this._groqModel} @input=${e => this._saveGroqModel(e.target.value)} />
                    </div>

                    <div class="form-group">
                        <label class="form-label">Groq Image Model</label>
                        <input type="text" .value=${this._groqImageModel} @input=${e => this._saveGroqImageModel(e.target.value)} />
                    </div>

                    <label class="config-checkbox">
                        <input
                            type="checkbox"
                            .checked=${this._disableGroqThinking}
                            @change=${e => this._saveDisableGroqThinking(e.target.checked)}
                        />
                        <span class="config-checkbox-text">
                            <span class="config-summary-title">Disable thinking</span>
                            <span class="config-summary-description">Faster responses with less internal reasoning</span>
                        </span>
                    </label>

                    <div class="config-note">
                        If the Groq API key is empty, Gemini Live is used for answers instead. Its answer quality may be lower.
                    </div>
                </div>
            </details>

            <details class="config-section">
                <summary class="config-summary">
                    <span class="config-summary-text">
                        <span class="config-summary-title">OpenRouter</span>
                        <span class="config-summary-description">OpenRouter key and models (text + vision)</span>
                    </span>
                    ${this._renderConfigChevron()}
                </summary>
                <div class="config-content">
                    <div class="form-group">
                        <label class="form-label">OpenRouter API Key</label>
                        <input
                            type="password"
                            placeholder="Optional"
                            .value=${this._openrouterKey}
                            @input=${e => this._saveOpenRouterKey(e.target.value)}
                        />
                        <div class="form-hint">
                            <span class="link" @click=${() => this.onExternalLink('https://openrouter.ai/keys')}>Get OpenRouter key</span>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Text Model</label>
                        <input type="text" .value=${this._openrouterModel} @input=${e => this._saveOpenRouterModel(e.target.value)} />
                    </div>

                    <div class="form-group">
                        <label class="form-label">Image Model</label>
                        <input type="text" .value=${this._openrouterImageModel} @input=${e => this._saveOpenRouterImageModel(e.target.value)} />
                    </div>

                    <label class="config-checkbox">
                        <input type="checkbox" .checked=${this._liveAudioEnabled} @change=${e => this._saveLiveAudioEnabled(e.target.checked)} />
                        <span class="config-checkbox-text">
                            <span class="config-summary-title">Live audio (Gemini)</span>
                            <span class="config-summary-description"
                                >Use the Gemini live audio session (off = screen text is extracted and answered by the text model)</span
                            >
                        </span>
                    </label>
                </div>
            </details>

            ${this._renderStartButton()} ${this._renderDivider()}

            <!-- Cloud promo intentionally removed from the active UI. -->

            <div class="mode-links">
                <button class="mode-link" @click=${() => this._saveMode('local')}>Use local AI</button>
            </div>
        `;
    }

    // ── Local AI mode ──

    _renderLocalMode() {
        return html`
            <details class="config-section">
                <summary class="config-summary">
                    <span class="config-summary-text">
                        <span class="config-summary-title">Language model</span>
                        <span class="config-summary-description">Local GGUF model</span>
                    </span>
                    ${this._renderConfigChevron()}
                </summary>
                <div class="config-content">
                    <div class="form-group">
                        <label class="form-label">Model</label>
                        <select
                            .value=${this._useCustomLocalLlmModel ? 'custom' : this._localLlmModel}
                            @change=${event => this._selectLocalLlmModel(event.target.value)}
                        >
                            ${LOCAL_LLM_PRESETS.map(preset => html`<option value=${preset.value}>${preset.label}</option>`)}
                            <option value="custom">Custom Hugging Face model or local GGUF…</option>
                        </select>
                        ${
                            this._useCustomLocalLlmModel
                                ? html`
                                      <input
                                          type="text"
                                          placeholder="owner/repository:quant or /absolute/model.gguf"
                                          .value=${this._localLlmModel}
                                          @input=${event => this._saveLocalLlmModel(event.target.value)}
                                      />
                                  `
                                : ''
                        }
                        <div class="form-hint">Sizes include the vision model. Q4 uses less memory; Q8 preserves more quality.</div>
                    </div>
                </div>
            </details>

            <details class="config-section">
                <summary class="config-summary">
                    <span class="config-summary-text">
                        <span class="config-summary-title">Transcription</span>
                        <span class="config-summary-description">Whisper speech-to-text model</span>
                    </span>
                    ${this._renderConfigChevron()}
                </summary>
                <div class="config-content">
                    <div class="form-group">
                        <div class="whisper-label-row">
                            <label class="form-label">Whisper Model</label>
                            ${this.whisperDownloading ? html`<div class="whisper-spinner"></div>` : ''}
                        </div>
                        <select .value=${this._whisperModel} @change=${e => this._saveWhisperModel(e.target.value)}>
                            <option value="tiny.en" ?selected=${this._whisperModel === 'tiny.en'}>Tiny English (75 MB, fastest)</option>
                            <option value="base.en" ?selected=${this._whisperModel === 'base.en'}>Base English (142 MB)</option>
                            <option value="small.en" ?selected=${this._whisperModel === 'small.en'}>Small English (466 MB, most accurate)</option>
                        </select>
                        <div class="form-hint">${this.whisperDownloading ? 'Downloading model...' : 'Downloaded automatically on first use'}</div>
                    </div>
                </div>
            </details>

            ${this._renderStartButton()} ${this._renderDivider()}

            <!-- Cloud promo intentionally removed from the active UI. -->

            <div class="mode-links">
                <button class="mode-link" @click=${() => this._saveMode('byok')}>Use own API keys</button>
            </div>
        `;
    }

    // ── Main render ──

    render() {
        const helpIcon = html`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0m9 5v.01" />
                <path d="M12 13.5a1.5 1.5 0 0 1 1-1.5a2.6 2.6 0 1 0-3-4" />
            </g>
        </svg>`;
        const closeIcon = html`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 6L6 18M6 6l12 12" />
        </svg>`;

        return html`
            <div class="form-wrapper">
                ${
                    this._mode === 'local'
                        ? html`
                              <div class="title-row">
                                  <div class="page-title">HONEST <span class="mode-suffix">Local AI</span></div>
                                  <button class="help-btn" @click=${this._openLocalHelp} aria-label="Open Local AI help">${helpIcon}</button>
                              </div>
                          `
                        : html` <div class="page-title">${html`HONEST <span class="mode-suffix">BYOK</span>`}</div> `
                }
                <div class="page-subtitle">${this._mode === 'byok' ? 'Bring your own API keys' : 'Run models locally on your machine'}</div>

                <!-- Cloud mode render branch intentionally disabled. -->
                ${this._mode === 'byok' ? this._renderByokMode() : ''} ${this._mode === 'local' ? this._renderLocalMode() : ''}
            </div>
            ${this._mode === 'local' && this._showLocalHelp ? this._renderLocalHelp(closeIcon) : ''}
        `;
    }

    _renderLocalHelp(closeIcon) {
        return html`
            <div class="help-dialog-backdrop" @click=${this._closeLocalHelp}>
                <section class="help-dialog" role="dialog" aria-modal="true" aria-labelledby="local-help-title" @click=${this._handleHelpDialogClick}>
                    <div class="help-dialog-header">
                        <div id="local-help-title" class="help-dialog-title">Local AI setup</div>
                        <button class="help-btn" @click=${this._closeLocalHelp} aria-label="Close Local AI help">${closeIcon}</button>
                    </div>

                    <div class="help-content">
                        <div class="help-section">
                            <div class="help-section-title">Native local AI</div>
                            <div class="help-section-text">
                                HONEST runs llama.cpp and whisper.cpp directly. Everything stays on your computer — no external AI service or Ollama
                                installation is required.
                            </div>
                        </div>

                        <div class="help-section">
                            <div class="help-section-title">Automatic setup</div>
                            <div class="help-section-text">
                                The correct native runners, selected Whisper model, and language model are downloaded and checksum-verified on first
                                use. They are stored in the HONEST config directory.
                            </div>
                        </div>

                        <div class="help-section">
                            <div class="help-section-title">Default model</div>
                            <div class="help-models">
                                <div class="help-model">
                                    <span class="help-model-name">Qwen3.5 4B Q4_K_M</span><span>About 2.7 GB — balanced local quality and speed</span>
                                </div>
                            </div>
                        </div>

                        <div class="help-section">
                            <div class="help-section-title">Whisper</div>
                            <div class="help-section-text">
                                The selected whisper.cpp model is downloaded automatically once and kept in the config directory.
                            </div>
                        </div>

                        <hr class="help-divider" />

                        <div class="help-section">
                            <div class="help-section-title">Computer hanging or slow?</div>
                            <div class="help-section-text">
                                Running models locally uses a lot of RAM and CPU. If your computer slows down or freezes, it's likely the LLM. Switch
                                back to BYOK mode if you want to use a hosted provider instead.
                            </div>
                        </div>

                        <button
                            class="help-cloud-btn"
                            @click=${() => {
                                this._closeLocalHelp();
                                this._saveMode('byok');
                            }}
                        >
                            Switch to BYOK
                        </button>
                    </div>
                </section>
            </div>
        `;
    }
}

customElements.define('main-view', MainView);
