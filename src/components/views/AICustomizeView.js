import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class AICustomizeView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .unified-page {
                height: 100%;
            }
            .unified-wrap {
                height: 100%;
            }
            section.surface {
                flex: 1;
                display: flex;
                flex-direction: column;
                padding: 0;
                overflow: hidden;
            }
            .ai-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 24px;
                padding: 16px 20px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            }
            .ai-row-info {
                display: flex;
                flex-direction: column;
                gap: 3px;
            }
            .ai-row-label {
                font-size: 13.5px;
                font-weight: 500;
                letter-spacing: -0.01em;
                color: var(--text-primary);
            }
            .ai-row-desc {
                font-size: 12px;
                color: var(--text-muted);
            }
            .ai-editor-wrap {
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 10px;
                padding: 16px 20px 18px;
                min-height: 0;
            }
            .ai-editor-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            .char-pill {
                font-family: var(--font-mono);
                font-variant-numeric: tabular-nums;
                font-size: 11px;
                color: var(--text-muted);
                background: var(--bg-elevated);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 9999px;
                padding: 2px 9px;
            }
            textarea.control {
                flex: 1;
                resize: none;
                overflow-y: auto;
                min-height: 140px;
                padding: 12px 14px;
                line-height: 1.55;
                font-size: 13px;
                background: var(--bg-app);
            }
        `,
    ];

    static properties = {
        selectedProfile: { type: String },
        onProfileChange: { type: Function },
        _context: { state: true },
    };

    constructor() {
        super();
        this.selectedProfile = 'interview';
        this.onProfileChange = () => {};
        this._context = '';
    }

    connectedCallback() {
        super.connectedCallback();
        // Reload on every (re)mount - this view is rebuilt on navigation.
        this._loadFromStorage();
    }

    async _loadFromStorage() {
        try {
            const prefs = await cheatingDaddy.storage.getPreferences();
            if (!this.isConnected) return;
            this._context = prefs.customPrompt || '';
            this.requestUpdate();
        } catch (error) {
            console.error('Error loading AI customize storage:', error);
        }
    }

    _handleProfileChange(e) {
        this.onProfileChange(e.target.value);
    }

    async _saveContext(val) {
        this._context = val;
        await cheatingDaddy.storage.updatePreference('customPrompt', val);
    }

    _getProfileName(profile) {
        const names = {
            interview: 'Job Interview',
            coding: 'Coding & Technical Interview',
            versatile_exam: 'Versatile Question Master',
            exam: 'Exam Assistant',
            sales: 'Sales Call',
            meeting: 'Business Meeting',
            presentation: 'Presentation',
            negotiation: 'Negotiation',
        };
        return names[profile] || profile;
    }

    render() {
        const profiles = [
            { value: 'interview', label: 'Job Interview' },
            { value: 'coding', label: 'Coding & Technical Interview' },
            { value: 'versatile_exam', label: 'Versatile Question Master' },
            { value: 'exam', label: 'Exam Assistant' },
            { value: 'sales', label: 'Sales Call' },
            { value: 'meeting', label: 'Business Meeting' },
            { value: 'presentation', label: 'Presentation' },
            { value: 'negotiation', label: 'Negotiation' },
        ];

        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    <div class="page-header">
                        <div class="page-title">AI Context</div>
                        <div class="page-subtitle">Choose your active assistant profile and custom session instructions.</div>
                    </div>

                    <section class="surface">
                        <div class="ai-row">
                            <div class="ai-row-info">
                                <span class="ai-row-label">Active Profile</span>
                                <span class="ai-row-desc">Shapes tone, formatting, and prompt strategy</span>
                            </div>
                            <select class="control" .value=${this.selectedProfile} @change=${this._handleProfileChange}>
                                ${profiles.map(profile => html`<option value=${profile.value}>${profile.label}</option>`)}
                            </select>
                        </div>
                        <div class="ai-editor-wrap">
                            <div class="ai-editor-top">
                                <div class="ai-row-info">
                                    <span class="ai-row-label">Custom Instructions</span>
                                    <span class="ai-row-desc">Sent as context at session start — auto-saved as you type</span>
                                </div>
                                <span class="char-pill">${(this._context || '').length} chars</span>
                            </div>
                            <textarea
                                class="control"
                                placeholder="Resume details, role requirements, preferred answer style, constraints..."
                                .value=${this._context}
                                @input=${e => this._saveContext(e.target.value)}
                            ></textarea>
                        </div>
                    </section>
                </div>
            </div>
        `;
    }
}

customElements.define('ai-customize-view', AICustomizeView);
