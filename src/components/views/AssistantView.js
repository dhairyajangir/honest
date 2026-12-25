import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';

export class AssistantView extends LitElement {
    static styles = css`
        :host {
            height: 100%;
            display: flex;
            flex-direction: column;
        }

        * {
            font-family: var(--font);
            cursor: default;
        }

        /* ── Response area ── */

        .response-container {
            flex: 1;
            overflow-y: auto;
            font-size: var(--response-font-size, 15px);
            line-height: 1.65;
            background: var(--bg-app);
            padding: 20px 26px;
            scroll-behavior: smooth;
            user-select: text;
            cursor: text;
            color: var(--text-primary);
        }

        .response-container * {
            user-select: text;
            cursor: text;
        }

        .response-container a {
            cursor: pointer;
        }

        .response-container [data-word] {
            display: inline-block;
        }

        /* ── Markdown ── */

        .response-container h1,
        .response-container h2,
        .response-container h3,
        .response-container h4,
        .response-container h5,
        .response-container h6 {
            margin: 1em 0 0.5em 0;
            color: var(--text-primary);
            font-weight: var(--font-weight-semibold);
        }

        .response-container h1 {
            font-size: 1.5em;
        }
        .response-container h2 {
            font-size: 1.3em;
        }
        .response-container h3 {
            font-size: 1.15em;
        }
        .response-container h4 {
            font-size: 1.05em;
        }
        .response-container h5,
        .response-container h6 {
            font-size: 1em;
        }

        .response-container p {
            margin: 0.6em 0;
            color: var(--text-primary);
        }

        .response-container ul,
        .response-container ol {
            margin: 0.6em 0;
            padding-left: 1.5em;
            color: var(--text-primary);
        }

        .response-container li {
            margin: 0.3em 0;
        }

        .response-container blockquote {
            margin: 0.8em 0;
            padding: 0.6em 1em;
            border-left: 3px solid var(--accent);
            background: var(--bg-surface);
            border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
        }

        .response-container code {
            background: var(--bg-elevated);
            padding: 0.15em 0.4em;
            border-radius: var(--radius-sm);
            font-family: var(--font-mono);
            font-size: 0.85em;
        }

        .response-container pre {
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-md);
            padding: var(--space-md);
            overflow-x: auto;
            margin: 0.8em 0;
        }

        .response-container pre code {
            background: none;
            padding: 0;
        }

        .response-container a {
            color: var(--accent);
            text-decoration: underline;
            text-underline-offset: 2px;
        }

        .response-container strong,
        .response-container b {
            font-weight: var(--font-weight-semibold);
        }

        .response-container hr {
            border: none;
            border-top: 1px solid var(--border);
            margin: 1.5em 0;
        }

        .response-container table {
            border-collapse: collapse;
            width: 100%;
            margin: 0.8em 0;
        }

        .response-container th,
        .response-container td {
            border: 1px solid var(--border);
            padding: var(--space-sm);
            text-align: left;
        }

        .response-container th {
            background: var(--bg-surface);
            font-weight: var(--font-weight-semibold);
        }

        .response-container::-webkit-scrollbar {
            width: 6px;
        }

        .response-container::-webkit-scrollbar-track {
            background: transparent;
        }

        .response-container::-webkit-scrollbar-thumb {
            background: var(--border-strong);
            border-radius: 3px;
        }

        .response-container::-webkit-scrollbar-thumb:hover {
            background: #444444;
        }

        /* ── Response navigation strip ── */

        /* ── Response navigation and action strip ── */

        .response-actions-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px var(--space-md);
            background: var(--bg-surface);
            border-top: 1px solid var(--border);
            gap: var(--space-sm);
        }

        .response-actions-left {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 6px;
        }

        .autowrite-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: var(--bg-elevated);
            border: 1px solid var(--border);
            color: var(--text-primary);
            font-size: var(--font-size-xs);
            font-family: var(--font-mono);
            padding: 4px 10px;
            border-radius: 100px;
            cursor: pointer;
            transition: all 0.2s ease;
        }

        .autowrite-btn:hover {
            border-color: var(--accent);
            background: var(--bg-hover);
        }

        .autowrite-btn.writing {
            background: rgba(239, 68, 68, 0.15);
            border-color: #ef4444;
            color: #ef4444;
        }

        .autowrite-stop-tag {
            font-size: 9px;
            background: rgba(239, 68, 68, 0.3);
            padding: 1px 4px;
            border-radius: 3px;
            margin-left: 2px;
        }

        .writing-pulse {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #ef4444;
            display: inline-block;
            animation: pulse 1s infinite alternate;
        }

        @keyframes pulse {
            0% {
                transform: scale(0.8);
                opacity: 0.6;
            }
            100% {
                transform: scale(1.2);
                opacity: 1;
            }
        }

        .action-pill-btn {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: transparent;
            border: 1px solid var(--border);
            color: var(--text-muted);
            font-size: var(--font-size-xs);
            font-family: var(--font-mono);
            padding: 4px 8px;
            border-radius: 100px;
            cursor: pointer;
            transition: all 0.2s ease;
        }

        .action-pill-btn:hover {
            color: var(--text-primary);
            border-color: var(--text-secondary);
        }

        .action-pill-btn.hover-preview {
            color: var(--text-primary);
            border-color: var(--text-primary);
            background: rgba(255, 255, 255, 0.08);
        }

        .action-pill-btn.active {
            color: var(--text-primary);
            border-color: var(--accent, var(--text-primary));
            background: var(--bg-elevated);
            font-weight: 600;
        }

        .autowrite-btn.hover-arming {
            border-color: var(--text-primary);
            color: var(--text-primary);
            background: rgba(255, 255, 255, 0.08);
        }

        .response-nav-pills {
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .response-container pre {
            position: relative;
            padding-top: 36px;
        }

        .code-header-bar {
            position: absolute;
            top: 6px;
            right: 8px;
            display: flex;
            align-items: center;
            gap: 6px;
            z-index: 2;
        }

        .code-bar-btn {
            background: var(--bg-elevated);
            border: 1px solid var(--border);
            color: var(--text-secondary);
            font-size: 11px;
            font-family: var(--font-mono);
            padding: 2px 8px;
            border-radius: var(--radius-sm);
            cursor: pointer;
            transition: all 0.15s ease;
        }

        .code-bar-btn:hover {
            color: var(--text-primary);
            border-color: var(--accent);
        }

        .response-nav {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-sm);
            padding: var(--space-xs) var(--space-md);
            border-top: 1px solid var(--border);
            background: var(--bg-app);
        }

        .nav-btn {
            background: none;
            border: none;
            color: var(--text-muted);
            cursor: pointer;
            padding: var(--space-xs);
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            transition: color var(--transition);
        }

        .nav-btn:hover:not(:disabled) {
            color: var(--text-primary);
        }

        .nav-btn:disabled {
            opacity: 0.25;
            cursor: default;
        }

        .nav-btn svg {
            width: 14px;
            height: 14px;
        }

        .response-counter {
            font-size: var(--font-size-xs);
            color: var(--text-muted);
            font-family: var(--font-mono);
            min-width: 40px;
            text-align: center;
        }

        /* ── Bottom input bar ── */

        .input-bar {
            display: flex;
            align-items: center;
            gap: var(--space-sm);
            padding: 10px var(--space-md) 14px;
            background: var(--bg-app);
            border: none;
        }

        .input-bar-inner {
            display: flex;
            align-items: center;
            flex: 1;
            background: var(--bg-surface);
            border: none;
            border-radius: var(--radius-pill);
            padding: 0 14px;
            height: 36px;
            transition: background var(--transition);
        }

        .input-bar-inner:focus-within {
            background: var(--bg-elevated);
        }

        .input-bar-inner input {
            flex: 1;
            background: none;
            color: var(--text-primary);
            border: none;
            padding: 0;
            font-size: var(--font-size-sm);
            font-family: var(--font);
            height: 100%;
            outline: none;
        }

        .input-bar-inner input::placeholder {
            color: var(--text-muted);
        }

        .analyze-btn {
            position: relative;
            background: var(--bg-elevated);
            border: 1px solid var(--border);
            color: var(--text-primary);
            cursor: pointer;
            font-size: var(--font-size-xs);
            font-family: var(--font-mono);
            white-space: nowrap;
            padding: var(--space-xs) var(--space-md);
            border-radius: 100px;
            height: 32px;
            display: flex;
            align-items: center;
            gap: 4px;
            transition:
                border-color 0.4s ease,
                background var(--transition);
            flex-shrink: 0;
            overflow: hidden;
        }

        .analyze-btn:hover:not(.analyzing) {
            border-color: var(--accent);
            background: var(--bg-surface);
        }

        .analyze-btn.analyzing {
            cursor: default;
            border-color: transparent;
        }

        .analyze-btn-content {
            display: flex;
            align-items: center;
            gap: 4px;
            transition: opacity 0.4s ease;
            z-index: 1;
            position: relative;
        }

        .analyze-btn.analyzing .analyze-btn-content {
            opacity: 0;
        }

        .analyze-canvas {
            position: absolute;
            inset: -1px;
            width: calc(100% + 2px);
            height: calc(100% + 2px);
            pointer-events: none;
        }

        /* ── Context Window Panel ── */
        .context-window-panel {
            background: var(--bg-surface);
            border-top: 1px solid var(--border);
            padding: 8px 12px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            animation: fadeIn 0.2s ease-out;
        }

        .context-window-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 11px;
            color: var(--text-secondary);
        }

        .context-window-title {
            display: flex;
            align-items: center;
            gap: 6px;
            font-family: var(--font-mono);
        }

        .context-window-title svg {
            color: var(--accent);
            flex-shrink: 0;
        }

        .context-window-actions {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .context-btn-text {
            background: transparent;
            border: none;
            color: var(--text-muted);
            font-size: 10px;
            cursor: pointer;
            font-family: var(--font-mono);
            padding: 2px 6px;
            border-radius: var(--radius-sm);
            transition: all 0.2s;
        }

        .context-btn-text:hover {
            color: #ef4444;
            background: rgba(239, 68, 68, 0.1);
        }

        .context-thumbnail-strip {
            display: flex;
            align-items: center;
            gap: 8px;
            overflow-x: auto;
            padding: 2px 0 4px 0;
            scrollbar-width: thin;
        }

        .context-card {
            position: relative;
            width: 76px;
            flex-shrink: 0;
            background: var(--bg-elevated);
            border: 1px solid var(--border);
            border-radius: var(--radius-sm);
            overflow: hidden;
            cursor: pointer;
            transition:
                transform 0.15s,
                border-color 0.15s;
        }

        .context-card:hover {
            border-color: var(--accent);
            transform: translateY(-1px);
        }

        .context-card-thumb-wrap {
            position: relative;
            width: 100%;
            height: 46px;
            background: #000;
        }

        .context-card-thumb-wrap img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }

        .context-card-close {
            position: absolute;
            top: 2px;
            right: 2px;
            width: 16px;
            height: 16px;
            background: rgba(0, 0, 0, 0.75);
            border: none;
            border-radius: 50%;
            color: #fff;
            font-size: 9px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            opacity: 0.8;
            transition:
                opacity 0.2s,
                background 0.2s;
        }

        .context-card-close:hover {
            opacity: 1;
            background: #ef4444;
        }

        .context-card-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 2px 4px;
            font-size: 9px;
            font-family: var(--font-mono);
            color: var(--text-secondary);
            background: var(--bg-surface);
        }

        .context-card-badge {
            font-weight: 700;
            color: var(--text-primary);
        }

        .context-card-time {
            color: var(--text-muted);
            font-size: 8px;
        }

        .context-window-hint {
            font-size: 10px;
            color: var(--text-muted);
            font-family: var(--font-mono);
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .context-window-hint strong {
            color: var(--text-primary);
        }

        /* ── Modal Lightbox ── */
        .preview-modal-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.75);
            backdrop-filter: blur(4px);
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            animation: fadeIn 0.15s ease-out;
        }

        .preview-modal-dialog {
            background: var(--bg-surface);
            border: 1px solid var(--border-strong);
            border-radius: var(--radius-md);
            max-width: 90vw;
            max-height: 85vh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 16px 32px rgba(0, 0, 0, 0.6);
        }

        .preview-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 14px;
            border-bottom: 1px solid var(--border);
            font-size: 12px;
            font-family: var(--font-mono);
            color: var(--text-primary);
        }

        .preview-modal-close {
            background: transparent;
            border: none;
            color: var(--text-muted);
            font-size: 14px;
            cursor: pointer;
            padding: 2px 6px;
        }

        .preview-modal-close:hover {
            color: var(--text-primary);
        }

        .preview-modal-body {
            padding: 8px;
            overflow: auto;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #000;
        }

        .preview-modal-body img {
            max-width: 100%;
            max-height: 70vh;
            object-fit: contain;
            border-radius: var(--radius-sm);
        }

        /* ── Full-Stage Fixed-Angle Right-to-Left Teleprompter ── */

        .teleprompter-dock {
            flex: 1;
            min-height: 0;
            background: var(--bg-app);
            padding: 10px 24px 16px;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            gap: 12px;
            user-select: none;
        }

        .teleprompter-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .teleprompter-meta {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
            flex: 1;
        }

        .teleprompter-badge {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--accent);
            background: var(--bg-surface);
            border: 1px solid var(--border);
            padding: 3px 9px;
            border-radius: 999px;
            flex-shrink: 0;
        }

        .teleprompter-transcript {
            font-size: 13px;
            color: var(--text-secondary);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            min-width: 0;
        }

        .teleprompter-controls {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
        }

        .tp-btn {
            background: var(--bg-surface);
            border: 1px solid var(--border);
            color: var(--text-secondary);
            font-size: 11px;
            font-family: var(--font-mono);
            padding: 4px 10px;
            border-radius: var(--radius-sm);
            cursor: pointer;
            line-height: 1.4;
            transition: background 0.15s, color 0.15s, border-color 0.15s;
        }

        .tp-btn:hover {
            background: var(--bg-hover);
            color: var(--text-primary);
            border-color: var(--border-strong);
        }

        .tp-btn.active {
            color: var(--accent);
            border-color: var(--accent);
        }

        .teleprompter-viewport {
            position: relative;
            width: 100%;
            min-height: 76px;
            padding: 16px 0;
            background: var(--bg-surface);
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
            border-radius: var(--radius-md);
            overflow: hidden;
            display: flex;
            align-items: center;
            -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%);
            mask-image: linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%);
        }

        .teleprompter-track {
            display: inline-block;
            white-space: nowrap;
            font-size: var(--teleprompter-font-size, 28px);
            font-weight: 500;
            letter-spacing: 0.01em;
            color: var(--text-primary);
            will-change: transform;
        }

        .teleprompter-hint {
            font-size: 11px;
            color: var(--text-muted);
            text-align: center;
        }
    `;

    static properties = {
        responses: { type: Array },
        currentResponseIndex: { type: Number },
        selectedProfile: { type: String },
        liveTranscription: { type: String },
        onSendText: { type: Function },
        shouldAnimateResponse: { type: Boolean },
        isAnalyzing: { type: Boolean, state: true },
        stagedCount: { type: Number, state: true },
        stagedScreenshots: { type: Array, state: true },
        previewModalItem: { type: Object, state: true },
        isAutoWriting: { type: Boolean, state: true },
        autoWriteProgress: { type: Number, state: true },
        autoWriteStatus: { type: String, state: true },
        _copySuccess: { type: Boolean, state: true },
        teleprompterEnabled: { type: Boolean, state: true },
        teleprompterPlaying: { type: Boolean, state: true },
        teleprompterSpeed: { type: Number, state: true },
        teleprompterFontSize: { type: Number, state: true },
        _needsScreenPermission: { type: Boolean, state: true },
        _hoverAction: { type: String, state: true },
        _lockedFormat: { type: String, state: true },
        _autoWriteHoverArming: { type: Boolean, state: true },
    };

    constructor() {
        super();
        this.responses = [];
        this.currentResponseIndex = -1;
        this.selectedProfile = 'exam';
        this.liveTranscription = '';
        this.onSendText = () => {};
        this.isAnalyzing = false;
        this.stagedCount = 0;
        this.stagedScreenshots = [];
        this.previewModalItem = null;
        this._needsScreenPermission = false;
        this._hoverAction = null;
        this._lockedFormat = null;
        this._autoWriteHoverArming = false;
        this._hoverTimers = {};
        this.isAutoWriting = false;
        this.autoWriteProgress = 0;
        this.autoWriteStatus = '';
        this._copySuccess = false;
        this._animFrame = null;
        this.teleprompterEnabled = false;
        this.teleprompterPlaying = true;
        this.teleprompterSpeed = 1.5;
        this.teleprompterFontSize = 28;
        this._tpOffset = 0;
        this._tpLastIndex = -2;
        this._tpRafId = null;
        this._tpLastTs = 0;
        this._loadTeleprompterConfig();
    }

    setNeedsScreenPermission(val) {
        this._needsScreenPermission = Boolean(val);
        this.requestUpdate();
    }

    getProfileNames() {
        return {
            interview: 'Job Interview',
            coding: 'Coding & Technical Interview',
            versatile_exam: 'Versatile Question Master',
            exam: 'Exam Assistant',
            sales: 'Sales Call',
            meeting: 'Business Meeting',
            presentation: 'Presentation',
            negotiation: 'Negotiation',
        };
    }

    getCurrentResponse() {
        const profileNames = this.getProfileNames();
        if (this.responses.length > 0 && this.currentResponseIndex >= 0) {
            return this.responses[this.currentResponseIndex];
        }
        if (this.selectedProfile === 'exam' || this.selectedProfile === 'versatile_exam') {
            const shortcut = navigator.platform.toUpperCase().includes('MAC') ? 'Cmd+Enter' : 'Ctrl+Enter';
            return `Ready (${profileNames[this.selectedProfile]}) — press ${shortcut} to capture screenshot & answer.`;
        }
        return `Listening to your ${profileNames[this.selectedProfile] || 'session'}...`;
    }

    renderMarkdown(content) {
        // Escape raw HTML before markdown parsing so a model reply or OCR
        // text cannot inject tags. Markdown syntax still renders.
        const escaped = String(content ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        if (typeof window !== 'undefined' && window.marked) {
            try {
                if (!AssistantView._markedConfigured) {
                    window.marked.setOptions({ breaks: true, gfm: true });
                    AssistantView._markedConfigured = true;
                }
                let rendered = window.marked.parse(escaped);
                rendered = rendered.replace(/\s(href|src)\s*=\s*(['"])\s*([^'"]*)\2/gi, (match, attr, quote, url) => {
                    const target = String(url || '').trim().toLowerCase();
                    if (target.startsWith('https:') || target.startsWith('http:') || target.startsWith('mailto:')) return match;
                    return ` ${attr}="#"`;
                });
                rendered = this.wrapWordsInSpans(rendered);
                return rendered;
            } catch (error) {
                console.warn('Error parsing markdown:', error);
                return escaped;
            }
        }
        return escaped;
    }

    _quickSanitize(html) {
        if (!html) return '';
        return html
            .replace(/<\s*(script|iframe|object|embed|applet|meta|link|style|form|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
            .replace(/<\s*(script|iframe|object|embed|applet|meta|link|style|form|base)[^>]*>/gi, '')
            .replace(/\s+(on\w+|formaction)\s*=\s*(?:(['"]).*?\2|[^\s>]+)/gi, '')
            .replace(/(href|src|action|data)\s*=\s*(['"])\s*(?:javascript|vbscript|data:text\/html):[^'"]*\2/gi, '$1="#"');
    }

    wrapWordsInSpans(html) {
        // During active streaming the response updates many times per second.
        // The DOMParser + recursive tree walk is expensive; skip it until the
        // response settles. The final render after streaming stops still gets
        // the full word-wrap treatment for selection/highlight.
        if (this._isStreaming) return this._quickSanitize(html);

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        // Security: Sanitize DOM against XSS / prompt injection payloads
        const dangerousTags = ['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'APPLET', 'META', 'LINK', 'STYLE', 'FORM', 'BASE'];
        dangerousTags.forEach(tag => {
            doc.querySelectorAll(tag).forEach(el => el.remove());
        });

        doc.querySelectorAll('*').forEach(el => {
            Array.from(el.attributes).forEach(attr => {
                const name = attr.name.toLowerCase();
                const val = attr.value.toLowerCase().trim();
                if (name.startsWith('on') || name.startsWith('formaction')) {
                    el.removeAttribute(attr.name);
                }
                if (
                    (name === 'href' || name === 'src' || name === 'action' || name === 'data') &&
                    (val.startsWith('javascript:') || val.startsWith('vbscript:') || val.startsWith('data:text/html'))
                ) {
                    el.removeAttribute(attr.name);
                }
            });
        });

        const tagsToSkip = ['PRE', 'CODE', 'SVG', 'MATH'];

        function wrap(node) {
            const parent = node.parentNode;
            const isInsideCode = parent && (tagsToSkip.includes(parent.tagName) || (parent.closest && parent.closest('pre, code')));
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() && !isInsideCode) {
                const words = node.textContent.split(/(\s+)/);
                const frag = document.createDocumentFragment();
                words.forEach(word => {
                    if (word.trim()) {
                        const span = document.createElement('span');
                        span.setAttribute('data-word', '');
                        span.textContent = word;
                        frag.appendChild(span);
                    } else {
                        frag.appendChild(document.createTextNode(word));
                    }
                });
                node.parentNode.replaceChild(frag, node);
            } else if (node.nodeType === Node.ELEMENT_NODE && !tagsToSkip.includes(node.tagName)) {
                Array.from(node.childNodes).forEach(wrap);
            }
        }
        Array.from(doc.body.childNodes).forEach(wrap);
        return doc.body.innerHTML;
    }

    navigateToPreviousResponse() {
        if (this.currentResponseIndex > 0) {
            this.currentResponseIndex--;
            this.dispatchEvent(
                new CustomEvent('response-index-changed', {
                    detail: { index: this.currentResponseIndex },
                })
            );
            this.requestUpdate();
        }
    }

    navigateToNextResponse() {
        if (this.currentResponseIndex < this.responses.length - 1) {
            this.currentResponseIndex++;
            this.dispatchEvent(
                new CustomEvent('response-index-changed', {
                    detail: { index: this.currentResponseIndex },
                })
            );
            this.requestUpdate();
        }
    }

    scrollResponseUp() {
        const container = this.shadowRoot.querySelector('.response-container');
        if (container) {
            const scrollAmount = container.clientHeight * 0.3;
            container.scrollTop = Math.max(0, container.scrollTop - scrollAmount);
        }
    }

    scrollResponseDown() {
        const container = this.shadowRoot.querySelector('.response-container');
        if (container) {
            const scrollAmount = container.clientHeight * 0.3;
            container.scrollTop = Math.min(container.scrollHeight - container.clientHeight, container.scrollTop + scrollAmount);
        }
    }

    connectedCallback() {
        super.connectedCallback();

        this.handleGlobalKeydown = e => {
            if (e.key === 'Escape' && this.isAutoWriting) {
                this.handleAutoWriteToggle();
                return;
            }
            if (!this.teleprompterEnabled) return;
            const target = e.composedPath?.()[0] || e.target;
            const tag = target?.tagName?.toLowerCase?.();
            if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;

            if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                this._toggleTeleprompterPlay();
            } else if (e.key === ']' || e.key === '[') {
                e.preventDefault();
                this._stepTeleprompterSpeed(e.key === ']' ? 1 : -1);
            }
        };
        window.addEventListener('keydown', this.handleGlobalKeydown);

        if (window.require) {
            const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;

            this.handlePreviousResponse = () => this.navigateToPreviousResponse();
            this.handleNextResponse = () => this.navigateToNextResponse();
            this.handleScrollUp = () => this.scrollResponseUp();
            this.handleScrollDown = () => this.scrollResponseDown();

            this.handleAutoWriteProgress = (e, progress) => {
                if (progress && progress.percent !== undefined) {
                    this.isAutoWriting = progress.percent < 100;
                    this.autoWriteProgress = progress.percent;
                    this.autoWriteStatus = progress.status || `Typing ${progress.percent}%`;
                    this.requestUpdate();
                }
            };

            this.handleAutoWriteStopped = () => {
                this.isAutoWriting = false;
                this.autoWriteStatus = '';
                this.requestUpdate();
            };

            ipcRenderer.on('navigate-previous-response', this.handlePreviousResponse);
            ipcRenderer.on('navigate-next-response', this.handleNextResponse);
            ipcRenderer.on('scroll-response-up', this.handleScrollUp);
            ipcRenderer.on('scroll-response-down', this.handleScrollDown);
            ipcRenderer.on('autowrite-progress', this.handleAutoWriteProgress);
            ipcRenderer.on('autowrite-stopped', this.handleAutoWriteStopped);
        }
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        window.removeEventListener('keydown', this.handleGlobalKeydown);
        this._stopWaveformAnimation();
        if (this._streamEndTimer) {
            clearTimeout(this._streamEndTimer);
            this._streamEndTimer = null;
        }
        if (this._analyzingTimeout) {
            clearTimeout(this._analyzingTimeout);
            this._analyzingTimeout = null;
        }
        if (this._renderFrame) {
            cancelAnimationFrame(this._renderFrame);
            this._renderFrame = null;
        }

        if (window.require) {
            const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
            if (this.handlePreviousResponse) ipcRenderer.removeListener('navigate-previous-response', this.handlePreviousResponse);
            if (this.handleNextResponse) ipcRenderer.removeListener('navigate-next-response', this.handleNextResponse);
            if (this.handleScrollUp) ipcRenderer.removeListener('scroll-response-up', this.handleScrollUp);
            if (this.handleScrollDown) ipcRenderer.removeListener('scroll-response-down', this.handleScrollDown);
            if (this.handleAutoWriteProgress) ipcRenderer.removeListener('autowrite-progress', this.handleAutoWriteProgress);
            if (this.handleAutoWriteStopped) ipcRenderer.removeListener('autowrite-stopped', this.handleAutoWriteStopped);
        }
    }

    async handleSendText() {
        const textInput = this.shadowRoot.querySelector('#textInput');
        if (textInput && textInput.value.trim()) {
            const message = textInput.value.trim();
            textInput.value = '';
            await this.onSendText(message);
        }
    }

    handleTextKeydown(e) {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
            e.preventDefault();
            this.handleStageScreenshot();
            return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            this.handleScreenAnswer();
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.handleSendText();
        }
    }

    updateStagedCount(count) {
        this.stagedCount = count;
        if (window.getStagedScreenshots) {
            this.stagedScreenshots = window.getStagedScreenshots();
        }
        this.requestUpdate();
    }

    updateStagedScreenshots(items) {
        this.stagedScreenshots = Array.isArray(items) ? [...items] : [];
        this.stagedCount = this.stagedScreenshots.length;
        this.requestUpdate();
    }

    removeStagedItem(idx) {
        if (window.removeStagedScreenshot) {
            window.removeStagedScreenshot(idx);
        } else {
            this.stagedScreenshots.splice(idx, 1);
            this.stagedCount = this.stagedScreenshots.length;
            this.requestUpdate();
        }
    }

    openPreviewModal(item) {
        this.previewModalItem = item;
        this.requestUpdate();
    }

    closePreviewModal() {
        this.previewModalItem = null;
        this.requestUpdate();
    }

    async handleStageScreenshot() {
        if (this.isAnalyzing) return;
        if (window.stageScreenshot) {
            const res = await window.stageScreenshot();
            if (res && res.success) {
                if (window.getStagedScreenshots) {
                    this.stagedScreenshots = window.getStagedScreenshots();
                }
                this.stagedCount = res.count || this.stagedScreenshots.length;
                this.requestUpdate();
            }
        }
    }

    clearStagedScreenshots() {
        if (window.clearStagedScreenshots) {
            window.clearStagedScreenshots();
        }
        this.stagedScreenshots = [];
        this.stagedCount = 0;
        this.previewModalItem = null;
        this.requestUpdate();
    }

    async handleScreenAnswer() {
        if (this.isAnalyzing) return;
        if (window.captureManualScreenshot) {
            this.isAnalyzing = true;
            this._responseCountWhenStarted = this.responses.length;
            if (this._analyzingTimeout) clearTimeout(this._analyzingTimeout);
            this._analyzingTimeout = setTimeout(() => {
                if (this.isAnalyzing) {
                    this.isAnalyzing = false;
                }
            }, 120000);
            try {
                await window.captureManualScreenshot();
            } catch (_err) {
                this.isAnalyzing = false;
            } finally {
                this.isAnalyzing = false;
                this.stagedScreenshots = [];
                this.stagedCount = 0;
                this.previewModalItem = null;
                this.requestUpdate();
            }
        }
    }

    async handleMultiScreenAnswer() {
        if (this.isAnalyzing) return;
        if (window.captureMultiScreenshots) {
            this.isAnalyzing = true;
            this._responseCountWhenStarted = this.responses.length;
            if (this._analyzingTimeout) clearTimeout(this._analyzingTimeout);
            this._analyzingTimeout = setTimeout(() => {
                if (this.isAnalyzing) {
                    this.isAnalyzing = false;
                }
            }, 120000);
            try {
                await window.captureMultiScreenshots({ count: 2, delayMs: 1500 });
            } catch (_err) {
                this.isAnalyzing = false;
            } finally {
                this.isAnalyzing = false;
                this.requestUpdate();
            }
        }
    }

    _startWaveformAnimation() {
        const canvas = this.shadowRoot.querySelector('.analyze-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        const dangerColor = getComputedStyle(this).getPropertyValue('--danger').trim() || '#EF4444';
        const startTime = performance.now();
        const FADE_IN = 0.5; // seconds
        const PARTICLE_SPREAD = 4; // px inward from border
        const PARTICLE_COUNT = 250;

        // Pill perimeter helpers
        const w = rect.width;
        const h = rect.height;
        const r = h / 2; // pill radius = half height
        const straightLen = w - 2 * r;
        const arcLen = Math.PI * r;
        const perimeter = 2 * straightLen + 2 * arcLen;

        // Given a distance along the perimeter, return {x, y, nx, ny} (position + inward normal)
        const pointOnPerimeter = d => {
            d = ((d % perimeter) + perimeter) % perimeter;
            // Top straight: left to right
            if (d < straightLen) {
                return { x: r + d, y: 0, nx: 0, ny: 1 };
            }
            d -= straightLen;
            // Right arc
            if (d < arcLen) {
                const angle = -Math.PI / 2 + (d / arcLen) * Math.PI;
                return {
                    x: w - r + Math.cos(angle) * r,
                    y: r + Math.sin(angle) * r,
                    nx: -Math.cos(angle),
                    ny: -Math.sin(angle),
                };
            }
            d -= arcLen;
            // Bottom straight: right to left
            if (d < straightLen) {
                return { x: w - r - d, y: h, nx: 0, ny: -1 };
            }
            d -= straightLen;
            // Left arc
            const angle = Math.PI / 2 + (d / arcLen) * Math.PI;
            return {
                x: r + Math.cos(angle) * r,
                y: r + Math.sin(angle) * r,
                nx: -Math.cos(angle),
                ny: -Math.sin(angle),
            };
        };

        // Pre-seed random offsets for stable particles
        const seeds = [];
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            seeds.push({ pos: Math.random(), drift: Math.random(), depthSeed: Math.random() });
        }

        const draw = now => {
            const elapsed = (now - startTime) / 1000;
            const fade = Math.min(1, elapsed / FADE_IN);

            ctx.clearRect(0, 0, w, h);

            // ── Particle border ──
            ctx.fillStyle = dangerColor;
            for (let i = 0; i < PARTICLE_COUNT; i++) {
                const s = seeds[i];
                const along = (s.pos + s.drift * elapsed * 0.03) * perimeter;
                const depth = s.depthSeed * PARTICLE_SPREAD;
                const density = 1 - depth / PARTICLE_SPREAD;

                if (Math.random() > density) continue;

                const p = pointOnPerimeter(along);
                const px = p.x + p.nx * depth;
                const py = p.y + p.ny * depth;
                const size = 0.8 + density * 0.6;

                ctx.globalAlpha = fade * density * 0.85;
                ctx.beginPath();
                ctx.arc(px, py, size, 0, Math.PI * 2);
                ctx.fill();
            }

            // ── Waveform ──
            const midY = h / 2;
            const waves = [
                { freq: 3, amp: 0.35, speed: 2.5, opacity: 0.9, width: 1.8 },
                { freq: 5, amp: 0.2, speed: 3.5, opacity: 0.5, width: 1.2 },
                { freq: 7, amp: 0.12, speed: 5, opacity: 0.3, width: 0.8 },
            ];

            for (const wave of waves) {
                ctx.beginPath();
                ctx.strokeStyle = dangerColor;
                ctx.globalAlpha = wave.opacity * fade;
                ctx.lineWidth = wave.width;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';

                for (let x = 0; x <= w; x++) {
                    const norm = x / w;
                    const envelope = Math.sin(norm * Math.PI);
                    const y = midY + Math.sin(norm * Math.PI * 2 * wave.freq + elapsed * wave.speed) * (midY * wave.amp) * envelope;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }

            ctx.globalAlpha = 1;
            this._animFrame = requestAnimationFrame(draw);
        };

        this._animFrame = requestAnimationFrame(draw);
    }

    _stopWaveformAnimation() {
        if (this._animFrame) {
            cancelAnimationFrame(this._animFrame);
            this._animFrame = null;
        }
        const canvas = this.shadowRoot.querySelector('.analyze-canvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    scrollToBottom() {
        setTimeout(() => {
            const container = this.shadowRoot.querySelector('.response-container');
            if (container) {
                container.scrollTop = container.scrollHeight;
            }
        }, 0);
    }

    firstUpdated() {
        super.firstUpdated();
        this._renderResponseNow();
        if (this.teleprompterEnabled) {
            this._startTeleprompterLoop();
        }
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this._stopTeleprompterLoop();
        this._clearHoverTimers();
    }

    _clearHoverTimers(name = null) {
        if (!this._hoverTimers) return;
        if (name) {
            if (this._hoverTimers[name]) {
                clearTimeout(this._hoverTimers[name]);
                delete this._hoverTimers[name];
            }
            return;
        }
        for (const key of Object.keys(this._hoverTimers)) {
            clearTimeout(this._hoverTimers[key]);
        }
        this._hoverTimers = {};
    }

    async _loadTeleprompterConfig() {
        try {
            if (!window.honest?.storage) return;
            const cfg = await window.honest.storage.getConfig();
            if (typeof cfg.teleprompterSpeed === 'number' && cfg.teleprompterSpeed > 0) {
                this.teleprompterSpeed = cfg.teleprompterSpeed;
            }
            if (typeof cfg.teleprompterFontSize === 'number' && cfg.teleprompterFontSize >= 14) {
                this.teleprompterFontSize = cfg.teleprompterFontSize;
            }
            if (cfg.defaultAnswerFormat && ['shorter', 'bullets', 'simpler'].includes(cfg.defaultAnswerFormat)) {
                this._lockedFormat = cfg.defaultAnswerFormat;
            }
            if (this.selectedProfile === 'interview' && cfg.teleprompterAutoInterview !== false) {
                this.teleprompterEnabled = true;
            } else if (typeof cfg.teleprompterEnabled === 'boolean') {
                this.teleprompterEnabled = cfg.teleprompterEnabled;
            }
        } catch (_) {}
    }

    _isTeleprompterVisible() {
        return Boolean(this.teleprompterEnabled || this._hoverAction === 'teleprompter');
    }

    _formatAnswerPreview(rawText, mode) {
        if (!rawText || typeof rawText !== 'string' || !mode) return rawText;
        const normalized = rawText.replace(/\r\n/g, '\n').trim();
        if (!normalized) return rawText;

        const codeMatch = normalized.match(/```[\s\S]*?```/);
        if (mode === 'shorter') {
            if (codeMatch) {
                const lines = normalized.split('\n').filter(l => l.trim());
                const lead = !lines[0]?.startsWith('```') ? lines[0] + '\n\n' : '';
                return `${lead}${codeMatch[0]}`.trim();
            }
            const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);
            const firstLine = lines[0] || '';
            if (lines.length === 1) {
                const sentences = firstLine.match(/[^.!?]+[.!?]+/g);
                if (sentences && sentences.length > 2) {
                    return sentences.slice(0, 2).join(' ').trim();
                }
                return firstLine;
            }
            const restLines = lines.slice(1);
            if (restLines.length > 2) {
                return `${firstLine}\n\n${restLines.slice(0, 2).join('\n')}`;
            }
            const rest = restLines.join(' ').replace(/\s+/g, ' ');
            const sentences = rest.match(/[^.!?]+[.!?]+/g) || [rest];
            const concise = sentences.slice(0, 2).join(' ').trim();
            return concise ? `${firstLine}\n\n${concise}` : firstLine;
        }

        if (mode === 'bullets') {
            if (codeMatch) {
                const withoutCode = normalized.replace(codeMatch[0], '').trim();
                const points = withoutCode
                    .split(/\n+|(?<=[.!?])\s+/)
                    .map(s => s.replace(/^[-*•\d.)\s]+/, '').trim())
                    .filter(Boolean);
                const bullets = points.length ? points.map(p => `- ${p}`).join('\n') + '\n\n' : '';
                return `${bullets}${codeMatch[0]}`.trim();
            }
            const segments = normalized
                .split(/\n+|(?<=[.!?])\s+/)
                .map(s => s.replace(/^[-*•\d.)\s]+/, '').trim())
                .filter(Boolean);
            return segments.map(s => `- ${s}`).join('\n');
        }

        if (mode === 'simpler') {
            const plain = normalized
                .replace(/```[\s\S]*?```/g, m => m)
                .replace(/^#{1,6}\s+/gm, '')
                .replace(/\*\*([^*]+)\*\*/g, '$1')
                .replace(/__([^_]+)__/g, '$1')
                .replace(/^\s*[-*]\s+/gm, '• ');
            const lines = plain.split('\n').map(l => l.trimEnd());
            return lines.join('\n').trim();
        }

        return rawText;
    }

    _getDisplayedResponse() {
        const base = this.getCurrentResponse();
        if (this.responses.length === 0 || this.currentResponseIndex < 0) return base;
        const activeFormat =
            this._hoverAction === 'shorter' || this._hoverAction === 'bullets' || this._hoverAction === 'simpler'
                ? this._hoverAction
                : this._lockedFormat;
        return activeFormat ? this._formatAnswerPreview(base, activeFormat) : base;
    }

    _onActionHoverEnter(action) {
        this._clearHoverTimers(action);
        if (action === 'autowrite') {
            this._hoverAction = 'autowrite';
            if (this.isAutoWriting) return;
            this._autoWriteHoverArming = true;
            this._hoverTimers.autowrite = setTimeout(() => {
                this._autoWriteHoverArming = false;
                if (this._hoverAction === 'autowrite' && !this.isAutoWriting) {
                    this.handleAutoWriteToggle();
                }
            }, 600);
            this.requestUpdate();
            return;
        }
        if (action === 'copy') {
            this._hoverAction = 'copy';
            this._hoverTimers.copy = setTimeout(() => {
                if (this._hoverAction === 'copy') {
                    this.handleCopyResponse();
                }
            }, 150);
            this.requestUpdate();
            return;
        }
        if (action === 'teleprompter') {
            this._hoverAction = 'teleprompter';
            this.updateComplete.then(() => {
                this._resetTeleprompterPosition();
                this._startTeleprompterLoop();
            });
            this.requestUpdate();
            return;
        }
        if (action === 'shorter' || action === 'bullets' || action === 'simpler') {
            this._hoverAction = action;
            this._lastRenderedResponse = null;
            this._renderResponseNow();
            this.requestUpdate();
        }
    }

    _onActionHoverLeave(action) {
        this._clearHoverTimers(action);
        if (action === 'autowrite') {
            this._autoWriteHoverArming = false;
        }
        if (this._hoverAction === action) {
            this._hoverAction = null;
            if (action === 'teleprompter' && !this.teleprompterEnabled) {
                this._stopTeleprompterLoop();
            }
            if (action === 'shorter' || action === 'bullets' || action === 'simpler') {
                this._lastRenderedResponse = null;
                this._renderResponseNow();
            }
            this.requestUpdate();
        }
    }

    async _toggleLockedFormat(mode) {
        this._lockedFormat = this._lockedFormat === mode ? null : mode;
        if (this._lockedFormat && this.teleprompterEnabled) {
            this.teleprompterEnabled = false;
            this._stopTeleprompterLoop();
            window.honest?.storage?.updateConfig('teleprompterEnabled', false).catch(() => {});
        }
        this._lastRenderedResponse = null;
        this._renderResponseNow();
        try {
            await window.honest?.storage?.updateConfig('defaultAnswerFormat', this._lockedFormat || '');
        } catch (_) {}
        this.requestUpdate();
    }

    _toSpokenTeleprompterText(raw) {
        if (!raw || typeof raw !== 'string') return '';
        return raw
            .replace(/```[\s\S]*?```/g, ' [code block] ')
            .replace(/[*_`>#]/g, '')
            .replace(/^\s*[-+]\s+/gm, ' • ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    _resetTeleprompterPosition() {
        const viewport = this.shadowRoot?.querySelector('.teleprompter-viewport');
        const vpWidth = viewport ? viewport.clientWidth : 420;
        this._tpOffset = -Math.round(vpWidth * 0.65);
        this._tpLastTs = 0;
        const track = this.shadowRoot?.querySelector('.teleprompter-track');
        if (track) {
            track.style.transform = `translate3d(${-this._tpOffset}px, 0, 0)`;
        }
    }

    _startTeleprompterLoop() {
        if (this._tpRafId) return;
        this._tpLastTs = 0;
        const step = ts => {
            this._tpRafId = requestAnimationFrame(step);
            if (!this._isTeleprompterVisible() || !this.teleprompterPlaying || this._tpHovered) {
                this._tpLastTs = ts;
                return;
            }
            const dt = this._tpLastTs ? Math.min(0.05, (ts - this._tpLastTs) / 1000) : 0;
            this._tpLastTs = ts;
            const viewport = this.shadowRoot?.querySelector('.teleprompter-viewport');
            const track = this.shadowRoot?.querySelector('.teleprompter-track');
            if (!viewport || !track) return;

            const pxPerSec = 100 * (this.teleprompterSpeed || 1.5);
            this._tpOffset += pxPerSec * dt;

            const trackWidth = track.scrollWidth || 0;
            const vpWidth = viewport.clientWidth || 420;
            if (trackWidth > 0 && this._tpOffset > trackWidth + 40) {
                this._tpOffset = -Math.round(vpWidth * 0.75);
            }
            track.style.transform = `translate3d(${-this._tpOffset}px, 0, 0)`;
        };
        this._tpRafId = requestAnimationFrame(step);
    }

    _stopTeleprompterLoop() {
        if (this._tpRafId) {
            cancelAnimationFrame(this._tpRafId);
            this._tpRafId = null;
        }
    }

    async _toggleTeleprompter() {
        this.teleprompterEnabled = !this.teleprompterEnabled;
        if (this.teleprompterEnabled) {
            this.teleprompterPlaying = true;
            this.updateComplete.then(() => {
                this._resetTeleprompterPosition();
                this._startTeleprompterLoop();
            });
        } else {
            this._stopTeleprompterLoop();
        }
        try {
            await window.honest?.storage?.updateConfig('teleprompterEnabled', this.teleprompterEnabled);
        } catch (_) {}
    }

    _toggleTeleprompterPlay() {
        this.teleprompterPlaying = !this.teleprompterPlaying;
    }

    async _cycleTeleprompterSpeed() {
        const tiers = [0.75, 1, 1.5, 2, 2.5];
        const idx = tiers.indexOf(this.teleprompterSpeed);
        this.teleprompterSpeed = tiers[(idx + 1) % tiers.length];
        try {
            await window.honest?.storage?.updateConfig('teleprompterSpeed', this.teleprompterSpeed);
        } catch (_) {}
    }

    async _stepTeleprompterSpeed(delta) {
        const tiers = [0.75, 1, 1.5, 2, 2.5];
        const currentIdx = tiers.indexOf(this.teleprompterSpeed);
        const baseIdx = currentIdx === -1 ? 2 : currentIdx;
        const nextIdx = Math.max(0, Math.min(tiers.length - 1, baseIdx + delta));
        if (nextIdx === baseIdx) return;
        this.teleprompterSpeed = tiers[nextIdx];
        try {
            await window.honest?.storage?.updateConfig('teleprompterSpeed', this.teleprompterSpeed);
        } catch (_) {}
    }

    async _sendQuickFollowUp(prompt) {
        if (!prompt || typeof this.onSendText !== 'function') return;
        await this.onSendText(prompt);
    }

    updated(changedProperties) {
        super.updated(changedProperties);
        if (changedProperties.has('responses') || changedProperties.has('currentResponseIndex')) {
            this.updateResponseContent();
            if (this.teleprompterEnabled && this._tpLastIndex !== this.currentResponseIndex) {
                this._tpLastIndex = this.currentResponseIndex;
                this._resetTeleprompterPosition();
            }
        }
        if (changedProperties.has('teleprompterEnabled')) {
            if (this.teleprompterEnabled) {
                this._resetTeleprompterPosition();
                this._startTeleprompterLoop();
            } else {
                this._stopTeleprompterLoop();
            }
        }

        if (changedProperties.has('isAnalyzing')) {
            if (this.isAnalyzing) {
                this._startWaveformAnimation();
            } else {
                this._stopWaveformAnimation();
            }
        }

        if (changedProperties.has('responses') && this.isAnalyzing) {
            if (this.responses.length > this._responseCountWhenStarted) {
                this.isAnalyzing = false;
            }
        }
    }

    // The model streams a response token by token, and each token used to trigger a
    // full markdown re-parse, a DOMParser round trip that wraps every word in a <span>,
    // and an innerHTML assignment that tore down and rebuilt the whole subtree.
    // On a long answer that is quadratic work and it showed up as visible stutter.
    // Coalescing to at most one re-render per animation frame keeps the streaming
    // smooth while looking identical to the user.
    updateResponseContent() {
        // Mark as streaming so wrapWordsInSpans can skip the expensive DOMParser
        // round-trip. A debounce timer fires the final word-wrapped render.
        this._isStreaming = true;
        if (this._streamEndTimer) clearTimeout(this._streamEndTimer);
        this._streamEndTimer = setTimeout(() => {
            this._isStreaming = false;
            this._lastRenderedResponse = null; // force full re-render with word wrapping
            this._renderResponseNow();
        }, 500);

        if (this._renderFrame) return;
        this._renderFrame = requestAnimationFrame(() => {
            this._renderFrame = null;
            this._renderResponseNow();
        });
    }

    _renderResponseNow() {
        const container = this.shadowRoot.querySelector('#responseContainer');
        if (!container) return;

        const currentResponse = this._getDisplayedResponse();
        // Skip the whole parse when the text has not actually changed.
        if (currentResponse === this._lastRenderedResponse) return;
        this._lastRenderedResponse = currentResponse;

        const wasAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 40;
        container.innerHTML = this.renderMarkdown(currentResponse);
        this._attachCodeBlockToolbars(container);
        if (wasAtBottom) {
            container.scrollTop = container.scrollHeight;
        }

        if (this.shouldAnimateResponse) {
            this.dispatchEvent(new CustomEvent('response-animation-complete', { bubbles: true, composed: true }));
        }
    }

    _attachCodeBlockToolbars(container) {
        if (!container) return;
        const preElements = container.querySelectorAll('pre');
        preElements.forEach(preEl => {
            if (preEl.querySelector('.code-header-bar')) return;
            const codeEl = preEl.querySelector('code');
            const codeText = (codeEl ? codeEl.innerText : preEl.innerText) || '';

            const bar = document.createElement('div');
            bar.className = 'code-header-bar';

            let blockLang = '';
            if (codeEl && codeEl.className) {
                const match = codeEl.className.match(/language-([a-zA-Z0-9_#+-]+)/);
                if (match) blockLang = match[1];
            } else if (preEl && preEl.className) {
                const match = preEl.className.match(/language-([a-zA-Z0-9_#+-]+)/);
                if (match) blockLang = match[1];
            }

            const writeBtn = document.createElement('button');
            writeBtn.className = 'code-bar-btn';
            writeBtn.title = 'Auto-write this code into focused editor';
            writeBtn.innerHTML = `<span>✍️ Auto-Write</span>`;
            writeBtn.onclick = e => {
                e.stopPropagation();
                this.handleAutoWriteToggle(codeText, 'code', blockLang);
            };

            const copyBtn = document.createElement('button');
            copyBtn.className = 'code-bar-btn';
            copyBtn.title = 'Copy code to clipboard';
            copyBtn.innerHTML = `<span>📋 Copy</span>`;
            copyBtn.onclick = e => {
                e.stopPropagation();
                navigator.clipboard.writeText(codeText);
                copyBtn.innerHTML = `<span>✓ Copied</span>`;
                setTimeout(() => {
                    copyBtn.innerHTML = `<span>📋 Copy</span>`;
                }, 1800);
            };

            bar.appendChild(writeBtn);
            bar.appendChild(copyBtn);
            preEl.insertBefore(bar, preEl.firstChild);
        });
    }

    async handleAutoWriteToggle(explicitText = null, explicitType = null, explicitLanguage = null) {
        if (this.isAutoWriting) {
            if (window.honest?.autoWrite) {
                await window.honest.autoWrite.stop();
            }
            this.isAutoWriting = false;
            this.autoWriteStatus = '';
            this.requestUpdate();
            return;
        }

        const currentResponse = explicitText || this._getDisplayedResponse();
        if (!currentResponse || currentResponse.startsWith('Listening to your') || currentResponse.startsWith('Ready (')) {
            return;
        }

        try {
            const prefs = (await window.honest?.storage?.getPreferences()) || {};
            const targetMode = 'type';
            const targetSpeed = prefs.autoWriteSpeed || '150wpm';
            const targetType = explicitType || prefs.autoWriteTarget || 'auto';
            const startDelayMs = prefs.autoWriteDelay !== undefined ? Number(prefs.autoWriteDelay) : 500;

            let contentObj;
            if (explicitText && explicitType === 'code') {
                contentObj = { type: 'code', text: explicitText.trim(), hasCode: true, language: explicitLanguage || '' };
            } else if (window.honest?.autoWrite?.extract) {
                contentObj = await window.honest.autoWrite.extract(currentResponse, { contentType: targetType });
            } else {
                contentObj = { type: 'text', text: currentResponse.trim(), hasCode: false, language: '' };
            }

            if (!contentObj || !contentObj.text || !contentObj.text.trim()) {
                if (window.honest?.setStatus) window.honest.setStatus('No writable content found');
                return;
            }

            this.isAutoWriting = true;
            this.autoWriteProgress = 0;
            this.autoWriteStatus = startDelayMs > 0 ? 'Starting...' : 'Writing...';
            this.requestUpdate();

            if (window.honest?.setStatus) {
                const isMac = Boolean(window.honest?.isMacOS);
                const stopHint = isMac ? 'Cmd+Alt+D or Cmd+Alt+W' : 'Alt+D or Ctrl+Alt+W';
                window.honest.setStatus(`Auto-writing ${contentObj.type} answer... (Press ${stopHint} to stop)`);
            }

            const res = await window.honest.autoWrite.start(contentObj.text, {
                mode: targetMode,
                speed: targetSpeed,
                startDelayMs,
                contentType: contentObj.type,
                language: contentObj.language || '',
            });

            if (res && res.success) {
                this.autoWriteStatus = 'Done!';
                if (window.honest?.setStatus) window.honest.setStatus('Auto-write complete!');
            } else if (res && res.cancelled) {
                this.autoWriteStatus = 'Cancelled';
                if (window.honest?.setStatus) window.honest.setStatus('Auto-write stopped');
            } else {
                this.autoWriteStatus = 'Error';
                if (window.honest?.setStatus) window.honest.setStatus(`Auto-write error: ${res?.error || 'failed'}`);
            }
        } catch (err) {
            console.error('Auto-write error:', err);
            this.autoWriteStatus = 'Error';
        } finally {
            setTimeout(() => {
                if (this.isConnected) {
                    this.isAutoWriting = false;
                    this.autoWriteStatus = '';
                    this.requestUpdate();
                }
            }, 1600);
        }
    }

    async handleCopyResponse() {
        const text = this._getDisplayedResponse();
        if (!text || text.startsWith('Listening to your') || text.startsWith('Ready (')) return;
        try {
            await navigator.clipboard.writeText(text);
            this._copySuccess = true;
            this.requestUpdate();
            setTimeout(() => {
                this._copySuccess = false;
                this.requestUpdate();
            }, 2000);
        } catch (e) {
            console.error('Copy failed:', e);
        }
    }

    _renderTeleprompter() {
        if (!this._isTeleprompterVisible()) return '';
        const isMac = Boolean(window.honest?.isMacOS);
        const spokenText = this._toSpokenTeleprompterText(this._getDisplayedResponse()) || 'Listening for interview question…';
        return html`
            <div class="teleprompter-dock" style="--teleprompter-font-size: ${this.teleprompterFontSize}px">
                <div
                    class="teleprompter-viewport"
                    title="Hover to pause"
                    @mouseenter=${() => {
                        this._tpHovered = true;
                    }}
                    @mouseleave=${() => {
                        this._tpHovered = false;
                    }}
                >
                    <span class="teleprompter-track">${spokenText}</span>
                </div>
                <div class="teleprompter-header">
                    <div class="teleprompter-meta">
                        <span class="teleprompter-badge">Teleprompter</span>
                        ${
                            this.liveTranscription
                                ? html`<span class="teleprompter-transcript" title=${this.liveTranscription}
                                      >Interviewer: “${this.liveTranscription}”</span
                                  >`
                                : html`<span class="teleprompter-transcript">Listening in real time…</span>`
                        }
                    </div>
                    <div class="teleprompter-controls">
                        <button class="tp-btn active" @click=${this._toggleTeleprompterPlay} title="Play / Pause (Space)">
                            ${this.teleprompterPlaying ? '⏸ Pause' : '▶ Play'}
                        </button>
                        <button class="tp-btn" @click=${this._cycleTeleprompterSpeed} title="Cycle scroll speed ([ / ])">
                            ${this.teleprompterSpeed || 1.5}×
                        </button>
                        <button class="tp-btn" @click=${() => this._resetTeleprompterPosition()} title="Replay from start">↺</button>
                        <button class="tp-btn" @click=${this._toggleTeleprompter} title="Exit Teleprompter (${isMac ? 'Cmd+Shift+T' : 'Ctrl+Shift+T'})">
                            Exit
                        </button>
                    </div>
                </div>
                <div class="teleprompter-hint">
                    ${isMac ? 'Cmd+Shift+T' : 'Ctrl+Shift+T'} toggle · Space pause · [ / ] speed · Hover to pause
                </div>
            </div>
        `;
    }

    render() {
        const hasMultipleResponses = this.responses.length > 1;
        const hasValidResponse = this.responses.length > 0 && this.currentResponseIndex >= 0;
        const isMac = Boolean(window.honest?.isMacOS);

        return html`
            ${this._renderTeleprompter()}
            <div class="response-container" id="responseContainer" style=${this._isTeleprompterVisible() ? 'display:none' : ''}></div>

            ${
                hasValidResponse
                    ? html`
                          <div class="response-actions-bar">
                              <div class="response-actions-left">
                                  <button
                                      class="autowrite-btn ${this.isAutoWriting ? 'writing' : ''} ${this._autoWriteHoverArming ? 'hover-arming' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('autowrite')}
                                      @mouseleave=${() => this._onActionHoverLeave('autowrite')}
                                      @click=${() => this.handleAutoWriteToggle()}
                                      title="Hover briefly or click to Auto-Write into the active window (${isMac ? 'Cmd+Alt+W' : 'Ctrl+Alt+W'})"
                                  >
                                      <span class="autowrite-icon">
                                          ${
                                              this.isAutoWriting
                                                  ? html`<span class="writing-pulse"></span>`
                                                  : html`<svg
                                                        width="13"
                                                        height="13"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        stroke-width="2"
                                                        stroke-linecap="round"
                                                        stroke-linejoin="round"
                                                    >
                                                        <path d="M12 20h9" />
                                                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                                    </svg>`
                                          }
                                      </span>
                                      <span class="autowrite-label"
                                          >${this.autoWriteStatus || (this._autoWriteHoverArming ? 'Hold…' : this.isAutoWriting ? `Typing ${this.autoWriteProgress}%` : 'Auto-Write')}</span
                                      >
                                      ${this.isAutoWriting ? html`<span class="autowrite-stop-tag">Esc</span>` : ''}
                                  </button>
                                  <button
                                      class="action-pill-btn ${this._hoverAction === 'copy' ? 'hover-preview' : ''} ${this._copySuccess ? 'active' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('copy')}
                                      @mouseleave=${() => this._onActionHoverLeave('copy')}
                                      @click=${this.handleCopyResponse}
                                      title="Hover or click to copy response without changing focus"
                                  >
                                      <svg
                                          width="12"
                                          height="12"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          stroke-width="2"
                                          stroke-linecap="round"
                                          stroke-linejoin="round"
                                      >
                                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                      </svg>
                                      <span>${this._copySuccess ? 'Copied!' : 'Copy'}</span>
                                  </button>
                                  <button
                                      class="action-pill-btn ${this.teleprompterEnabled ? 'active' : ''} ${this._hoverAction === 'teleprompter' ? 'hover-preview' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('teleprompter')}
                                      @mouseleave=${() => this._onActionHoverLeave('teleprompter')}
                                      @click=${this._toggleTeleprompter}
                                      title="Hover to preview Teleprompter, click to lock as default"
                                  >
                                      <span>${this.teleprompterEnabled ? 'Teleprompter On' : 'Teleprompter'}</span>
                                  </button>
                                  <button
                                      class="action-pill-btn ${this._lockedFormat === 'shorter' ? 'active' : ''} ${this._hoverAction === 'shorter' ? 'hover-preview' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('shorter')}
                                      @mouseleave=${() => this._onActionHoverLeave('shorter')}
                                      @click=${() => this._toggleLockedFormat('shorter')}
                                      title="Hover to preview shorter view, click to set as default"
                                  >
                                      <span>Shorter</span>
                                  </button>
                                  <button
                                      class="action-pill-btn ${this._lockedFormat === 'bullets' ? 'active' : ''} ${this._hoverAction === 'bullets' ? 'hover-preview' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('bullets')}
                                      @mouseleave=${() => this._onActionHoverLeave('bullets')}
                                      @click=${() => this._toggleLockedFormat('bullets')}
                                      title="Hover to preview bullets, click to set as default"
                                  >
                                      <span>Bullets</span>
                                  </button>
                                  <button
                                      class="action-pill-btn ${this._lockedFormat === 'simpler' ? 'active' : ''} ${this._hoverAction === 'simpler' ? 'hover-preview' : ''}"
                                      @mouseenter=${() => this._onActionHoverEnter('simpler')}
                                      @mouseleave=${() => this._onActionHoverLeave('simpler')}
                                      @click=${() => this._toggleLockedFormat('simpler')}
                                      title="Hover to preview simpler view, click to set as default"
                                  >
                                      <span>Simpler</span>
                                  </button>
                              </div>
                              ${
                                  hasMultipleResponses
                                      ? html`
                                            <div class="response-nav-pills">
                                                <button
                                                    class="nav-btn"
                                                    @click=${this.navigateToPreviousResponse}
                                                    ?disabled=${this.currentResponseIndex <= 0}
                                                    title="Previous response"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                        <path
                                                            fill-rule="evenodd"
                                                            d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
                                                            clip-rule="evenodd"
                                                        />
                                                    </svg>
                                                </button>
                                                <span class="response-counter">${this.currentResponseIndex + 1} of ${this.responses.length}</span>
                                                <button
                                                    class="nav-btn"
                                                    @click=${this.navigateToNextResponse}
                                                    ?disabled=${this.currentResponseIndex >= this.responses.length - 1}
                                                    title="Next response"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                        <path
                                                            fill-rule="evenodd"
                                                            d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
                                                            clip-rule="evenodd"
                                                        />
                                                    </svg>
                                                </button>
                                            </div>
                                        `
                                      : ''
                              }
                          </div>
                      `
                    : ''
            }
            ${
                this.stagedScreenshots && this.stagedScreenshots.length > 0
                    ? html`
                          <div class="context-window-panel">
                              <div class="context-window-header">
                                  <div class="context-window-title">
                                      <svg
                                          width="14"
                                          height="14"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          stroke-width="2"
                                          stroke-linecap="round"
                                          stroke-linejoin="round"
                                      >
                                          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                          <line x1="8" y1="21" x2="16" y2="21" />
                                          <line x1="12" y1="17" x2="12" y2="21" />
                                      </svg>
                                      <span><strong>Multi-Shot Context Window</strong> (${this.stagedScreenshots.length} screens loaded)</span>
                                  </div>
                                  <div class="context-window-actions">
                                      <button
                                          class="context-btn-text"
                                          @click=${this.clearStagedScreenshots}
                                          title="Clear all screenshots from context"
                                      >
                                          Clear All
                                      </button>
                                  </div>
                              </div>
                              <div class="context-thumbnail-strip">
                                  ${this.stagedScreenshots.map(
                                      (item, idx) => html`
                                          <div
                                              class="context-card"
                                              @click=${() => this.openPreviewModal(item)}
                                              title="Click to preview Screenshot #${idx + 1}"
                                          >
                                              <div class="context-card-thumb-wrap">
                                                  <img
                                                      src="${item.previewUrl || `data:image/jpeg;base64,${item.base64 || item}`}"
                                                      alt="Screen ${idx + 1}"
                                                  />
                                                  <button
                                                      class="context-card-close"
                                                      @click=${e => {
                                                          e.stopPropagation();
                                                          this.removeStagedItem(idx);
                                                      }}
                                                      title="Remove this screenshot"
                                                  >
                                                      ✕
                                                  </button>
                                              </div>
                                              <div class="context-card-footer">
                                                  <span class="context-card-badge">#${idx + 1}</span>
                                                  <span class="context-card-time">${item.timestamp || ''}</span>
                                              </div>
                                          </div>
                                      `
                                  )}
                              </div>
                              <div class="context-window-hint">
                                  <span
                                      >💡 Press <strong>Ctrl+Enter</strong> to solve all as 1 question • <strong>Shift+Ctrl+Enter</strong> to add
                                      more</span
                                  >
                              </div>
                          </div>
                      `
                    : ''
            }

            ${
                this._needsScreenPermission
                    ? html`
                          <div class="context-window-panel" style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 14px;">
                              <span style="font-size:12px; color:var(--text-primary); line-height:1.4;">
                                  Enable <strong>honest</strong> in <strong>Screen &amp; System Audio Recording</strong> (toggle OFF/ON if already listed) and reopen HONEST.
                              </span>
                              <button
                                  class="action-pill-btn active"
                                  style="white-space:nowrap; flex-shrink:0;"
                                  @click=${() => window.honest?.openScreenRecordingSettings?.()}
                              >
                                  Open Screen Recording Settings
                              </button>
                          </div>
                      `
                    : ''
            }

            <div class="input-bar">
                <div class="input-bar-inner">
                    <input type="text" id="textInput" placeholder="Type a message..." @keydown=${this.handleTextKeydown} />
                </div>
                <button
                    class="analyze-btn ${this.isAnalyzing ? 'analyzing' : ''}"
                    @click=${e => (e.shiftKey ? this.handleStageScreenshot() : this.handleScreenAnswer())}
                    title="${this.stagedCount > 0 ? `Solve all ${this.stagedCount} queued screenshots as a single question (Ctrl+Enter)` : 'Analyze screen (Ctrl+Enter). Shift+Click to queue screenshot.'}"
                >
                    <canvas class="analyze-canvas"></canvas>
                    <span class="analyze-btn-content">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
                            <path
                                fill="none"
                                stroke="currentColor"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M13 3v7h6l-8 11v-7H5z"
                            />
                        </svg>
                        ${this.stagedCount > 0 ? `Solve All (${this.stagedCount})` : 'Analyze'}
                    </span>
                </button>
                <button
                    class="analyze-btn ${this.isAnalyzing ? 'analyzing' : ''}"
                    @click=${this.handleStageScreenshot}
                    title="Queue screenshot without answering (Shift+Ctrl+Enter). Press Ctrl+Enter to solve all as 1 question."
                >
                    <span class="analyze-btn-content">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                        </svg>
                        + Screen${this.stagedCount > 0 ? ` (${this.stagedCount})` : ''}
                    </span>
                </button>
                ${
                    this.stagedCount > 0
                        ? html`
                              <button
                                  class="analyze-btn"
                                  @click=${this.clearStagedScreenshots}
                                  title="Clear queued screenshots"
                                  style="padding: 0 10px; color: var(--text-muted);"
                              >
                                  ✕
                              </button>
                          `
                        : ''
                }
            </div>

            ${
                this.previewModalItem
                    ? html`
                          <div class="preview-modal-backdrop" @click=${this.closePreviewModal}>
                              <div class="preview-modal-dialog" @click=${e => e.stopPropagation()}>
                                  <div class="preview-modal-header">
                                      <span>Screenshot Preview (${this.previewModalItem.timestamp || ''})</span>
                                      <button class="preview-modal-close" @click=${this.closePreviewModal}>✕</button>
                                  </div>
                                  <div class="preview-modal-body">
                                      <img
                                          src="${
                                              this.previewModalItem.previewUrl ||
                                              `data:image/jpeg;base64,${this.previewModalItem.base64 || this.previewModalItem}`
                                          }"
                                          alt="Preview"
                                      />
                                  </div>
                              </div>
                          </div>
                      `
                    : ''
            }
        `;
    }
}

customElements.define('assistant-view', AssistantView);
