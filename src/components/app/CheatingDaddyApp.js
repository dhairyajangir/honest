import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { MainView } from '../views/MainView.js';
import { CustomizeView } from '../views/CustomizeView.js';
import { HelpView } from '../views/HelpView.js';
import { HistoryView } from '../views/HistoryView.js';
import { AssistantView } from '../views/AssistantView.js';
import { OnboardingView } from '../views/OnboardingView.js';
import { AICustomizeView } from '../views/AICustomizeView.js';

export class CheatingDaddyApp extends LitElement {
    static styles = css`
        * {
            box-sizing: border-box;
            font-family: var(--font);
            margin: 0;
            padding: 0;
            cursor: default;
            user-select: none;
        }

        :host {
            display: block;
            width: 100%;
            height: 100vh;
            overflow: hidden;
            border-radius: 16px;
            background: var(--bg-app);
            color: var(--text-primary);
        }

        /* ── Full app shell: top bar + horizontal nav + content ── */

        .app-shell {
            display: flex;
            flex-direction: column;
            height: 100vh;
            margin: 0;
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.07);
            border-radius: 14px;
            background: var(--bg-app);
        }

        .top-drag-bar {
            position: relative;
            z-index: 9999;
            display: flex;
            align-items: center;
            height: 34px;
            flex-shrink: 0;
            background: var(--bg-app);
            border: none;
        }

        .drag-region {
            flex: 1;
            height: 100%;
            -webkit-app-region: drag;
        }

        .top-drag-bar.hidden {
            display: none;
        }

        .traffic-lights {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 0 var(--space-md);
            height: 100%;
            -webkit-app-region: no-drag;
        }

        .traffic-light {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: none;
            cursor: pointer;
            padding: 0;
            transition: opacity 0.15s ease;
        }

        .traffic-light:hover {
            opacity: 0.8;
        }

        .traffic-light.close {
            background: #ff5f57;
        }

        .traffic-light.minimize {
            background: #febc2e;
        }

        .traffic-light.maximize {
            background: #28c840;
        }

        .window-action {
            background: var(--bg-elevated);
            color: var(--text-secondary);
            border: 1px solid var(--border);
            border-radius: var(--radius-sm);
            padding: 3px 8px;
            font-size: 11px;
            cursor: pointer;
            transition: all var(--transition);
        }

        .window-action:hover {
            background: var(--bg-hover);
            color: var(--text-primary);
            border-color: var(--border-strong);
        }

        .hide-pill {
            background: var(--bg-elevated);
            color: var(--text-secondary);
            border: 1px solid var(--border);
            border-radius: var(--radius-sm);
            padding: 3px 8px;
            font-size: 11px;
            font-weight: 500;
            cursor: pointer;
            transition: all var(--transition);
        }

        .hide-pill:hover {
            background: var(--bg-hover);
            color: var(--text-primary);
            border-color: var(--border-strong);
        }

        /* ── Top-Right Theme + Hover Opacity Control ── */

        .appearance-control {
            position: relative;
            display: inline-flex;
            align-items: center;
            margin-right: 6px;
        }

        .theme-icon-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: var(--bg-elevated);
            color: var(--text-secondary);
            border: 1px solid rgba(128, 128, 128, 0.2);
            border-radius: var(--radius-sm);
            padding: 4px 7px;
            cursor: pointer;
            transition:
                background 160ms ease,
                color 160ms ease,
                border-color 160ms ease;
        }

        .theme-icon-btn svg {
            width: 13px;
            height: 13px;
            display: block;
        }

        .theme-icon-btn:hover {
            background: var(--bg-hover);
            color: var(--text-primary);
            border-color: rgba(128, 128, 128, 0.36);
        }

        .top-left-actions {
            -webkit-app-region: no-drag;
            padding-left: 12px;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .top-icon-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: var(--bg-elevated);
            color: var(--text-secondary);
            border: 1px solid rgba(128, 128, 128, 0.2);
            border-radius: var(--radius-sm);
            padding: 4px 7px;
            cursor: pointer;
            transition:
                background 160ms ease,
                color 160ms ease,
                border-color 160ms ease;
        }

        .top-icon-btn svg {
            width: 13px;
            height: 13px;
            display: block;
        }

        .top-icon-btn:hover:not(:disabled) {
            background: var(--bg-hover);
            color: var(--text-primary);
            border-color: rgba(128, 128, 128, 0.36);
        }

        .top-icon-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .top-icon-btn.quit:hover {
            background: #ef4444;
            color: #ffffff;
            border-color: #dc2626;
        }

        .top-update-pill {
            font-size: 11px;
            color: var(--text-secondary);
            padding-left: 2px;
            white-space: nowrap;
        }

        .update-ring-svg {
            width: 14px;
            height: 14px;
            transform: rotate(-90deg);
            display: block;
        }

        .update-ring-svg.indeterminate {
            animation: update-spin 0.9s linear infinite;
        }

        @keyframes update-spin {
            to {
                transform: rotate(270deg);
            }
        }

        .opacity-popover {
            position: absolute;
            top: calc(100% + 6px);
            right: 0;
            z-index: 10000;
            width: 196px;
            padding: 10px 12px;
            border-radius: 10px;
            background: var(--bg-surface);
            border: 1px solid rgba(128, 128, 128, 0.22);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
            display: flex;
            flex-direction: column;
            gap: 8px;
            opacity: 0;
            pointer-events: none;
            transition: opacity 150ms ease;
        }

        /* Invisible hover bridge so moving pointer from icon to popover stays open */
        .opacity-popover::before {
            content: '';
            position: absolute;
            top: -8px;
            left: 0;
            right: 0;
            height: 8px;
        }

        .appearance-control:hover .opacity-popover,
        .appearance-control:focus-within .opacity-popover {
            opacity: 1;
            pointer-events: auto;
        }

        .opacity-popover-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 11px;
            font-weight: 500;
            color: var(--text-secondary);
        }

        .opacity-popover-val {
            font-family: var(--font-mono);
            font-variant-numeric: tabular-nums;
            color: var(--text-primary);
        }

        .opacity-slider {
            -webkit-appearance: none;
            appearance: none;
            width: 100%;
            height: 5px;
            border-radius: 9999px;
            background: linear-gradient(
                to right,
                var(--text-primary) 0%,
                var(--text-primary) var(--pct, 80%),
                rgba(128, 128, 128, 0.25) var(--pct, 80%),
                rgba(128, 128, 128, 0.25) 100%
            );
            outline: none;
            cursor: pointer;
            margin: 0;
        }

        .opacity-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 13px;
            height: 13px;
            border-radius: 50%;
            background: var(--text-primary);
            border: 2px solid var(--bg-surface);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
            cursor: pointer;
        }

        .sidebar {
            width: 100%;
            min-width: 0;
            background: var(--bg-app);
            border: none;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-md);
            padding: 6px 20px 12px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
            flex-shrink: 0;
            transition:
                height var(--transition),
                opacity var(--transition);
        }

        .sidebar.hidden {
            height: 0;
            padding: 0;
            overflow: hidden;
            border: none;
            opacity: 0;
        }

        .sidebar-brand {
            display: flex;
            align-items: center;
            padding: 0 4px;
            margin: 0;
            flex-shrink: 0;
        }

        .sidebar-brand h1 {
            font-size: 12px;
            font-weight: var(--font-weight-semibold);
            color: var(--text-secondary);
            letter-spacing: 0.08em;
        }

        .sidebar-nav {
            flex: 0 1 auto;
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 2px;
            padding: 3px;
            border-radius: var(--radius-pill);
            background: var(--bg-surface);
            border: 1px solid rgba(255, 255, 255, 0.08);
            -webkit-app-region: no-drag;
            overflow-x: auto;
        }

        .nav-item {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 13px;
            border-radius: var(--radius-pill);
            color: var(--text-muted);
            font-size: 12px;
            font-weight: var(--font-weight-medium);
            cursor: pointer;
            white-space: nowrap;
            transition:
                color 160ms ease,
                background 160ms ease,
                transform 120ms ease;
            border: none;
            background: none;
            width: auto;
            text-align: center;
        }

        .nav-item:hover {
            color: var(--text-primary);
            background: rgba(255, 255, 255, 0.04);
        }

        .nav-item:active {
            transform: scale(0.98);
        }

        .nav-item.active {
            color: var(--text-primary);
            background: var(--bg-elevated);
            box-shadow:
                0 1px 2px rgba(0, 0, 0, 0.28),
                inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }

        .nav-item svg {
            width: 14px;
            height: 14px;
            flex-shrink: 0;
        }

        .sidebar-footer {
            padding: 0;
            margin: 0;
            flex-shrink: 0;
            -webkit-app-region: no-drag;
        }

        .update-btn {
            display: flex;
            align-items: center;
            gap: var(--space-sm);
            width: 100%;
            padding: var(--space-sm) var(--space-md);
            border-radius: var(--radius-md);
            border: 1px solid rgba(239, 68, 68, 0.2);
            background: rgba(239, 68, 68, 0.08);
            color: var(--danger);
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-medium);
            cursor: pointer;
            text-align: left;
            transition:
                background var(--transition),
                border-color var(--transition);
            animation: update-wobble 5s ease-in-out infinite;
        }

        .update-btn:hover {
            background: rgba(239, 68, 68, 0.14);
            border-color: rgba(239, 68, 68, 0.35);
        }

        @keyframes update-wobble {
            0%,
            90%,
            100% {
                transform: rotate(0deg);
            }
            92% {
                transform: rotate(-2deg);
            }
            94% {
                transform: rotate(2deg);
            }
            96% {
                transform: rotate(-1.5deg);
            }
            98% {
                transform: rotate(1.5deg);
            }
        }

        .update-btn svg {
            width: 20px;
            height: 20px;
            flex-shrink: 0;
        }

        .version-text {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            padding: var(--space-xs) var(--space-md);
        }

        /* ── Main content area ── */

        .content {
            flex: 1;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            background: var(--bg-app);
        }

        /* Live mode top bar */
        .live-bar {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 var(--space-md);
            background: var(--bg-app);
            border: none;
            height: 34px;
            -webkit-app-region: drag;
        }

        .live-bar-left {
            display: flex;
            align-items: center;
            -webkit-app-region: no-drag;
            z-index: 1;
        }

        .live-bar-back {
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--text-muted);
            cursor: pointer;
            background: none;
            border: none;
            padding: var(--space-xs);
            border-radius: var(--radius-sm);
            transition: color var(--transition);
        }

        .live-bar-back:hover {
            color: var(--text-primary);
        }

        .live-bar-back svg {
            width: 14px;
            height: 14px;
        }

        .live-bar-center {
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            font-weight: var(--font-weight-medium);
            white-space: nowrap;
            pointer-events: none;
        }

        .live-bar-right {
            display: flex;
            align-items: center;
            gap: var(--space-md);
            -webkit-app-region: no-drag;
            z-index: 1;
        }

        .live-bar-text {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            font-family: var(--font-mono);
            white-space: nowrap;
        }

        .live-bar-text.clickable {
            cursor: pointer;
            transition: color var(--transition);
        }

        .live-bar-text.clickable:hover {
            color: var(--text-primary);
        }

        /* Content inner */
        .content-inner {
            flex: 1;
            overflow-y: auto;
            overflow-x: hidden;
        }

        .content-inner.live {
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }

        /* Onboarding fills everything */
        .fullscreen {
            position: fixed;
            inset: 0;
            z-index: 100;
            background: var(--bg-app);
        }

        ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }

        ::-webkit-scrollbar-track {
            background: transparent;
        }

        ::-webkit-scrollbar-thumb {
            background: var(--border-strong);
            border-radius: 3px;
        }

        ::-webkit-scrollbar-thumb:hover {
            background: #444444;
        }
    `;

    static properties = {
        currentView: { type: String },
        statusText: { type: String },
        startTime: { type: Number },
        isRecording: { type: Boolean },
        sessionActive: { type: Boolean },
        selectedProfile: { type: String },
        selectedLanguage: { type: String },
        responses: { type: Array },
        currentResponseIndex: { type: Number },
        selectedScreenshotInterval: { type: String },
        selectedImageQuality: { type: String },
        layoutMode: { type: String },
        _viewInstances: { type: Object, state: true },
        _isClickThrough: { state: true },
        _awaitingNewResponse: { state: true },
        shouldAnimateResponse: { type: Boolean },
        _storageLoaded: { state: true },
        _updateAvailable: { state: true },
        _updateStatusText: { state: true },
        _updateProgress: { state: true },
        _isUpdating: { state: true },
        _liveTranscription: { state: true },
        _whisperDownloading: { state: true },
        _localAiDownloadProgress: { state: true },
        _theme: { state: true },
        _opacity: { state: true },
    };

    constructor() {
        super();
        this.currentView = 'main';
        this.statusText = '';
        this.startTime = null;
        this.isRecording = false;
        this.sessionActive = false;
        this.selectedProfile = 'interview';
        this.selectedLanguage = 'en-US';
        this.selectedScreenshotInterval = '5';
        this.selectedImageQuality = 'medium';
        this.layoutMode = 'normal';
        this.responses = [];
        this.currentResponseIndex = -1;
        this._viewInstances = new Map();
        this._isClickThrough = false;
        this._awaitingNewResponse = false;
        this._currentResponseIsComplete = true;
        this.shouldAnimateResponse = false;
        this._storageLoaded = false;
        this._timerInterval = null;
        this._updateAvailable = false;
        this._updateStatusText = '';
        this._updateProgress = null;
        this._isUpdating = false;
        this._liveTranscription = '';
        this._whisperDownloading = false;
        this._localAiDownloadProgress = { active: false, label: '', percentage: null };
        this._localVersion = '';
        this._theme = 'dark';
        this._opacity = 0.8;

        this._loadFromStorage();
        this._checkForUpdates();
    }

    async _checkForUpdates() {
        try {
            this._localVersion = await cheatingDaddy.getVersion();
            this.requestUpdate();

            const remoteVersion = await cheatingDaddy.getLatestVersion();
            if (cheatingDaddy.isNewerVersion(remoteVersion, this._localVersion)) {
                this._updateAvailable = true;
                this.requestUpdate();
            }
        } catch (e) {
            // silently ignore
        }
    }

    async _loadFromStorage() {
        try {
            const [config, prefs] = await Promise.all([cheatingDaddy.storage.getConfig(), cheatingDaddy.storage.getPreferences()]);

            this.currentView = config.onboarded ? 'main' : 'onboarding';
            this.selectedProfile = prefs.selectedProfile || 'interview';
            this.selectedLanguage = prefs.selectedLanguage || 'en-US';
            this.selectedScreenshotInterval = prefs.selectedScreenshotInterval || '5';
            this.selectedImageQuality = prefs.selectedImageQuality || 'medium';
            this.layoutMode = config.layout || 'normal';
            this._theme = prefs.theme || 'dark';
            this._opacity = prefs.backgroundTransparency ?? 0.8;

            this._storageLoaded = true;
            this.requestUpdate();
        } catch (error) {
            console.error('Error loading from storage:', error);
            this._storageLoaded = true;
            this.requestUpdate();
        }
    }

    connectedCallback() {
        super.connectedCallback();

        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            this._onNewResponse = (_, response) => this.addNewResponse(response);
            this._onUpdateResponse = (_, response) => this.updateCurrentResponse(response);
            this._onUpdateStatus = (_, status) => this.setStatus(status);
            this._onClickThroughToggled = (_, isEnabled) => {
                this._isClickThrough = isEnabled;
            };
            this._onReconnectFailed = (_, data) => this.addNewResponse(data.message);
            this._onWhisperDownloading = (_, downloading) => {
                this._whisperDownloading = downloading;
            };
            this._onLocalAiDownloadProgress = (_, progress) => {
                this._localAiDownloadProgress = progress;
            };
            this._onUpdaterStatus = (_, status) => {
                if (!status) return;
                this._updateStatusText = status.message || '';
                this._updateProgress = typeof status.percentage === 'number' ? status.percentage : null;
                if (status.state === 'downloading' || status.state === 'installing' || status.state === 'checking') {
                    this._isUpdating = true;
                } else {
                    this._isUpdating = false;
                    if (status.state === 'up-to-date' || status.state === 'error') {
                        this._updateProgress = null;
                    }
                }
            };
            this._onOpacityChanged = (_, newOpacity) => {
                if (typeof newOpacity !== 'number' || !Number.isFinite(newOpacity)) return;
                this._opacity = newOpacity;
                try {
                    const colors = cheatingDaddy.theme.get(this._theme);
                    cheatingDaddy.theme.applyBackgrounds(colors.background, this._opacity);
                } catch (_) {}
                this.requestUpdate();
            };
            this._onLiveTranscription = (_, text) => {
                this._liveTranscription = typeof text === 'string' ? text : '';
            };

            ipcRenderer.on('new-response', this._onNewResponse);
            ipcRenderer.on('update-response', this._onUpdateResponse);
            ipcRenderer.on('update-status', this._onUpdateStatus);
            ipcRenderer.on('click-through-toggled', this._onClickThroughToggled);
            ipcRenderer.on('reconnect-failed', this._onReconnectFailed);
            ipcRenderer.on('whisper-downloading', this._onWhisperDownloading);
            ipcRenderer.on('local-ai-download-progress', this._onLocalAiDownloadProgress);
            ipcRenderer.on('updater:status', this._onUpdaterStatus);
            ipcRenderer.on('opacity-changed', this._onOpacityChanged);
            ipcRenderer.on('live-transcription', this._onLiveTranscription);
        }
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._stopTimer();
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            if (this._onNewResponse) ipcRenderer.removeListener('new-response', this._onNewResponse);
            if (this._onUpdateResponse) ipcRenderer.removeListener('update-response', this._onUpdateResponse);
            if (this._onUpdateStatus) ipcRenderer.removeListener('update-status', this._onUpdateStatus);
            if (this._onClickThroughToggled) ipcRenderer.removeListener('click-through-toggled', this._onClickThroughToggled);
            if (this._onReconnectFailed) ipcRenderer.removeListener('reconnect-failed', this._onReconnectFailed);
            if (this._onWhisperDownloading) ipcRenderer.removeListener('whisper-downloading', this._onWhisperDownloading);
            if (this._onLocalAiDownloadProgress) ipcRenderer.removeListener('local-ai-download-progress', this._onLocalAiDownloadProgress);
            if (this._onUpdaterStatus) ipcRenderer.removeListener('updater:status', this._onUpdaterStatus);
            if (this._onLiveTranscription) ipcRenderer.removeListener('live-transcription', this._onLiveTranscription);
        }
    }

    async _installUpdate() {
        if (this._isUpdating) return;
        this._isUpdating = true;
        this._updateStatusText = 'Starting update...';
        try {
            const res = await cheatingDaddy.installUpdate();
            if (res && !res.success && res.error) {
                this._updateStatusText = `Update failed: ${res.error}`;
                this._isUpdating = false;
            }
        } catch (err) {
            this._updateStatusText = `Update failed: ${err.message}`;
            this._isUpdating = false;
        }
    }

    // ── Timer ──

    _startTimer() {
        this._stopTimer();
        if (this.startTime) {
            this._timerInterval = setInterval(() => this.requestUpdate(), 1000);
        }
    }

    _stopTimer() {
        if (this._timerInterval) {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
    }

    getElapsedTime() {
        if (!this.startTime) return '0:00';
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const h = Math.floor(elapsed / 3600);
        const m = Math.floor((elapsed % 3600) / 60);
        const s = elapsed % 60;
        const pad = n => String(n).padStart(2, '0');
        if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
        return `${m}:${pad(s)}`;
    }

    // ── Status & Responses ──

    setStatus(text) {
        this.statusText = text;
        if (text.includes('Ready') || text.includes('Listening') || text.includes('Error')) {
            this._currentResponseIsComplete = true;
        }
    }

    addNewResponse(response) {
        const wasOnLatest = this.currentResponseIndex === this.responses.length - 1;
        this.responses = [...this.responses, response];
        if (wasOnLatest || this.currentResponseIndex === -1) {
            this.currentResponseIndex = this.responses.length - 1;
        }
        this._awaitingNewResponse = false;
        this.requestUpdate();
    }

    updateCurrentResponse(response) {
        if (this.responses.length > 0) {
            this.responses = [...this.responses.slice(0, -1), response];
        } else {
            this.addNewResponse(response);
        }
        this.requestUpdate();
    }

    // ── Navigation ──

    navigate(view) {
        this.currentView = view;
        this.requestUpdate();
    }

    async handleEndSession() {
        if (this.currentView === 'assistant') {
            cheatingDaddy.stopCapture();
            if (window.require) {
                const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
                await ipcRenderer.invoke('close-session');
            }
            this.sessionActive = false;
            this._stopTimer();
            this.currentView = 'main';
        }
    }

    async handleClose() {
        // Red traffic light or close action hides overlay to background behind terminal
        await this.handleHideToggle();
    }

    async _handleMinimize() {
        await this.handleHideToggle();
    }

    async _handleMaximize() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('window-maximize');
        }
    }

    async _handleAutoSize() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('window-autosize');
        }
    }

    async handleHideToggle() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('toggle-window-visibility');
        }
    }

    // ── Session start ──

    async handleStart() {
        const prefs = await cheatingDaddy.storage.getPreferences();
        const providerMode = prefs.providerMode || 'byok';

        if (providerMode === 'cloud') {
            const creds = await cheatingDaddy.storage.getCredentials();
            if (!creds.cloudToken || creds.cloudToken.trim() === '') {
                const mainView = this.shadowRoot.querySelector('main-view');
                if (mainView && mainView.triggerApiKeyError) {
                    mainView.triggerApiKeyError();
                }
                return;
            }

            const success = await cheatingDaddy.initializeCloud(this.selectedProfile);
            if (!success) {
                const mainView = this.shadowRoot.querySelector('main-view');
                if (mainView && mainView.triggerApiKeyError) {
                    mainView.triggerApiKeyError();
                }
                return;
            }
        } else if (providerMode === 'local') {
            const success = await cheatingDaddy.initializeLocal(this.selectedProfile);
            if (!success) {
                const mainView = this.shadowRoot.querySelector('main-view');
                if (mainView && mainView.triggerApiKeyError) {
                    mainView.triggerApiKeyError();
                }
                return;
            }
        } else {
            const apiKey = await cheatingDaddy.storage.getApiKey();
            const groqKey = await cheatingDaddy.storage.getGroqApiKey();
            const openrouterKey = await cheatingDaddy.storage.getOpenRouterApiKey();
            const directCredentials = await cheatingDaddy.storage.getCredentials();
            const liveAudioEnabled = prefs.liveAudioEnabled === true;

            const licenseKey = (directCredentials.licenseKey || '').trim();
            if (licenseKey) {
                const check = await cheatingDaddy.verifyLicense(licenseKey).catch(() => ({ valid: false, error: 'Could not verify license key' }));
                if (!check || !check.valid) {
                    this.setStatus(check?.error || 'License inactive or monthly cap reached — renew at beinghonest.here/#pricing');
                    const mainView = this.shadowRoot.querySelector('main-view');
                    if (mainView && mainView.triggerApiKeyError) {
                        mainView.triggerApiKeyError();
                    }
                    return;
                }
                this.setStatus(`Ready (${check.remaining}/${check.limit} left)`);
            } else if (!apiKey && !groqKey && !openrouterKey && !directCredentials.xaiApiKey && !directCredentials.deepseekApiKey) {
                this.setStatus('Enter a HONEST license key (beinghonest.here/#pricing)');
                const mainView = this.shadowRoot.querySelector('main-view');
                if (mainView && mainView.triggerApiKeyError) {
                    mainView.triggerApiKeyError();
                }
                return;
            } else if (liveAudioEnabled && (!apiKey || apiKey === '') && !groqKey) {
                this.setStatus('Add a Gemini or Groq API key in Home → API Keys (Optional) for Live Audio');
                const mainView = this.shadowRoot.querySelector('main-view');
                if (mainView && mainView.triggerApiKeyError) {
                    mainView.triggerApiKeyError();
                }
                return;
            }

            // Live audio only runs in interview mode; exam/screenshot modes never touch audio permissions
            const isInterviewMode = this.selectedProfile === 'interview';
            if (isInterviewMode && liveAudioEnabled && apiKey) {
                await cheatingDaddy.initializeGemini(this.selectedProfile, this.selectedLanguage);
            } else if (isInterviewMode && groqKey) {
                this.setStatus('Listening (Whisper STT)...');
            } else if (!licenseKey) {
                this.setStatus('Ready');
            }
        }

        cheatingDaddy.startCapture(this.selectedScreenshotInterval, this.selectedImageQuality);
        this.responses = [];
        this.currentResponseIndex = -1;
        this.startTime = Date.now();
        this.sessionActive = true;
        this.currentView = 'assistant';
        this._startTimer();
    }

    async handleCancelLocalDownload() {
        await cheatingDaddy.cancelLocalInitialization();
    }

    async handleAPIKeyHelp() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('open-external', 'https://github.com/dhairyajangir/honest');
        }
    }

    async handleGroqAPIKeyHelp() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('open-external', 'https://console.groq.com/keys');
        }
    }

    // ── Settings handlers ──

    async handleProfileChange(profile) {
        this.selectedProfile = profile;
        await cheatingDaddy.storage.updatePreference('selectedProfile', profile);
    }

    async handleLanguageChange(language) {
        this.selectedLanguage = language;
        await cheatingDaddy.storage.updatePreference('selectedLanguage', language);
    }

    async handleScreenshotIntervalChange(interval) {
        this.selectedScreenshotInterval = interval;
        await cheatingDaddy.storage.updatePreference('selectedScreenshotInterval', interval);
    }

    async handleImageQualityChange(quality) {
        this.selectedImageQuality = quality;
        await cheatingDaddy.storage.updatePreference('selectedImageQuality', quality);
    }

    async handleLayoutModeChange(layoutMode) {
        this.layoutMode = layoutMode;
        await cheatingDaddy.storage.updateConfig('layout', layoutMode);
        this.requestUpdate();
    }

    async handleExternalLinkClick(url) {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        if (ipcRenderer) {
            await ipcRenderer.invoke('open-external', url);
        }
    }

    async handleSendText(message) {
        const result = await window.cheatingDaddy.sendTextMessage(message);
        if (!result.success) {
            this.setStatus('Error sending message: ' + result.error);
        } else {
            this.setStatus('Message sent...');
            this._awaitingNewResponse = true;
        }
    }

    handleResponseIndexChanged(e) {
        this.currentResponseIndex = e.detail.index;
        this.shouldAnimateResponse = false;
        this.requestUpdate();
    }

    handleOnboardingComplete() {
        this.currentView = 'main';
    }

    updated(changedProperties) {
        super.updated(changedProperties);

        if (changedProperties.has('currentView') && window.require) {
            const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
            ipcRenderer.send('view-changed', this.currentView);
        }
    }

    // ── Helpers ──

    _isLiveMode() {
        return this.currentView === 'assistant';
    }

    // ── Render ──

    renderCurrentView() {
        switch (this.currentView) {
            case 'onboarding':
                return html`
                    <onboarding-view .onComplete=${() => this.handleOnboardingComplete()} .onClose=${() => this.handleClose()}></onboarding-view>
                `;

            case 'main':
                return html`
                    <main-view
                        .selectedProfile=${this.selectedProfile}
                        .onProfileChange=${p => this.handleProfileChange(p)}
                        .onStart=${() => this.handleStart()}
                        .onExternalLink=${url => this.handleExternalLinkClick(url)}
                        .whisperDownloading=${this._whisperDownloading}
                        .downloadProgress=${this._localAiDownloadProgress}
                        .onCancelDownload=${() => this.handleCancelLocalDownload()}
                    ></main-view>
                `;

            case 'ai-customize':
                return html`
                    <ai-customize-view
                        .selectedProfile=${this.selectedProfile}
                        .onProfileChange=${p => this.handleProfileChange(p)}
                    ></ai-customize-view>
                `;

            case 'customize':
                return html`
                    <customize-view
                        .selectedProfile=${this.selectedProfile}
                        .selectedLanguage=${this.selectedLanguage}
                        .selectedScreenshotInterval=${this.selectedScreenshotInterval}
                        .selectedImageQuality=${this.selectedImageQuality}
                        .layoutMode=${this.layoutMode}
                        .onProfileChange=${p => this.handleProfileChange(p)}
                        .onLanguageChange=${l => this.handleLanguageChange(l)}
                        .onScreenshotIntervalChange=${i => this.handleScreenshotIntervalChange(i)}
                        .onImageQualityChange=${q => this.handleImageQualityChange(q)}
                        .onLayoutModeChange=${lm => this.handleLayoutModeChange(lm)}
                    ></customize-view>
                `;

            case 'help':
                return html`<help-view .onExternalLinkClick=${url => this.handleExternalLinkClick(url)}></help-view>`;

            case 'history':
                return html`<history-view></history-view>`;

            case 'assistant':
                return html`
                    <assistant-view
                        .responses=${this.responses}
                        .currentResponseIndex=${this.currentResponseIndex}
                        .selectedProfile=${this.selectedProfile}
                        .liveTranscription=${this._liveTranscription}
                        .onSendText=${msg => this.handleSendText(msg)}
                        .shouldAnimateResponse=${this.shouldAnimateResponse}
                        @response-index-changed=${this.handleResponseIndexChanged}
                        @response-animation-complete=${() => {
                            this.shouldAnimateResponse = false;
                            this._currentResponseIsComplete = true;
                            this.requestUpdate();
                        }}
                    ></assistant-view>
                `;

            default:
                return html`<div>Unknown view: ${this.currentView}</div>`;
        }
    }

    renderSidebar() {
        const items = [
            {
                id: 'main',
                label: 'Home',
                icon: html`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                        <path
                            d="m19 8.71l-5.333-4.148a2.666 2.666 0 0 0-3.274 0L5.059 8.71a2.67 2.67 0 0 0-1.029 2.105v7.2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.2c0-.823-.38-1.6-1.03-2.105"
                        />
                        <path d="M16 15c-2.21 1.333-5.792 1.333-8 0" />
                    </g>
                </svg>`,
            },
            {
                id: 'ai-customize',
                label: 'AI Customization',
                icon: html`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                    <path
                        fill="none"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 3v7h6l-8 11v-7H5z"
                    />
                </svg>`,
            },
            {
                id: 'history',
                label: 'History',
                icon: html`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                        <path
                            d="M10 20.777a9 9 0 0 1-2.48-.969M14 3.223a9.003 9.003 0 0 1 0 17.554m-9.421-3.684a9 9 0 0 1-1.227-2.592M3.124 10.5c.16-.95.468-1.85.9-2.675l.169-.305m2.714-2.941A9 9 0 0 1 10 3.223"
                        />
                        <path d="M12 8v4l3 3" />
                    </g>
                </svg>`,
            },
            {
                id: 'customize',
                label: 'Settings',
                icon: html`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                        <path
                            d="M19.875 6.27A2.23 2.23 0 0 1 21 8.218v7.284c0 .809-.443 1.555-1.158 1.948l-6.75 4.27a2.27 2.27 0 0 1-2.184 0l-6.75-4.27A2.23 2.23 0 0 1 3 15.502V8.217c0-.809.443-1.554 1.158-1.947l6.75-3.98a2.33 2.33 0 0 1 2.25 0l6.75 3.98z"
                        />
                        <path d="M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0" />
                    </g>
                </svg>`,
            },
            {
                id: 'help',
                label: 'Help',
                icon: html`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
                        <path d="M12 3c7.2 0 9 1.8 9 9s-1.8 9-9 9s-9-1.8-9-9s1.8-9 9-9m0 13v.01" />
                        <path d="M12 13a2 2 0 0 0 .914-3.782a1.98 1.98 0 0 0-2.414.483" />
                    </g>
                </svg>`,
            },
        ];

        return html`
            <div class="sidebar ${this._isLiveMode() ? 'hidden' : ''}">
                <div class="sidebar-brand" aria-hidden="true"></div>
                <nav class="sidebar-nav">
                    ${items.map(
                        item => html`
                            <button
                                class="nav-item ${this.currentView === item.id ? 'active' : ''}"
                                @click=${() => this.navigate(item.id)}
                                title=${item.label}
                            >
                                ${item.icon} ${item.label}
                            </button>
                        `
                    )}
                </nav>
                <div class="sidebar-footer">
                    <div class="version-text">v${this._localVersion}</div>
                </div>
            </div>
        `;
    }

    renderLiveBar() {
        if (!this._isLiveMode()) return '';

        const profileLabels = {
            interview: 'Interview',
            coding: 'Coding',
            versatile_exam: 'Versatile Exam',
            exam: 'Exam',
            sales: 'Sales Call',
            meeting: 'Meeting',
            presentation: 'Presentation',
            negotiation: 'Negotiation',
        };

        return html`
            <div class="live-bar">
                <div class="live-bar-left">
                    <button class="live-bar-back" @click=${() => this.handleEndSession()} title="End session">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path
                                fill-rule="evenodd"
                                d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.832 10l3.938 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z"
                                clip-rule="evenodd"
                            />
                        </svg>
                    </button>
                </div>
                <div class="live-bar-center">${profileLabels[this.selectedProfile] || 'Session'}</div>
                <div class="live-bar-right">
                    ${this.statusText ? html`<span class="live-bar-text">${this.statusText}</span>` : ''}
                    <span class="live-bar-text">${this.getElapsedTime()}</span>
                    ${this._isClickThrough ? html`<span class="live-bar-text">[click through]</span>` : ''}
                    <span class="live-bar-text clickable" @click=${() => this.handleHideToggle()}>[hide]</span>
                </div>
            </div>
        `;
    }

    async _toggleThemeMode() {
        const nextTheme = this._theme === 'light' ? 'dark' : 'light';
        this._theme = nextTheme;
        try {
            await cheatingDaddy.theme.save(nextTheme);
            const colors = cheatingDaddy.theme.get(nextTheme);
            cheatingDaddy.theme.applyBackgrounds(colors.background, this._opacity);
        } catch (e) {
            console.error('Failed to toggle theme:', e);
        }
        this.requestUpdate();
    }

    async _handleQuickOpacityChange(e) {
        const val = parseFloat(e.target.value);
        this._opacity = Number.isFinite(val) ? val : 0.8;
        try {
            await cheatingDaddy.storage.updatePreference('backgroundTransparency', this._opacity);
            const colors = cheatingDaddy.theme.get(this._theme);
            cheatingDaddy.theme.applyBackgrounds(colors.background, this._opacity);
        } catch (err) {
            console.error('Failed to update opacity:', err);
        }
        this.requestUpdate();
    }

    async _handleCheckAndInstallUpdate() {
        if (this._isUpdating) return;
        this._isUpdating = true;
        this._updateStatusText = 'Checking…';
        this.requestUpdate();
        try {
            const res = await cheatingDaddy.installUpdate();
            if (res && res.upToDate) {
                this._updateStatusText = `Up to date (v${res.latestVersion})`;
                this._isUpdating = false;
            } else if (res && !res.success && res.error) {
                this._updateStatusText = `Update failed`;
                this._isUpdating = false;
            }
        } catch (err) {
            this._updateStatusText = `Update failed`;
            this._isUpdating = false;
        }
        this.requestUpdate();
        setTimeout(() => {
            if (!this._isUpdating) {
                this._updateStatusText = '';
                this.requestUpdate();
            }
        }, 4000);
    }

    async _quitApp() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        await ipcRenderer?.invoke('quit-application');
    }

    render() {
        // Onboarding is fullscreen, no sidebar
        if (this.currentView === 'onboarding') {
            return html` <div class="fullscreen">${this.renderCurrentView()}</div> `;
        }

        const isLive = this._isLiveMode();

        return html`
            <div class="app-shell">
                <div class="top-drag-bar ${isLive ? 'hidden' : ''}">
                    <div class="top-left-actions">
                        <button
                            class="top-icon-btn quit"
                            @click=${() => this._quitApp()}
                            title="Quit App"
                            aria-label="Quit App"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                                <line x1="12" y1="2" x2="12" y2="12" />
                            </svg>
                        </button>
                        <button
                            class="top-icon-btn"
                            @click=${() => this.handleOpenExternal('https://github.com/dhairyajangir/honest')}
                            title="Open HONEST on GitHub"
                            aria-label="Open GitHub"
                        >
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                            </svg>
                        </button>
                        ${
                            this._updateAvailable || this._isUpdating || this._updateStatusText
                                ? html`
                                      <button
                                          class="top-icon-btn"
                                          ?disabled=${this._isUpdating}
                                          @click=${() => this._handleCheckAndInstallUpdate()}
                                          title=${this._updateStatusText || 'Install Available Update'}
                                          aria-label="Install Available Update"
                                      >
                                          ${
                                              this._isUpdating
                                                  ? (() => {
                                                        const r = 9;
                                                        const circ = 2 * Math.PI * r;
                                                        const hasPct = typeof this._updateProgress === 'number';
                                                        const pct = hasPct ? Math.max(0, Math.min(100, this._updateProgress)) : 28;
                                                        const offset = circ * (1 - pct / 100);
                                                        return html`
                                                            <svg
                                                                class="update-ring-svg ${hasPct ? '' : 'indeterminate'}"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <circle
                                                                    cx="12"
                                                                    cy="12"
                                                                    r=${r}
                                                                    fill="none"
                                                                    stroke="rgba(128,128,128,0.28)"
                                                                    stroke-width="2.5"
                                                                />
                                                                <circle
                                                                    cx="12"
                                                                    cy="12"
                                                                    r=${r}
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    stroke-width="2.5"
                                                                    stroke-linecap="round"
                                                                    stroke-dasharray=${circ.toFixed(2)}
                                                                    stroke-dashoffset=${offset.toFixed(2)}
                                                                />
                                                            </svg>
                                                        `;
                                                    })()
                                                  : html`
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                            <polyline points="7 10 12 15 17 10" />
                                                            <line x1="12" y1="15" x2="12" y2="3" />
                                                        </svg>
                                                    `
                                          }
                                      </button>
                                  `
                                : ''
                        }
                    </div>
                    <div class="drag-region"></div>
                    <div style="-webkit-app-region: no-drag; padding-right: 12px; display: flex; align-items: center; gap: 6px;">
                        <div class="appearance-control" style="margin-right: 0;">
                            <button
                                class="theme-icon-btn"
                                @click=${() => this._toggleThemeMode()}
                                title=${this._theme === 'light' ? 'Switch to Dark Mode (Hover for Opacity)' : 'Switch to Light Mode (Hover for Opacity)'}
                                aria-label="Toggle Light/Dark theme"
                            >
                                ${
                                    this._theme === 'light'
                                        ? html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
                                        : html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`
                                }
                            </button>
                            <div class="opacity-popover">
                                <div class="opacity-popover-head">
                                    <span>Opacity</span>
                                    <span class="opacity-popover-val">${Math.round((this._opacity ?? 0.8) * 100)}%</span>
                                </div>
                                <input
                                    class="opacity-slider"
                                    style="--pct: ${Math.round((this._opacity ?? 0.8) * 100)}%"
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.01"
                                    .value=${this._opacity ?? 0.8}
                                    @input=${e => this._handleQuickOpacityChange(e)}
                                />
                            </div>
                        </div>
                        <button
                            class="top-icon-btn"
                            @click=${() => this._handleAutoSize()}
                            title="Auto-size window"
                            aria-label="Auto-size window"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="15 3 21 3 21 9" />
                                <polyline points="9 21 3 21 3 15" />
                                <line x1="21" y1="3" x2="14" y2="10" />
                                <line x1="3" y1="21" x2="10" y2="14" />
                            </svg>
                        </button>
                        <button
                            class="top-icon-btn"
                            @click=${() => this.handleHideToggle()}
                            title="Hide overlay (${cheatingDaddy.isMacOS ? 'Cmd+\\' : 'Ctrl+\\'})"
                            aria-label="Hide overlay"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                <line x1="2" y1="2" x2="22" y2="22" />
                            </svg>
                        </button>
                    </div>
                </div>
                ${this.renderSidebar()}
                <div class="content">
                    ${isLive ? this.renderLiveBar() : ''}
                    <div class="content-inner ${isLive ? 'live' : ''}">${this.renderCurrentView()}</div>
                </div>
            </div>
        `;
    }
}

customElements.define('cheating-daddy-app', CheatingDaddyApp);
