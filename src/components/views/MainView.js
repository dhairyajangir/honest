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
            justify-content: center;
            overflow-y: auto;
            padding: 24px var(--space-lg) 32px;
        }

        .form-wrapper {
            width: 100%;
            max-width: 580px;
            margin: auto 0;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .page-title {
            font-size: 20px;
            font-weight: 600;
            letter-spacing: -0.025em;
            line-height: 1.25;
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
            font-size: 13px;
            color: var(--text-secondary);
            line-height: 1.5;
            margin-bottom: 6px;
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
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            background: var(--bg-surface);
            overflow: hidden;
            transition:
                background 160ms ease,
                border-color 160ms ease;
        }

        .config-section:hover {
            background: rgba(255, 255, 255, 0.025);
            border-color: rgba(255, 255, 255, 0.14);
        }

        .config-section[open] {
            background: var(--bg-surface);
            border-color: rgba(255, 255, 255, 0.1);
        }

        .config-summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding: 15px 18px;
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
            gap: 14px;
            padding: 16px 18px;
            border-top: 1px solid rgba(255, 255, 255, 0.07);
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
            background: var(--text-primary);
            color: var(--bg-app);
            border: 1px solid rgba(128, 128, 128, 0.22);
            padding: 13px 20px;
            border-radius: 10px;
            font-size: 13.5px;
            font-weight: 600;
            letter-spacing: -0.01em;
            cursor: pointer;
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition:
                background 200ms ease,
                color 200ms ease,
                border-color 200ms ease,
                opacity 160ms ease;
        }

        .start-button .btn-label {
            position: relative;
            z-index: 2;
            display: flex;
            align-items: center;
            gap: var(--space-sm);
        }

        .start-button:hover:not(.disabled) {
            background: var(--accent-hover, #ffffff);
            border-color: rgba(128, 128, 128, 0.35);
        }

        .start-button:active:not(.disabled) {
            opacity: 0.92;
        }

        /* ── Brand Hero & Minimal Home Card ── */

        .brand-hero {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 8px;
            padding-bottom: 4px;
        }

        .brand-wordmark {
            height: 64px;
            width: auto;
            max-width: 100%;
            display: block;
            user-select: none;
        }

        .brand-wordmark .wm-letter {
            font-family: 'Arial Black', 'Helvetica Neue', Helvetica, Arial, sans-serif;
            font-weight: 900;
            font-size: 168px;
            fill: var(--bg-app);
            stroke: var(--text-primary);
            stroke-width: 5;
            stroke-linejoin: round;
            paint-order: stroke fill;
        }

        .brand-meta {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            flex-wrap: wrap;
        }

        .home-card {
            background: var(--bg-surface);
            border: 1px solid rgba(128, 128, 128, 0.18);
            border-radius: 12px;
            overflow: hidden;
            transition: border-color 180ms ease;
        }

        .home-card:hover {
            border-color: rgba(128, 128, 128, 0.28);
        }

        .home-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding: 15px 18px;
            border-bottom: 1px solid rgba(128, 128, 128, 0.14);
            transition: background 180ms ease;
        }

        .home-row:last-child {
            border-bottom: none;
        }

        .home-row:hover {
            background: rgba(128, 128, 128, 0.06);
        }

        .home-row-info {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
            flex: 1;
        }

        .home-row-label {
            font-size: 13.5px;
            font-weight: 500;
            letter-spacing: -0.01em;
            color: var(--text-primary);
        }

        .home-row-desc {
            font-size: 12px;
            color: var(--text-muted);
            line-height: 1.4;
        }

        .home-row-control {
            flex-shrink: 0;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .home-select {
            width: 224px;
            appearance: none;
            -webkit-appearance: none;
            background-color: var(--bg-elevated);
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%238b919c' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
            background-position: right 10px center;
            background-repeat: no-repeat;
            background-size: 14px;
            color: var(--text-primary);
            border: 1px solid rgba(128, 128, 128, 0.2);
            border-radius: 8px;
            padding: 8px 32px 8px 12px;
            font-size: 12.5px;
            font-weight: 500;
            cursor: pointer;
            transition:
                border-color 180ms ease,
                background-color 180ms ease,
                color 180ms ease;
        }

        .home-select:hover {
            border-color: rgba(128, 128, 128, 0.36);
            background-color: var(--bg-hover);
        }

        .home-select:focus {
            outline: none;
            border-color: var(--text-primary);
        }

        .segmented {
            display: inline-flex;
            align-items: center;
            padding: 3px;
            border-radius: 9px;
            background: var(--bg-elevated);
            border: 1px solid rgba(128, 128, 128, 0.18);
            gap: 2px;
        }

        .seg-btn {
            border: none;
            background: transparent;
            color: var(--text-secondary);
            font-size: 12px;
            font-weight: 500;
            padding: 6px 12px;
            border-radius: 6px;
            cursor: pointer;
            transition:
                background 180ms ease,
                color 180ms ease;
        }

        .seg-btn:hover:not(.active) {
            color: var(--text-primary);
            background: rgba(128, 128, 128, 0.1);
        }

        .seg-btn.active {
            background: var(--bg-surface);
            color: var(--text-primary);
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
        }

        .ready-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 5px 11px;
            border-radius: 9999px;
            background: var(--bg-elevated);
            border: 1px solid rgba(128, 128, 128, 0.18);
            color: var(--text-secondary);
            font-size: 12px;
            font-weight: 500;
        }

        .ready-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--success);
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
        _licenseKey: { state: true },
        _licenseStatus: { state: true },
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
        this._groqModel = 'llama-3.3-70b-versatile';
        this._groqImageModel = 'meta-llama/llama-4-scout-17b-16e-instruct';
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
            this._groqModel = config.groqModel || 'llama-3.3-70b-versatile';
            this._groqImageModel = config.groqImageModel || 'meta-llama/llama-4-scout-17b-16e-instruct';
            this._disableGroqThinking = config.disableGroqThinking === true;
            this._openrouterKey = (await cheatingDaddy.storage.getOpenRouterApiKey().catch(() => '')) || '';
            const directCredentials = await cheatingDaddy.storage.getCredentials();
            this._xaiKey = directCredentials.xaiApiKey || '';
            this._deepseekKey = directCredentials.deepseekApiKey || '';
            this._licenseKey = directCredentials.licenseKey || '';
            if (this._licenseKey) {
                cheatingDaddy.verifyLicense(this._licenseKey).then(res => {
                    if (res && res.valid) {
                        this._licenseStatus = `${(res.plan || 'pro').toUpperCase()} · ${res.remaining}/${res.limit} left`;
                    } else if (res && res.error) {
                        this._licenseStatus = res.error;
                    }
                }).catch(() => {});
            }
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

        if (this._mode === 'local') {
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
        const providerNames = {
            auto: 'Auto Router',
            deepseek: 'DeepSeek',
            xai: 'xAI (Grok)',
            groq: 'Groq',
            openrouter: 'OpenRouter',
            gemini: 'Gemini',
        };
        const activeProvider = providerNames[this._aiResponseProvider] || 'DeepSeek';
        return html`
            <div class="home-card">
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">License Key</span>
                        <span class="home-row-desc">${this._licenseStatus || 'Unlock bundled AI & monthly quota'}</span>
                    </div>
                    <div class="home-row-control" style="display:flex; gap:6px; align-items:center;">
                        <input
                            type="text"
                            class="control-input ${this._keyError ? 'error' : ''}"
                            placeholder="HONEST-XXXX-XXXX-XXXX"
                            .value=${this._licenseKey || ''}
                            @input=${async e => {
                                this._licenseKey = e.target.value.trim().toUpperCase();
                                await cheatingDaddy.storage.setCredentials({ licenseKey: this._licenseKey });
                                this._licenseStatus = '';
                            }}
                            style="width:185px; font-family:monospace;"
                        />
                        <button
                            class="seg-btn"
                            @click=${async () => {
                                if (!this._licenseKey) {
                                    this.onExternalLink('https://beinghonest.here/#pricing');
                                    return;
                                }
                                this._licenseStatus = 'Checking...';
                                const res = await cheatingDaddy.verifyLicense(this._licenseKey);
                                this._licenseStatus = res.valid
                                    ? `${(res.plan || 'pro').toUpperCase()} · ${res.remaining}/${res.limit} left`
                                    : (res.error || 'Invalid key');
                            }}
                        >
                            ${this._licenseKey ? 'Verify' : 'Get Key'}
                        </button>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">AI Engine</span>
                        <span class="home-row-desc">Choose cloud API routing or offline local models</span>
                    </div>
                    <div class="home-row-control">
                        <div class="segmented" role="group" aria-label="AI Engine">
                            <button class="seg-btn active" @click=${() => this._saveMode('byok')}>Cloud / API</button>
                            <button class="seg-btn" @click=${() => this._saveMode('local')}>Local AI</button>
                        </div>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">Session Mode</span>
                        <span class="home-row-desc">Tailors system prompt, teleprompter, and provider routing</span>
                    </div>
                    <div class="home-row-control">
                        <select
                            id="home-session-profile"
                            class="home-select"
                            .value=${this.selectedProfile}
                            @change=${e => this._handleProfileChange(e)}
                        >
                            <option value="interview">Job Interview (Teleprompter)</option>
                            <option value="coding">Coding &amp; Technical Interview</option>
                            <option value="exam">Exam Assistant</option>
                            <option value="versatile_exam">Versatile Question Master</option>
                            <option value="sales">Sales Call</option>
                            <option value="meeting">Business Meeting</option>
                            <option value="presentation">Presentation</option>
                            <option value="negotiation">Negotiation</option>
                        </select>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">Configuration</span>
                        <span class="home-row-desc">API Keys &amp; Caps Lock LED live in Settings</span>
                    </div>
                    <div class="home-row-control">
                        <span class="ready-pill"><span class="ready-dot"></span>${activeProvider}</span>
                    </div>
                </div>
            </div>

            ${this._renderStartButton()}
        `;
    }

    // ── Local AI mode ──

    _renderLocalMode() {
        return html`
            <div class="home-card">
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">License Key</span>
                        <span class="home-row-desc">${this._licenseStatus || 'Unlock bundled AI & monthly quota'}</span>
                    </div>
                    <div class="home-row-control" style="display:flex; gap:6px; align-items:center;">
                        <input
                            type="text"
                            class="control-input ${this._keyError ? 'error' : ''}"
                            placeholder="HONEST-XXXX-XXXX-XXXX"
                            .value=${this._licenseKey || ''}
                            @input=${async e => {
                                this._licenseKey = e.target.value.trim().toUpperCase();
                                await cheatingDaddy.storage.setCredentials({ licenseKey: this._licenseKey });
                                this._licenseStatus = '';
                            }}
                            style="width:185px; font-family:monospace;"
                        />
                        <button
                            class="seg-btn"
                            @click=${async () => {
                                if (!this._licenseKey) {
                                    this.onExternalLink('https://beinghonest.here/#pricing');
                                    return;
                                }
                                this._licenseStatus = 'Checking...';
                                const res = await cheatingDaddy.verifyLicense(this._licenseKey);
                                this._licenseStatus = res.valid
                                    ? `${(res.plan || 'pro').toUpperCase()} · ${res.remaining}/${res.limit} left`
                                    : (res.error || 'Invalid key');
                            }}
                        >
                            ${this._licenseKey ? 'Verify' : 'Get Key'}
                        </button>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">AI Engine</span>
                        <span class="home-row-desc">Runs llama.cpp and whisper.cpp locally on your machine</span>
                    </div>
                    <div class="home-row-control">
                        <div class="segmented" role="group" aria-label="AI Engine">
                            <button class="seg-btn" @click=${() => this._saveMode('byok')}>Cloud / API</button>
                            <button class="seg-btn active" @click=${() => this._saveMode('local')}>Local AI</button>
                        </div>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">Session Mode</span>
                        <span class="home-row-desc">Tailors system prompt and teleprompter behavior</span>
                    </div>
                    <div class="home-row-control">
                        <select
                            id="home-session-profile-local"
                            class="home-select"
                            .value=${this.selectedProfile}
                            @change=${e => this._handleProfileChange(e)}
                        >
                            <option value="interview">Job Interview (Teleprompter)</option>
                            <option value="coding">Coding &amp; Technical Interview</option>
                            <option value="exam">Exam Assistant</option>
                            <option value="versatile_exam">Versatile Question Master</option>
                            <option value="sales">Sales Call</option>
                            <option value="meeting">Business Meeting</option>
                            <option value="presentation">Presentation</option>
                            <option value="negotiation">Negotiation</option>
                        </select>
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">Language Model</span>
                        <span class="home-row-desc">Q4 uses less memory; Q8 preserves higher quality</span>
                    </div>
                    <div class="home-row-control" style="flex-direction: column; align-items: flex-end; gap: 6px;">
                        <select
                            class="home-select"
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
                                          class="home-select"
                                          style="cursor:text;"
                                          placeholder="owner/repo:quant or /model.gguf"
                                          .value=${this._localLlmModel}
                                          @input=${event => this._saveLocalLlmModel(event.target.value)}
                                      />
                                  `
                                : ''
                        }
                    </div>
                </div>
                <div class="home-row">
                    <div class="home-row-info">
                        <span class="home-row-label">Whisper Model ${this.whisperDownloading ? '· Downloading…' : ''}</span>
                        <span class="home-row-desc">Local speech-to-text downloaded automatically on first use</span>
                    </div>
                    <div class="home-row-control">
                        <select class="home-select" .value=${this._whisperModel} @change=${e => this._saveWhisperModel(e.target.value)}>
                            <option value="tiny.en" ?selected=${this._whisperModel === 'tiny.en'}>Tiny English (75 MB)</option>
                            <option value="base.en" ?selected=${this._whisperModel === 'base.en'}>Base English (142 MB)</option>
                            <option value="small.en" ?selected=${this._whisperModel === 'small.en'}>Small English (466 MB)</option>
                        </select>
                    </div>
                </div>
            </div>

            ${this._renderStartButton()}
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
                <div class="brand-hero">
                    <svg class="brand-wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 240" role="img" aria-label="HONEST.">
                        <text x="14" y="206" class="wm-letter">H</text>
                        <g transform="translate(226, 146)">
                            <ellipse cx="0" cy="0" rx="68" ry="66" fill="var(--bg-app)" stroke="var(--text-primary)" stroke-width="5" />
                            <rect x="-38" y="-12" width="24" height="7" rx="2" fill="var(--text-primary)" />
                            <path d="M-36 -5 A10 8 0 0 0 -16 -5 Z" fill="var(--text-primary)" />
                            <rect x="14" y="-12" width="24" height="7" rx="2" fill="var(--text-primary)" />
                            <path d="M16 -5 A10 8 0 0 0 36 -5 Z" fill="var(--text-primary)" />
                            <rect x="-18" y="20" width="36" height="7" rx="3.5" fill="var(--text-primary)" />
                        </g>
                        <g transform="translate(292, 46)">
                            <path
                                d="M0 -34 Q4 -4 34 0 Q4 4 0 34 Q-4 4 -34 0 Q-4 -4 0 -34 Z"
                                fill="var(--text-muted)"
                                stroke="var(--text-primary)"
                                stroke-width="4"
                                stroke-linejoin="round"
                            />
                            <line x1="-26" y1="26" x2="26" y2="-26" stroke="var(--text-primary)" stroke-width="9" stroke-linecap="round" />
                            <line x1="-26" y1="26" x2="26" y2="-26" stroke="var(--bg-app)" stroke-width="4" stroke-linecap="round" />
                        </g>
                        <text x="304" y="206" class="wm-letter" letter-spacing="-4">NEST</text>
                        <circle cx="888" cy="186" r="24" fill="var(--text-secondary)" stroke="var(--text-primary)" stroke-width="4" />
                    </svg>
                    <div class="brand-meta">
                        <span class="page-subtitle" style="margin-bottom: 0;">
                            ${this._mode === 'byok' ? 'Real-time stealth assistant powered by your API keys' : 'Run language and speech models locally on your machine'}
                        </span>
                        ${
                            this._mode === 'local'
                                ? html`<button class="help-btn" @click=${this._openLocalHelp} aria-label="Open Local AI help">${helpIcon}</button>`
                                : ''
                        }
                    </div>
                </div>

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
