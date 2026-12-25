import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

const SETTINGS_SECTIONS = [
    { id: 'general', label: 'General', subtitle: 'Audio capture, screenshot quality, and speech recognition language.' },
    { id: 'apikeys', label: 'API Keys', subtitle: 'Provider routing, personal API keys, and live Gemini audio.' },
    { id: 'appearance', label: 'Appearance', subtitle: 'Theme palette, overlay transparency, and response typography.' },
    { id: 'teleprompter', label: 'Teleprompter', subtitle: 'Right-to-left stage behavior, scroll pace, and reading size.' },
    { id: 'autowrite', label: 'Auto-Write', subtitle: 'Simulated typing cadence, content filtering, and launch delay.' },
    { id: 'hardware', label: 'Caps Lock LED', subtitle: 'Discreet keyboard LED signaling for MCQ answers.' },
    { id: 'shortcuts', label: 'Shortcuts', subtitle: 'Global hotkeys for stealth control, capture, and navigation.' },
    { id: 'privacy', label: 'Privacy & Data', subtitle: 'Reset preferences to defaults or wipe local storage.' },
    { id: 'updates', label: 'App Updates', subtitle: 'Check your installed version and download the latest HONEST release.' },
];

export class CustomizeView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            :host {
                display: block;
                height: 100%;
                --hairline: rgba(255, 255, 255, 0.08);
                --hairline-hover: rgba(255, 255, 255, 0.16);
                --surface-subtle: rgba(255, 255, 255, 0.035);
            }

            .settings-shell {
                height: 100%;
                overflow-y: auto;
                background: var(--bg-app);
                padding: 28px 28px 44px;
            }

            .settings-container {
                width: 100%;
                max-width: 840px;
                margin: 0 auto;
                display: grid;
                grid-template-columns: 176px minmax(0, 1fr);
                gap: 32px;
                align-items: start;
            }

            /* ── Left Category Rail ── */

            .settings-rail {
                position: sticky;
                top: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            .rail-heading {
                font-size: 11px;
                font-weight: 600;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                color: var(--text-muted);
                padding: 2px 12px 10px;
            }

            .rail-item {
                display: flex;
                align-items: center;
                gap: 10px;
                width: 100%;
                padding: 9px 12px;
                border: none;
                border-radius: 9px;
                background: transparent;
                color: var(--text-secondary);
                font-size: 13px;
                font-weight: 500;
                letter-spacing: -0.01em;
                text-align: left;
                cursor: pointer;
                transition:
                    background 160ms cubic-bezier(0.16, 1, 0.3, 1),
                    color 160ms cubic-bezier(0.16, 1, 0.3, 1),
                    transform 120ms ease;
            }

            .rail-item svg {
                width: 15px;
                height: 15px;
                flex-shrink: 0;
                opacity: 0.68;
                transition: opacity 160ms ease;
            }

            .rail-item:hover {
                background: var(--surface-subtle);
                color: var(--text-primary);
            }

            .rail-item:hover svg {
                opacity: 0.95;
            }

            .rail-item:active {
                transform: scale(0.985);
            }

            .rail-item.active {
                background: var(--bg-elevated);
                color: var(--text-primary);
                box-shadow: inset 0 0 0 1px var(--hairline);
            }

            .rail-item.active svg {
                opacity: 1;
            }

            /* ── Right Content Column ── */

            .settings-main {
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 18px;
            }

            .section-header {
                display: flex;
                flex-direction: column;
                gap: 5px;
                padding-bottom: 4px;
            }

            .section-title {
                font-size: 20px;
                font-weight: 600;
                letter-spacing: -0.025em;
                line-height: 1.25;
                color: var(--text-primary);
            }

            .section-subtitle {
                font-size: 13px;
                color: var(--text-secondary);
                line-height: 1.5;
            }

            /* ── Card & Unified Setting Rows ── */

            .settings-card {
                background: var(--bg-surface);
                border: 1px solid var(--hairline);
                border-radius: 12px;
                overflow: hidden;
            }

            .settings-card.danger-card {
                border-color: rgba(239, 68, 68, 0.25);
            }

            .setting-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 24px;
                padding: 16px 20px;
                border-bottom: 1px solid var(--hairline);
            }

            .setting-row:last-child {
                border-bottom: none;
            }

            .setting-row.with-preview {
                flex-direction: column;
                align-items: stretch;
                gap: 14px;
            }

            .setting-row-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 24px;
            }

            .setting-info {
                display: flex;
                flex-direction: column;
                gap: 3px;
                min-width: 0;
                flex: 1;
            }

            .setting-label {
                font-size: 13.5px;
                font-weight: 500;
                letter-spacing: -0.01em;
                color: var(--text-primary);
                line-height: 1.35;
            }

            .setting-desc {
                font-size: 12px;
                color: var(--text-muted);
                line-height: 1.45;
            }

            .setting-control {
                flex-shrink: 0;
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 10px;
            }

            /* ── Selects & Status Pill ── */

            .minimal-select {
                width: 216px;
                appearance: none;
                -webkit-appearance: none;
                background-color: var(--bg-elevated);
                background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%238b919c' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
                background-position: right 10px center;
                background-repeat: no-repeat;
                background-size: 14px;
                color: var(--text-primary);
                border: 1px solid var(--hairline);
                border-radius: 8px;
                padding: 8px 32px 8px 12px;
                font-size: 12.5px;
                font-weight: 500;
                letter-spacing: -0.005em;
                cursor: pointer;
                transition:
                    border-color 160ms ease,
                    background-color 160ms ease;
            }

            .minimal-select:hover {
                border-color: var(--hairline-hover);
            }

            .minimal-select:focus {
                outline: none;
                border-color: var(--text-primary);
            }

            .minimal-input,
            .minimal-textarea {
                width: 240px;
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--hairline);
                border-radius: 8px;
                padding: 8px 12px;
                font-size: 12.5px;
                font-family: var(--font-mono);
                cursor: text;
                user-select: text;
                transition:
                    border-color 160ms ease,
                    background 160ms ease;
            }

            .minimal-input::placeholder,
            .minimal-textarea::placeholder {
                color: var(--text-muted);
                font-family: var(--font);
            }

            .minimal-input:hover,
            .minimal-textarea:hover {
                border-color: var(--hairline-hover);
            }

            .minimal-input:focus,
            .minimal-textarea:focus {
                outline: none;
                border-color: var(--text-primary);
                background: var(--bg-app);
            }

            .minimal-textarea {
                width: 100%;
                min-height: 68px;
                resize: vertical;
                line-height: 1.45;
            }

            .inline-link {
                color: var(--text-secondary);
                text-decoration: underline;
                text-underline-offset: 2px;
                cursor: pointer;
                transition: color 140ms ease;
            }

            .inline-link:hover {
                color: var(--text-primary);
            }

            .status-pill {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 6px 12px;
                border-radius: 9999px;
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                color: var(--text-primary);
                font-size: 12px;
                font-weight: 500;
            }

            .status-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: var(--success);
            }

            /* ── Segmented Control ── */

            .segmented {
                display: inline-flex;
                align-items: center;
                padding: 3px;
                border-radius: 9px;
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                gap: 2px;
            }

            .seg-btn {
                border: none;
                background: transparent;
                color: var(--text-secondary);
                font-size: 12px;
                font-weight: 500;
                padding: 5px 12px;
                border-radius: 6px;
                cursor: pointer;
                transition:
                    background 160ms cubic-bezier(0.16, 1, 0.3, 1),
                    color 160ms ease,
                    transform 120ms ease;
            }

            .seg-btn:hover:not(.active) {
                color: var(--text-primary);
            }

            .seg-btn:active {
                transform: scale(0.97);
            }

            .seg-btn.active {
                background: var(--bg-surface);
                color: var(--text-primary);
                box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), inset 0 0 0 1px var(--hairline);
            }

            /* ── Pill Toggle Switch ── */

            .switch-btn {
                position: relative;
                width: 40px;
                height: 22px;
                padding: 0;
                border-radius: 9999px;
                border: 1px solid var(--hairline);
                background: var(--bg-elevated);
                cursor: pointer;
                transition:
                    background 180ms cubic-bezier(0.16, 1, 0.3, 1),
                    border-color 180ms ease;
            }

            .switch-btn[aria-checked='true'] {
                background: var(--text-primary);
                border-color: var(--text-primary);
            }

            .switch-thumb {
                position: absolute;
                top: 2px;
                left: 2px;
                width: 16px;
                height: 16px;
                border-radius: 50%;
                background: var(--text-secondary);
                transition:
                    transform 180ms cubic-bezier(0.16, 1, 0.3, 1),
                    background 180ms ease;
            }

            .switch-btn[aria-checked='true'] .switch-thumb {
                transform: translateX(18px);
                background: var(--bg-app);
            }

            /* ── Precision Aligned Slider Bar ── */

            .slider-control-group {
                display: flex;
                align-items: center;
                gap: 12px;
                width: 248px;
            }

            .slider-track-wrap {
                position: relative;
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 5px;
            }

            .slider-input {
                -webkit-appearance: none;
                appearance: none;
                width: 100%;
                height: 6px;
                border-radius: 9999px;
                background: linear-gradient(
                    to right,
                    var(--text-primary) 0%,
                    var(--text-primary) var(--pct, 50%),
                    rgba(255, 255, 255, 0.1) var(--pct, 50%),
                    rgba(255, 255, 255, 0.1) 100%
                );
                box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
                outline: none;
                cursor: pointer;
                margin: 0;
            }

            .slider-input::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                width: 15px;
                height: 15px;
                border-radius: 50%;
                background: var(--text-primary);
                border: 2px solid var(--bg-surface);
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.18);
                cursor: pointer;
                transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1);
            }

            .slider-input::-webkit-slider-thumb:hover {
                transform: scale(1.15);
            }

            .slider-input::-webkit-slider-thumb:active {
                transform: scale(1.05);
            }

            .slider-scale {
                display: flex;
                justify-content: space-between;
                font-size: 10px;
                font-family: var(--font-mono);
                color: var(--text-muted);
                opacity: 0.75;
                line-height: 1;
            }

            .slider-badge {
                width: 54px;
                text-align: center;
                font-family: var(--font-mono);
                font-variant-numeric: tabular-nums;
                font-size: 12px;
                font-weight: 500;
                color: var(--text-primary);
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                border-radius: 7px;
                padding: 5px 6px;
                flex-shrink: 0;
            }

            /* ── Live Typography & Teleprompter Preview ── */

            .preview-strip {
                padding: 13px 16px;
                border-radius: 9px;
                background: var(--bg-app);
                border: 1px solid var(--hairline);
                color: var(--text-primary);
                line-height: 1.45;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
                letter-spacing: -0.01em;
            }

            /* ── Shortcuts Toolbar & Recorder ── */

            .shortcuts-toolbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }

            .search-input {
                flex: 1;
                max-width: 280px;
                background: var(--bg-surface);
                color: var(--text-primary);
                border: 1px solid var(--hairline);
                border-radius: 8px;
                padding: 8px 12px;
                font-size: 12.5px;
                cursor: text;
                user-select: text;
                transition: border-color 160ms ease;
            }

            .search-input::placeholder {
                color: var(--text-muted);
            }

            .search-input:focus {
                outline: none;
                border-color: var(--text-primary);
            }

            .ghost-btn {
                background: var(--bg-surface);
                color: var(--text-secondary);
                border: 1px solid var(--hairline);
                border-radius: 8px;
                padding: 7px 13px;
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition:
                    background 160ms ease,
                    color 160ms ease,
                    border-color 160ms ease,
                    transform 120ms ease;
            }

            .ghost-btn:hover {
                background: var(--bg-elevated);
                color: var(--text-primary);
                border-color: var(--hairline-hover);
            }

            .ghost-btn:active {
                transform: scale(0.98);
            }

            .keybind-input {
                width: 164px;
                text-align: center;
                font-family: var(--font-mono);
                font-size: 11.5px;
                font-weight: 500;
                color: var(--text-primary);
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                border-radius: 7px;
                padding: 6px 10px;
                cursor: pointer;
                transition:
                    border-color 160ms ease,
                    background 160ms ease;
            }

            .keybind-input:hover {
                border-color: var(--hairline-hover);
            }

            .keybind-input:focus {
                outline: none;
                border-color: var(--text-primary);
                background: var(--bg-app);
            }

            /* ── Danger Zone & Status ── */

            .danger-button {
                border: 1px solid #dc2626;
                color: #ffffff;
                background: #ef4444;
                border-radius: 8px;
                padding: 8px 15px;
                font-size: 12.5px;
                font-weight: 600;
                cursor: pointer;
                transition:
                    background 160ms ease,
                    border-color 160ms ease,
                    transform 120ms ease;
            }

            .danger-button:hover:not(:disabled) {
                background: #dc2626;
                border-color: #b91c1c;
            }

            .danger-button:active:not(:disabled) {
                transform: scale(0.98);
            }

            .danger-button:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .status-banner {
                padding: 11px 14px;
                border-radius: 9px;
                font-size: 12.5px;
                border: 1px solid var(--hairline);
                background: var(--bg-surface);
            }

            .status-banner.success {
                border-color: rgba(34, 197, 94, 0.35);
                color: var(--success);
            }

            .status-banner.error {
                border-color: rgba(239, 68, 68, 0.35);
                color: var(--danger);
            }

            /* ── Responsive Compact Mode (< 660px) ── */

            @media (max-width: 660px) {
                .settings-shell {
                    padding: 16px 16px 32px;
                }

                .settings-container {
                    grid-template-columns: 1fr;
                    gap: 18px;
                }

                .settings-rail {
                    position: static;
                    flex-direction: row;
                    overflow-x: auto;
                    gap: 4px;
                    padding-bottom: 4px;
                }

                .rail-heading {
                    display: none;
                }

                .rail-item {
                    width: auto;
                    white-space: nowrap;
                    padding: 7px 11px;
                }

                .setting-row,
                .setting-row-top {
                    flex-direction: column;
                    align-items: stretch;
                    gap: 12px;
                }

                .setting-control {
                    justify-content: flex-start;
                }

                .minimal-select,
                .slider-control-group {
                    width: 100%;
                }
            }
        `,
    ];

    static properties = {
        selectedProfile: { type: String },
        selectedLanguage: { type: String },
        selectedImageQuality: { type: String },
        layoutMode: { type: String },
        keybinds: { type: Object },
        googleSearchEnabled: { type: Boolean },
        backgroundTransparency: { type: Number },
        fontSize: { type: Number },
        theme: { type: String },
        audioMode: { type: String },
        customPrompt: { type: String },
        autoWriteMode: { type: String },
        autoWriteSpeed: { type: String },
        autoWriteTarget: { type: String },
        autoWriteDelay: { type: Number },
        teleprompterAutoInterview: { type: Boolean },
        teleprompterSpeed: { type: Number },
        teleprompterFontSize: { type: Number },
        onProfileChange: { type: Function },
        onLanguageChange: { type: Function },
        onImageQualityChange: { type: Function },
        onLayoutModeChange: { type: Function },
        isClearing: { type: Boolean },
        isRestoring: { type: Boolean },
        clearStatusMessage: { type: String },
        clearStatusType: { type: String },
        activeSection: { type: String, state: true },
        shortcutFilter: { type: String, state: true },
        aiResponseProvider: { type: String, state: true },
        deepseekKey: { type: String, state: true },
        geminiKeys: { type: String, state: true },
        groqKey: { type: String, state: true },
        openrouterKey: { type: String, state: true },
        xaiKey: { type: String, state: true },
        liveAudioEnabled: { type: Boolean, state: true },
        ledEnabled: { type: Boolean, state: true },
        ledAutoPulseMcq: { type: Boolean, state: true },
        ledStatus: { type: String, state: true },
        _appVersion: { state: true },
        _updateStatus: { state: true },
        _isUpdating: { state: true },
    };

    constructor() {
        super();
        this.selectedProfile = 'interview';
        this.selectedLanguage = 'en-US';
        this.selectedImageQuality = 'medium';
        this.layoutMode = 'normal';
        this.keybinds = this.getDefaultKeybinds();
        this.onProfileChange = () => {};
        this.onLanguageChange = () => {};
        this.onImageQualityChange = () => {};
        this.onLayoutModeChange = () => {};
        this.googleSearchEnabled = true;
        this.isClearing = false;
        this.isRestoring = false;
        this.clearStatusMessage = '';
        this.clearStatusType = '';
        this.backgroundTransparency = 0.8;
        this.fontSize = 20;
        this.audioMode = 'speaker_only';
        this.customPrompt = '';
        this.theme = 'dark';
        this.autoWriteMode = 'type';
        this.autoWriteSpeed = '150wpm';
        this.autoWriteTarget = 'auto';
        this.autoWriteDelay = 500;
        this.teleprompterAutoInterview = true;
        this.teleprompterSpeed = 1.5;
        this.teleprompterFontSize = 28;
        this.activeSection = 'general';
        this.shortcutFilter = '';
        this.aiResponseProvider = 'deepseek';
        this.deepseekKey = '';
        this.geminiKeys = '';
        this.groqKey = '';
        this.openrouterKey = '';
        this.xaiKey = '';
        this.liveAudioEnabled = false;
        this.ledEnabled = true;
        this.ledAutoPulseMcq = true;
        this.ledStatus = '';
        this._appVersion = '';
        this._updateStatus = '';
        this._isUpdating = false;
        this._unsubUpdater = null;
    }

    _getIpc() {
        return window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer || null;
    }

    connectedCallback() {
        super.connectedCallback();
        this._loadFromStorage();
        honest.getVersion().then(v => {
            this._appVersion = v || '';
            this.requestUpdate();
        }).catch(() => {});
        if (honest.onUpdateStatus) {
            this._unsubUpdater = honest.onUpdateStatus(status => {
                if (!status) return;
                this._updateStatus = status.message || '';
                this._isUpdating = status.state === 'downloading' || status.state === 'installing' || status.state === 'checking';
                this.requestUpdate();
            });
        }
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        if (this._unsubUpdater) {
            this._unsubUpdater();
            this._unsubUpdater = null;
        }
    }

    async _handleDownloadUpdate() {
        if (this._isUpdating) return;
        this._isUpdating = true;
        this._updateStatus = 'Checking for updates...';
        this.requestUpdate();
        try {
            const res = await honest.installUpdate();
            if (res && res.upToDate) {
                this._updateStatus = `Up to date (v${res.latestVersion})`;
                this._isUpdating = false;
            } else if (res && !res.success && res.error) {
                this._updateStatus = `Update failed: ${res.error}`;
                this._isUpdating = false;
            }
        } catch (err) {
            this._updateStatus = `Update failed: ${err.message}`;
            this._isUpdating = false;
        }
        this.requestUpdate();
    }

    getThemes() {
        return honest.theme.getAll();
    }

    async _loadFromStorage() {
        try {
            const [prefs, keybinds, config, creds, storedGeminiKeys, legacyGeminiKey, groqKey, openrouterKey] = await Promise.all([
                honest.storage.getPreferences(),
                honest.storage.getKeybinds(),
                honest.storage.getConfig(),
                honest.storage.getCredentials().catch(() => ({})),
                honest.storage.getGeminiApiKeys().catch(() => []),
                honest.storage.getApiKey().catch(() => ''),
                honest.storage.getGroqApiKey().catch(() => ''),
                honest.storage.getOpenRouterApiKey().catch(() => ''),
            ]);
            if (!this.isConnected) return;
            this.teleprompterAutoInterview = config?.teleprompterAutoInterview !== false;
            this.teleprompterSpeed = Number(config?.teleprompterSpeed) || 1.5;
            this.teleprompterFontSize = Number(config?.teleprompterFontSize) || 28;
            this.aiResponseProvider = config?.aiResponseProvider || 'deepseek';
            this.ledEnabled = config?.ledEnabled !== false;
            this.ledAutoPulseMcq = config?.ledAutoPulseMcq !== false;
            this.deepseekKey = creds?.deepseekApiKey || '';
            this.xaiKey = creds?.xaiApiKey || '';
            this.geminiKeys = storedGeminiKeys.length > 0 ? storedGeminiKeys.join('\n') : legacyGeminiKey || '';
            this.groqKey = groqKey || '';
            this.openrouterKey = openrouterKey || '';
            this.liveAudioEnabled = prefs.liveAudioEnabled === true;
            this.googleSearchEnabled = prefs.googleSearchEnabled ?? true;
            this.backgroundTransparency = prefs.backgroundTransparency ?? 0.8;
            this.fontSize = prefs.fontSize ?? 20;
            this.audioMode = 'speaker_only';
            if (prefs.audioMode !== 'speaker_only') {
                await honest.storage.updatePreference('audioMode', 'speaker_only');
            }
            this.customPrompt = prefs.customPrompt ?? '';
            this.theme = prefs.theme ?? 'dark';
            this.autoWriteMode = prefs.autoWriteMode ?? 'type';
            this.autoWriteSpeed = prefs.autoWriteSpeed ?? '150wpm';
            this.autoWriteTarget = prefs.autoWriteTarget ?? 'auto';
            this.autoWriteDelay = prefs.autoWriteDelay ?? 500;
            if (keybinds) {
                this.keybinds = { ...this.getDefaultKeybinds(), ...keybinds };
            }
            this.updateBackgroundAppearance();
            this.updateFontSize();
            this.requestUpdate();
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    getProfiles() {
        return [
            { value: 'interview', name: 'Job Interview' },
            { value: 'coding', name: 'Coding & Technical Interview' },
            { value: 'versatile_exam', name: 'Versatile Question Master' },
            { value: 'exam', name: 'Exam Assistant' },
            { value: 'sales', name: 'Sales Call' },
            { value: 'meeting', name: 'Business Meeting' },
            { value: 'presentation', name: 'Presentation' },
            { value: 'negotiation', name: 'Negotiation' },
        ];
    }

    getLanguages() {
        return [
            { value: 'en-US', name: 'English (US)' },
            { value: 'en-GB', name: 'English (UK)' },
            { value: 'en-AU', name: 'English (Australia)' },
            { value: 'en-IN', name: 'English (India)' },
            { value: 'de-DE', name: 'German (Germany)' },
            { value: 'es-US', name: 'Spanish (US)' },
            { value: 'es-ES', name: 'Spanish (Spain)' },
            { value: 'fr-FR', name: 'French (France)' },
            { value: 'fr-CA', name: 'French (Canada)' },
            { value: 'hi-IN', name: 'Hindi (India)' },
            { value: 'pt-BR', name: 'Portuguese (Brazil)' },
            { value: 'ar-XA', name: 'Arabic (Generic)' },
            { value: 'id-ID', name: 'Indonesian (Indonesia)' },
            { value: 'it-IT', name: 'Italian (Italy)' },
            { value: 'ja-JP', name: 'Japanese (Japan)' },
            { value: 'tr-TR', name: 'Turkish (Turkey)' },
            { value: 'vi-VN', name: 'Vietnamese (Vietnam)' },
            { value: 'bn-IN', name: 'Bengali (India)' },
            { value: 'gu-IN', name: 'Gujarati (India)' },
            { value: 'kn-IN', name: 'Kannada (India)' },
            { value: 'ml-IN', name: 'Malayalam (India)' },
            { value: 'mr-IN', name: 'Marathi (India)' },
            { value: 'ta-IN', name: 'Tamil (India)' },
            { value: 'te-IN', name: 'Telugu (India)' },
            { value: 'nl-NL', name: 'Dutch (Netherlands)' },
            { value: 'ko-KR', name: 'Korean (South Korea)' },
            { value: 'cmn-CN', name: 'Mandarin Chinese (China)' },
            { value: 'pl-PL', name: 'Polish (Poland)' },
            { value: 'ru-RU', name: 'Russian (Russia)' },
            { value: 'th-TH', name: 'Thai (Thailand)' },
        ];
    }

    getDefaultKeybinds() {
        const isMac = honest.isMacOS || navigator.platform.includes('Mac');
        return {
            moveUp: isMac ? 'Alt+Up' : 'Ctrl+Up',
            moveDown: isMac ? 'Alt+Down' : 'Ctrl+Down',
            moveLeft: isMac ? 'Alt+Left' : 'Ctrl+Left',
            moveRight: isMac ? 'Alt+Right' : 'Ctrl+Right',
            toggleVisibility: isMac ? 'Cmd+\\' : 'Ctrl+\\',
            toggleClickThrough: isMac ? 'Cmd+Shift+M' : 'Ctrl+M',
            nextStep: isMac ? 'Cmd+Enter' : 'Ctrl+Enter',
            multiScreenshot: isMac ? 'Cmd+Shift+Enter' : 'Ctrl+Shift+Enter',
            previousResponse: isMac ? 'Cmd+[' : 'Ctrl+[',
            nextResponse: isMac ? 'Cmd+]' : 'Ctrl+]',
            scrollUp: isMac ? 'Cmd+Shift+Up' : 'Ctrl+Shift+Up',
            scrollDown: isMac ? 'Cmd+Shift+Down' : 'Ctrl+Shift+Down',
            emergencyErase: isMac ? 'Cmd+Shift+E' : 'Ctrl+Shift+E',
            switchKey: isMac ? 'Cmd+Shift+K' : 'Ctrl+Shift+K',
            autoWrite: isMac ? 'Cmd+Alt+W' : 'Ctrl+Alt+W',
            autoWriteCancel: isMac ? 'Cmd+Alt+D' : 'Alt+D',
            toggleTeleprompter: isMac ? 'Cmd+Shift+T' : 'Ctrl+Shift+T',
            increaseOpacity: isMac ? 'Cmd+Shift+=' : 'Ctrl+Shift+=',
            decreaseOpacity: isMac ? 'Cmd+Shift+-' : 'Ctrl+Shift+-',
        };
    }

    getKeybindActions() {
        return [
            { key: 'toggleVisibility', name: 'Toggle Visibility', description: 'Show or hide the overlay window' },
            { key: 'toggleClickThrough', name: 'Toggle Click-through', description: 'Pass mouse clicks through to apps behind' },
            { key: 'toggleTeleprompter', name: 'Toggle Teleprompter', description: 'Open or close the full-stage Teleprompter' },
            { key: 'increaseOpacity', name: 'Increase Opacity', description: 'Make the overlay window more opaque (+10%)' },
            { key: 'decreaseOpacity', name: 'Decrease Opacity', description: 'Make the overlay window more transparent (-10%)' },
            { key: 'nextStep', name: 'Solve Question / Solve All', description: 'Capture screen or solve all queued shots' },
            { key: 'multiScreenshot', name: 'Queue Screenshot', description: 'Stage a screenshot without answering yet' },
            { key: 'autoWrite', name: 'Auto-Write Answer', description: 'Type the extracted answer into the focused app' },
            { key: 'autoWriteCancel', name: 'Cancel Auto-Write', description: 'Stop background auto-typing immediately' },
            { key: 'switchKey', name: 'Switch API Key', description: 'Rotate to the next configured API key' },
            { key: 'previousResponse', name: 'Previous Response', description: 'Navigate to the previous answer' },
            { key: 'nextResponse', name: 'Next Response', description: 'Navigate to the next answer' },
            { key: 'scrollUp', name: 'Scroll Response Up', description: 'Scroll the answer pane upward' },
            { key: 'scrollDown', name: 'Scroll Response Down', description: 'Scroll the answer pane downward' },
            { key: 'moveUp', name: 'Move Window Up', description: 'Nudge the overlay window up' },
            { key: 'moveDown', name: 'Move Window Down', description: 'Nudge the overlay window down' },
            { key: 'moveLeft', name: 'Move Window Left', description: 'Nudge the overlay window left' },
            { key: 'moveRight', name: 'Move Window Right', description: 'Nudge the overlay window right' },
            { key: 'emergencyErase', name: 'Emergency Erase', description: 'Wipe sensitive data and quit (press twice in 2s)' },
        ];
    }

    async saveKeybinds() {
        await honest.storage.setKeybinds(this.keybinds);
        const ipcRenderer = this._getIpc();
        ipcRenderer?.send('update-keybinds', this.keybinds);
    }

    handleProfileSelect(e) {
        this.selectedProfile = e.target.value;
        this.onProfileChange(this.selectedProfile);
    }

    handleLanguageSelect(e) {
        this.selectedLanguage = e.target.value;
        this.onLanguageChange(this.selectedLanguage);
    }

    handleImageQualitySelect(e) {
        this.selectedImageQuality = e.target.value;
        this.onImageQualityChange(this.selectedImageQuality);
    }

    setImageQuality(quality) {
        this.selectedImageQuality = quality;
        this.onImageQualityChange(quality);
        this.requestUpdate();
    }

    handleLayoutModeSelect(e) {
        this.layoutMode = e.target.value;
        this.onLayoutModeChange(this.layoutMode);
    }

    async handleCustomPromptInput(e) {
        this.customPrompt = e.target.value;
        await honest.storage.updatePreference('customPrompt', this.customPrompt);
    }

    async handleAudioModeSelect() {
        this.audioMode = 'speaker_only';
        await honest.storage.updatePreference('audioMode', 'speaker_only');
        this.requestUpdate();
    }

    async handleThemeChange(e) {
        this.theme = e.target.value;
        await honest.theme.save(this.theme);
        this.updateBackgroundAppearance();
        this.requestUpdate();
    }

    async handleGoogleSearchChange(e) {
        this.googleSearchEnabled = e.target.checked;
        await honest.storage.updatePreference('googleSearchEnabled', this.googleSearchEnabled);
        try {
            const ipcRenderer = this._getIpc();
            await ipcRenderer?.invoke('update-google-search-setting', this.googleSearchEnabled);
        } catch (error) {
            console.error('Failed to notify main process:', error);
        }
        this.requestUpdate();
    }

    async handleBackgroundTransparencyChange(e) {
        this.backgroundTransparency = parseFloat(e.target.value);
        await honest.storage.updatePreference('backgroundTransparency', this.backgroundTransparency);
        this.updateBackgroundAppearance();
        this.requestUpdate();
    }

    updateBackgroundAppearance() {
        const colors = honest.theme.get(this.theme);
        honest.theme.applyBackgrounds(colors.background, this.backgroundTransparency);
    }

    async handleFontSizeChange(e) {
        this.fontSize = parseInt(e.target.value, 10);
        await honest.storage.updatePreference('fontSize', this.fontSize);
        this.updateFontSize();
        this.requestUpdate();
    }

    updateFontSize() {
        document.documentElement.style.setProperty('--response-font-size', `${this.fontSize}px`);
    }

    handleKeybindChange(action, value) {
        this.keybinds = { ...this.keybinds, [action]: value };
        this.saveKeybinds();
        this.requestUpdate();
    }

    handleKeybindFocus(e) {
        e.target.placeholder = 'Press keys…';
        e.target.select();
    }

    handleKeybindInput(e) {
        e.preventDefault();
        const modifiers = [];
        if (e.ctrlKey) modifiers.push('Ctrl');
        if (e.metaKey) modifiers.push('Cmd');
        if (e.altKey) modifiers.push('Alt');
        if (e.shiftKey) modifiers.push('Shift');
        let mainKey = e.key;

        switch (e.code) {
            case 'ArrowUp':
                mainKey = 'Up';
                break;
            case 'ArrowDown':
                mainKey = 'Down';
                break;
            case 'ArrowLeft':
                mainKey = 'Left';
                break;
            case 'ArrowRight':
                mainKey = 'Right';
                break;
            case 'Enter':
                mainKey = 'Enter';
                break;
            case 'Space':
                mainKey = 'Space';
                break;
            case 'Backslash':
                mainKey = '\\';
                break;
            default:
                if (e.key.length === 1) mainKey = e.key.toUpperCase();
                break;
        }

        if (['Control', 'Meta', 'Alt', 'Shift'].includes(e.key)) return;

        const action = e.target.dataset.action;
        const keybind = [...modifiers, mainKey].join('+');
        this.handleKeybindChange(action, keybind);
        e.target.value = keybind;
        e.target.blur();
    }

    async resetKeybinds() {
        this.keybinds = this.getDefaultKeybinds();
        await honest.storage.setKeybinds(null);
        const ipcRenderer = this._getIpc();
        ipcRenderer?.send('update-keybinds', this.keybinds);
        this.requestUpdate();
    }

    async restoreAllSettings() {
        if (this.isRestoring) return;
        this.isRestoring = true;
        this.clearStatusMessage = '';
        this.clearStatusType = '';
        this.requestUpdate();
        try {
            const defaults = {
                customPrompt: '',
                selectedProfile: 'interview',
                selectedLanguage: 'en-US',
                selectedScreenshotInterval: '5',
                selectedImageQuality: 'medium',
                audioMode: 'speaker_only',
                fontSize: 20,
                backgroundTransparency: 0.8,
                googleSearchEnabled: false,
                theme: 'dark',
                autoWriteMode: 'type',
                autoWriteSpeed: '150wpm',
                autoWriteTarget: 'auto',
                autoWriteDelay: 500,
            };
            for (const [key, value] of Object.entries(defaults)) {
                await honest.storage.updatePreference(key, value);
            }
            await honest.storage.updateConfig('teleprompterAutoInterview', true);
            await honest.storage.updateConfig('teleprompterSpeed', 1.5);
            await honest.storage.updateConfig('teleprompterFontSize', 28);

            this.keybinds = this.getDefaultKeybinds();
            await honest.storage.setKeybinds(null);
            const ipcRenderer = this._getIpc();
            ipcRenderer?.send('update-keybinds', this.keybinds);

            this.selectedProfile = defaults.selectedProfile;
            this.selectedLanguage = defaults.selectedLanguage;
            this.selectedImageQuality = defaults.selectedImageQuality;
            this.audioMode = defaults.audioMode;
            this.fontSize = defaults.fontSize;
            this.backgroundTransparency = defaults.backgroundTransparency;
            this.googleSearchEnabled = defaults.googleSearchEnabled;
            this.customPrompt = defaults.customPrompt;
            this.theme = defaults.theme;
            this.autoWriteMode = defaults.autoWriteMode;
            this.autoWriteSpeed = defaults.autoWriteSpeed;
            this.autoWriteTarget = defaults.autoWriteTarget;
            this.autoWriteDelay = defaults.autoWriteDelay;
            this.teleprompterAutoInterview = true;
            this.teleprompterSpeed = 1.5;
            this.teleprompterFontSize = 28;

            this.onProfileChange(defaults.selectedProfile);
            this.onLanguageChange(defaults.selectedLanguage);
            this.onImageQualityChange(defaults.selectedImageQuality);

            this.updateBackgroundAppearance();
            this.updateFontSize();
            await honest.theme.save(defaults.theme);

            this.clearStatusMessage = 'All settings restored to defaults';
            this.clearStatusType = 'success';
        } catch (error) {
            console.error('Error restoring settings:', error);
            this.clearStatusMessage = `Error restoring settings: ${error.message}`;
            this.clearStatusType = 'error';
        } finally {
            this.isRestoring = false;
            this.requestUpdate();
        }
    }

    async clearLocalData() {
        if (this.isClearing) return;
        this.isClearing = true;
        this.clearStatusMessage = '';
        this.clearStatusType = '';
        this.requestUpdate();
        try {
            await honest.storage.clearAll();
            this.clearStatusMessage = 'Successfully cleared all local data';
            this.clearStatusType = 'success';
            this.requestUpdate();
            setTimeout(() => {
                this.clearStatusMessage = 'Closing application...';
                this.requestUpdate();
                setTimeout(async () => {
                    const ipcRenderer = this._getIpc();
                    await ipcRenderer?.invoke('quit-application');
                }, 1000);
            }, 2000);
        } catch (error) {
            console.error('Error clearing data:', error);
            this.clearStatusMessage = `Error clearing data: ${error.message}`;
            this.clearStatusType = 'error';
        } finally {
            this.isClearing = false;
            this.requestUpdate();
        }
    }

    async handleAutoWriteModeChange(e) {
        this.autoWriteMode = e.target.value;
        await honest.storage.updatePreference('autoWriteMode', this.autoWriteMode);
        this.requestUpdate();
    }

    async handleAutoWriteSpeedChange(e) {
        this.autoWriteSpeed = e.target.value;
        await honest.storage.updatePreference('autoWriteSpeed', this.autoWriteSpeed);
        this.requestUpdate();
    }

    async handleAutoWriteTargetChange(e) {
        this.autoWriteTarget = e.target.value;
        await honest.storage.updatePreference('autoWriteTarget', this.autoWriteTarget);
        this.requestUpdate();
    }

    async setAutoWriteDelay(delay) {
        this.autoWriteDelay = Number(delay);
        await honest.storage.updatePreference('autoWriteDelay', this.autoWriteDelay);
        this.requestUpdate();
    }

    _sliderPct(value, min, max) {
        const clamped = Math.max(min, Math.min(max, Number(value)));
        return `${Math.round(((clamped - min) / (max - min)) * 100)}%`;
    }

    _renderAlignedSlider({ value, min, max, step, minLabel, maxLabel, badgeText, onInput }) {
        return html`
            <div class="slider-control-group">
                <div class="slider-track-wrap">
                    <input
                        class="slider-input"
                        style="--pct: ${this._sliderPct(value, min, max)}"
                        type="range"
                        min=${String(min)}
                        max=${String(max)}
                        step=${String(step)}
                        .value=${value}
                        @input=${onInput}
                    />
                    <div class="slider-scale">
                        <span>${minLabel}</span>
                        <span>${maxLabel}</span>
                    </div>
                </div>
                <span class="slider-badge">${badgeText}</span>
            </div>
        `;
    }

    _renderSectionIcon(id) {
        switch (id) {
            case 'general':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
            case 'apikeys':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`;
            case 'hardware':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></svg>`;
            case 'appearance':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 8l5 5"/><path d="M12 13l4 4"/></svg>`;
            case 'teleprompter':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10"/><path d="M7 14h6"/></svg>`;
            case 'autowrite':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
            case 'shortcuts':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>`;
            case 'privacy':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
            case 'updates':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
            default:
                return '';
        }
    }

    renderGeneralSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Audio Capture Mode</span>
                        <span class="setting-desc">Captures system audio only — microphone stays muted</span>
                    </div>
                    <div class="setting-control">
                        <span class="status-pill"><span class="status-dot"></span>Speaker Only</span>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Screenshot Quality</span>
                        <span class="setting-desc">Balance visual clarity against payload size and speed</span>
                    </div>
                    <div class="setting-control">
                        <div class="segmented" role="group" aria-label="Screenshot Quality">
                            ${['low', 'medium', 'high'].map(
                                q => html`
                                    <button
                                        class="seg-btn ${this.selectedImageQuality === q ? 'active' : ''}"
                                        @click=${() => this.setImageQuality(q)}
                                    >
                                        ${q.charAt(0).toUpperCase() + q.slice(1)}
                                    </button>
                                `
                            )}
                        </div>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Speech Recognition Language</span>
                        <span class="setting-desc">Primary language used by live audio transcription</span>
                    </div>
                    <div class="setting-control">
                        <select class="minimal-select" .value=${this.selectedLanguage} @change=${this.handleLanguageSelect}>
                            ${this.getLanguages().map(language => html`<option value=${language.value}>${language.name}</option>`)}
                        </select>
                    </div>
                </div>
            </div>
        `;
    }

    renderAppearanceSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Color Theme</span>
                        <span class="setting-desc">Applies across the overlay, assistant, and teleprompter</span>
                    </div>
                    <div class="setting-control">
                        <select class="minimal-select" .value=${this.theme} @change=${this.handleThemeChange}>
                            ${this.getThemes().map(theme => html`<option value=${theme.value}>${theme.name}</option>`)}
                        </select>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Overlay Opacity</span>
                        <span class="setting-desc">Adjust background transparency for stealth visibility</span>
                    </div>
                    <div class="setting-control">
                        ${this._renderAlignedSlider({
                            value: this.backgroundTransparency,
                            min: 0,
                            max: 1,
                            step: 0.01,
                            minLabel: '0%',
                            maxLabel: '100%',
                            badgeText: `${Math.round(this.backgroundTransparency * 100)}%`,
                            onInput: this.handleBackgroundTransparencyChange,
                        })}
                    </div>
                </div>
                <div class="setting-row with-preview">
                    <div class="setting-row-top">
                        <div class="setting-info">
                            <span class="setting-label">Response Font Size</span>
                            <span class="setting-desc">Base text scale for AI answers in the assistant view</span>
                        </div>
                        <div class="setting-control">
                            ${this._renderAlignedSlider({
                                value: this.fontSize,
                                min: 12,
                                max: 32,
                                step: 1,
                                minLabel: '12px',
                                maxLabel: '32px',
                                badgeText: `${this.fontSize}px`,
                                onInput: this.handleFontSizeChange,
                            })}
                        </div>
                    </div>
                    <div class="preview-strip" style="font-size: ${this.fontSize}px;">
                        Preview: Clear, concise answers at ${this.fontSize}px.
                    </div>
                </div>
            </div>
        `;
    }

    renderTeleprompterSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Auto-enable in Interview Mode</span>
                        <span class="setting-desc">Automatically launch full-stage Teleprompter for Job Interviews</span>
                    </div>
                    <div class="setting-control">
                        <button
                            class="switch-btn"
                            role="switch"
                            aria-checked=${String(Boolean(this.teleprompterAutoInterview))}
                            @click=${async () => {
                                this.teleprompterAutoInterview = !this.teleprompterAutoInterview;
                                await honest.storage.updateConfig('teleprompterAutoInterview', this.teleprompterAutoInterview);
                                this.requestUpdate();
                            }}
                        >
                            <span class="switch-thumb"></span>
                        </button>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Scroll Speed</span>
                        <span class="setting-desc">Right-to-left reading pace (also adjustable with [ and ])</span>
                    </div>
                    <div class="setting-control">
                        ${this._renderAlignedSlider({
                            value: this.teleprompterSpeed,
                            min: 0.75,
                            max: 2.5,
                            step: 0.25,
                            minLabel: '0.75×',
                            maxLabel: '2.5×',
                            badgeText: `${this.teleprompterSpeed}×`,
                            onInput: async e => {
                                this.teleprompterSpeed = parseFloat(e.target.value);
                                await honest.storage.updateConfig('teleprompterSpeed', this.teleprompterSpeed);
                                this.requestUpdate();
                            },
                        })}
                    </div>
                </div>
                <div class="setting-row with-preview">
                    <div class="setting-row-top">
                        <div class="setting-info">
                            <span class="setting-label">Teleprompter Font Size</span>
                            <span class="setting-desc">Large, high-contrast type for effortless eye tracking</span>
                        </div>
                        <div class="setting-control">
                            ${this._renderAlignedSlider({
                                value: this.teleprompterFontSize,
                                min: 18,
                                max: 44,
                                step: 2,
                                minLabel: '18px',
                                maxLabel: '44px',
                                badgeText: `${this.teleprompterFontSize}px`,
                                onInput: async e => {
                                    this.teleprompterFontSize = parseInt(e.target.value, 10);
                                    await honest.storage.updateConfig('teleprompterFontSize', this.teleprompterFontSize);
                                    this.requestUpdate();
                                },
                            })}
                        </div>
                    </div>
                    <div class="preview-strip" style="font-size: ${Math.min(this.teleprompterFontSize, 30)}px; font-weight: 500;">
                        Speak naturally — reading at ${this.teleprompterFontSize}px · ${this.teleprompterSpeed}×
                    </div>
                </div>
            </div>
        `;
    }

    renderAutoWriteSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Writing Mode</span>
                        <span class="setting-desc">Sends simulated keystrokes directly without touching clipboard</span>
                    </div>
                    <div class="setting-control">
                        <select class="minimal-select" .value=${this.autoWriteMode} @change=${this.handleAutoWriteModeChange}>
                            <option value="type">Simulated Typing</option>
                        </select>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Typing Speed</span>
                        <span class="setting-desc">Human-like cadence vs. rapid completion</span>
                    </div>
                    <div class="setting-control">
                        <select class="minimal-select" .value=${this.autoWriteSpeed} @change=${this.handleAutoWriteSpeedChange}>
                            <option value="150wpm">150 WPM (Recommended)</option>
                            <option value="slow">Slow &amp; Natural (110ms)</option>
                            <option value="realistic">Realistic Human (65ms)</option>
                            <option value="fast">Fast (25ms)</option>
                            <option value="turbo">Turbo (2ms)</option>
                        </select>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Content Filter</span>
                        <span class="setting-desc">Choose which part of the AI answer gets typed</span>
                    </div>
                    <div class="setting-control">
                        <select class="minimal-select" .value=${this.autoWriteTarget} @change=${this.handleAutoWriteTargetChange}>
                            <option value="auto">Smart Auto (Code / Cleaned Text)</option>
                            <option value="code">Code Block Only</option>
                            <option value="subjective">Subjective Explanation Only</option>
                            <option value="full">Full Raw Response</option>
                        </select>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Start Delay</span>
                        <span class="setting-desc">Grace window before typing begins</span>
                    </div>
                    <div class="setting-control">
                        <div class="segmented" role="group" aria-label="Start Delay">
                            ${[250, 500, 1000, 2000].map(
                                ms => html`
                                    <button
                                        class="seg-btn ${Number(this.autoWriteDelay) === ms ? 'active' : ''}"
                                        @click=${() => this.setAutoWriteDelay(ms)}
                                    >
                                        ${ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`}
                                    </button>
                                `
                            )}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderShortcutsSection() {
        const query = (this.shortcutFilter || '').trim().toLowerCase();
        const actions = this.getKeybindActions().filter(
            a => !query || a.name.toLowerCase().includes(query) || a.description.toLowerCase().includes(query)
        );
        return html`
            <div class="shortcuts-toolbar">
                <input
                    class="search-input"
                    type="text"
                    placeholder="Filter shortcuts…"
                    .value=${this.shortcutFilter}
                    @input=${e => {
                        this.shortcutFilter = e.target.value;
                    }}
                />
                <button class="ghost-btn" @click=${this.resetKeybinds}>Reset defaults</button>
            </div>
            <div class="settings-card">
                ${actions.map(
                    action => html`
                        <div class="setting-row">
                            <div class="setting-info">
                                <span class="setting-label">${action.name}</span>
                                <span class="setting-desc">${action.description}</span>
                            </div>
                            <div class="setting-control">
                                <input
                                    type="text"
                                    class="keybind-input"
                                    .value=${this.keybinds[action.key] || ''}
                                    data-action=${action.key}
                                    @keydown=${this.handleKeybindInput}
                                    @focus=${this.handleKeybindFocus}
                                    readonly
                                />
                            </div>
                        </div>
                    `
                )}
            </div>
        `;
    }

    renderPrivacySection() {
        return html`
            <div class="settings-card danger-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Restore Default Settings</span>
                        <span class="setting-desc">Reset theme, shortcuts, teleprompter, and auto-write preferences</span>
                    </div>
                    <div class="setting-control">
                        <button class="ghost-btn" @click=${this.restoreAllSettings} ?disabled=${this.isRestoring}>
                            ${this.isRestoring ? 'Restoring…' : 'Restore defaults'}
                        </button>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Delete All Local Data</span>
                        <span class="setting-desc">Permanently erase saved keys, history, and config, then quit</span>
                    </div>
                    <div class="setting-control">
                        <button class="danger-button" @click=${this.clearLocalData} ?disabled=${this.isClearing}>
                            ${this.isClearing ? 'Clearing…' : 'Delete all data'}
                        </button>
                    </div>
                </div>
            </div>
            ${
                this.clearStatusMessage
                    ? html`<div class="status-banner ${this.clearStatusType === 'success' ? 'success' : 'error'}">${this.clearStatusMessage}</div>`
                    : ''
            }
        `;
    }

    renderApiKeysSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Text Response Provider</span>
                        <span class="setting-desc">Primary model router for answers (Exam Assistant prefers DeepSeek)</span>
                    </div>
                    <div class="setting-control">
                        <select
                            class="minimal-select"
                            .value=${this.aiResponseProvider}
                            @change=${async e => {
                                this.aiResponseProvider = e.target.value;
                                await honest.storage.updateConfig('aiResponseProvider', this.aiResponseProvider);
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
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">DeepSeek API Key</span>
                        <span class="setting-desc">Optional override — uses built-in key when empty</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="password"
                            placeholder="sk-..."
                            autocomplete="off"
                            .value=${this.deepseekKey}
                            @input=${async e => {
                                this.deepseekKey = e.target.value;
                                await honest.storage.setCredentials({ deepseekApiKey: this.deepseekKey });
                            }}
                        />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Groq API Key</span>
                        <span class="setting-desc">Used for Whisper Large V3 Turbo STT and Groq chat models</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="password"
                            placeholder="gsk_..."
                            autocomplete="off"
                            .value=${this.groqKey}
                            @input=${async e => {
                                this.groqKey = e.target.value;
                                await honest.storage.setGroqApiKey(this.groqKey);
                            }}
                        />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">OpenRouter API Key</span>
                        <span class="setting-desc">Optional key for OpenRouter fallback routing</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="password"
                            placeholder="sk-or-..."
                            autocomplete="off"
                            .value=${this.openrouterKey}
                            @input=${async e => {
                                this.openrouterKey = e.target.value;
                                await honest.storage.setOpenRouterApiKey(this.openrouterKey);
                            }}
                        />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">xAI API Key</span>
                        <span class="setting-desc">Optional key for Grok models</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="password"
                            placeholder="xai-..."
                            autocomplete="off"
                            .value=${this.xaiKey}
                            @input=${async e => {
                                this.xaiKey = e.target.value;
                                await honest.storage.setCredentials({ xaiApiKey: this.xaiKey });
                            }}
                        />
                    </div>
                </div>
                <div class="setting-row with-preview">
                    <div class="setting-row-top">
                        <div class="setting-info">
                            <span class="setting-label">Gemini API Key(s)</span>
                            <span class="setting-desc">
                                Paste one or more keys (one per line) to auto-rotate ·
                                <span
                                    class="inline-link"
                                    @click=${() => this._getIpc()?.invoke('open-external', 'https://aistudio.google.com/apikey')}
                                    >Get Gemini key</span
                                >
                            </span>
                        </div>
                    </div>
                    <textarea
                        class="minimal-textarea"
                        placeholder="AIza..."
                        .value=${this.geminiKeys}
                        @input=${async e => {
                            this.geminiKeys = e.target.value;
                            const keys = this.geminiKeys
                                .split(/[\n,;]+/)
                                .map(k => k.trim())
                                .filter(Boolean);
                            await honest.storage.setGeminiApiKeys(keys);
                        }}
                    ></textarea>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Live Audio (Gemini)</span>
                        <span class="setting-desc">Requires a Gemini key; off = screen text is answered by the text model</span>
                    </div>
                    <div class="setting-control">
                        <button
                            class="switch-btn"
                            role="switch"
                            aria-checked=${String(Boolean(this.liveAudioEnabled))}
                            @click=${async () => {
                                this.liveAudioEnabled = !this.liveAudioEnabled;
                                await honest.storage.updatePreference('liveAudioEnabled', this.liveAudioEnabled);
                                this.requestUpdate();
                            }}
                        >
                            <span class="switch-thumb"></span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderHardwareSection() {
        const shortcutHint = honest.isMacOS ? 'Cmd+Shift+L' : 'Ctrl+Shift+L';
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Enable Caps Lock LED Signaling</span>
                        <span class="setting-desc">Pulses MCQ answers (A=1, B=2, C=3, D=4) and restores initial LED state</span>
                    </div>
                    <div class="setting-control">
                        <button
                            class="switch-btn"
                            role="switch"
                            aria-checked=${String(Boolean(this.ledEnabled))}
                            @click=${async () => {
                                this.ledEnabled = !this.ledEnabled;
                                await honest.storage.updateConfig('ledEnabled', this.ledEnabled);
                                this.requestUpdate();
                            }}
                        >
                            <span class="switch-thumb"></span>
                        </button>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Auto-pulse on MCQ Answers</span>
                        <span class="setting-desc">Triggers automatically on MCQ results (manual trigger: ${shortcutHint})</span>
                    </div>
                    <div class="setting-control">
                        <button
                            class="switch-btn"
                            role="switch"
                            aria-checked=${String(Boolean(this.ledAutoPulseMcq))}
                            @click=${async () => {
                                this.ledAutoPulseMcq = !this.ledAutoPulseMcq;
                                await honest.storage.updateConfig('ledAutoPulseMcq', this.ledAutoPulseMcq);
                                this.requestUpdate();
                            }}
                        >
                            <span class="switch-thumb"></span>
                        </button>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Test Hardware Signal</span>
                        <span class="setting-desc">${this.ledStatus || 'Verify Accessibility permission and keyboard LED response'}</span>
                    </div>
                    <div class="setting-control">
                        <button
                            class="ghost-btn"
                            @click=${async () => {
                                this.ledStatus = 'Pulsing…';
                                const res = await honest.testCapsLed();
                                this.ledStatus = res?.success ? 'Ready pulse sent' : res?.error || 'LED test failed';
                                this.requestUpdate();
                            }}
                        >
                            Test Caps Lock LED
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderUpdatesSection() {
        return html`
            <div class="settings-card">
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Installed Version</span>
                        <span class="setting-desc">Current HONEST release installed on this device</span>
                    </div>
                    <div class="setting-control">
                        <span class="status-pill"><span class="status-dot"></span>v${this._appVersion || '1.5.15'}</span>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">App Updates</span>
                        <span class="setting-desc">${this._updateStatus || 'Download and install the latest HONEST version in-place without re-downloading.'}</span>
                    </div>
                    <div class="setting-control">
                        <button class="ghost-btn" ?disabled=${this._isUpdating} @click=${() => this._handleDownloadUpdate()}>
                            ${this._isUpdating ? 'Updating…' : 'Download Update'}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderActiveSection() {
        switch (this.activeSection) {
            case 'apikeys':
                return this.renderApiKeysSection();
            case 'updates':
                return this.renderUpdatesSection();
            case 'hardware':
                return this.renderHardwareSection();
            case 'appearance':
                return this.renderAppearanceSection();
            case 'teleprompter':
                return this.renderTeleprompterSection();
            case 'autowrite':
                return this.renderAutoWriteSection();
            case 'shortcuts':
                return this.renderShortcutsSection();
            case 'privacy':
                return this.renderPrivacySection();
            case 'general':
            default:
                return this.renderGeneralSection();
        }
    }

    render() {
        const meta = SETTINGS_SECTIONS.find(s => s.id === this.activeSection) || SETTINGS_SECTIONS[0];
        return html`
            <div class="settings-shell">
                <div class="settings-container">
                    <nav class="settings-rail" aria-label="Settings sections">
                        <div class="rail-heading">Settings</div>
                        ${SETTINGS_SECTIONS.map(
                            section => html`
                                <button
                                    class="rail-item ${this.activeSection === section.id ? 'active' : ''}"
                                    @click=${() => {
                                        this.activeSection = section.id;
                                    }}
                                >
                                    ${this._renderSectionIcon(section.id)}
                                    <span>${section.label}</span>
                                </button>
                            `
                        )}
                    </nav>
                    <main class="settings-main">
                        <header class="section-header">
                            <h1 class="section-title">${meta.label}</h1>
                            <p class="section-subtitle">${meta.subtitle}</p>
                        </header>
                        ${this.renderActiveSection()}
                    </main>
                </div>
            </div>
        `;
    }
}

customElements.define('customize-view', CustomizeView);
