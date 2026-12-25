import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

const PROFILE_META = [
    { id: 'interview', label: 'Job Interview', subtitle: 'Anchor behavioral and technical answers in your local resume and target role.' },
    { id: 'coding', label: 'Coding Interview', subtitle: 'Customize preferred language, complexity constraints, and background context.' },
    { id: 'exam', label: 'Exam Assistant', subtitle: 'Tailor subject focus, MCQ/subjective format, and local formula sheets.' },
    { id: 'versatile_exam', label: 'Versatile Master', subtitle: 'Mixed-format assessment tuning with subject context and local notes.' },
    { id: 'sales', label: 'Sales Call', subtitle: 'Keep product positioning, buyer ICP, and objection playbooks local and ready.' },
    { id: 'meeting', label: 'Business Meeting', subtitle: 'Set meeting goals, audience framing, and prepared talking points.' },
    { id: 'presentation', label: 'Presentation', subtitle: 'Align talking points, audience context, and concise spoken delivery.' },
    { id: 'negotiation', label: 'Negotiation', subtitle: 'Keep targets, boundaries, and key leverage points private on your device.' },
];

export class AICustomizeView extends LitElement {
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
                grid-template-columns: 184px minmax(0, 1fr);
                gap: 32px;
                align-items: start;
            }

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

            .settings-main {
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 16px;
            }

            .section-header-row {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 16px;
                padding-bottom: 4px;
            }

            .section-header {
                display: flex;
                flex-direction: column;
                gap: 5px;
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

            .status-pill {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 5px 11px;
                border-radius: 9999px;
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                color: var(--text-secondary);
                font-size: 11.5px;
                font-weight: 500;
                white-space: nowrap;
            }

            .status-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: #22c55e;
            }

            .settings-card {
                background: var(--bg-surface);
                border: 1px solid var(--hairline);
                border-radius: 12px;
                overflow: hidden;
            }

            .setting-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 20px;
                padding: 15px 20px;
                border-bottom: 1px solid var(--hairline);
            }

            .setting-row:last-child {
                border-bottom: none;
            }

            .setting-info {
                display: flex;
                flex-direction: column;
                gap: 3px;
                min-width: 0;
            }

            .setting-label {
                font-size: 13.5px;
                font-weight: 500;
                letter-spacing: -0.01em;
                color: var(--text-primary);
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
                gap: 8px;
            }

            .minimal-input,
            .minimal-select {
                min-width: 215px;
                max-width: 260px;
                padding: 7px 11px;
                font-size: 12.5px;
                font-family: inherit;
                color: var(--text-primary);
                background: var(--bg-elevated);
                border: 1px solid var(--hairline);
                border-radius: 8px;
                outline: none;
                transition: border-color 150ms ease, background 150ms ease;
            }

            .minimal-input:focus,
            .minimal-select:focus,
            .editor-textarea:focus {
                border-color: var(--hairline-hover);
                background: var(--bg-app);
            }

            .segmented {
                display: inline-flex;
                padding: 3px;
                background: var(--bg-app);
                border: 1px solid var(--hairline);
                border-radius: 9px;
                gap: 2px;
            }

            .seg-btn {
                padding: 5px 11px;
                border: none;
                border-radius: 6px;
                background: transparent;
                color: var(--text-secondary);
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition: background 140ms ease, color 140ms ease;
            }

            .seg-btn:hover {
                color: var(--text-primary);
            }

            .seg-btn.active {
                background: var(--bg-elevated);
                color: var(--text-primary);
                box-shadow: inset 0 0 0 1px var(--hairline);
            }

            .editor-block {
                display: flex;
                flex-direction: column;
                gap: 12px;
                padding: 16px 20px 18px;
            }

            .editor-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                flex-wrap: wrap;
            }

            .editor-actions {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .ghost-btn {
                padding: 6px 11px;
                font-size: 12px;
                font-weight: 500;
                border-radius: 8px;
                border: 1px solid var(--hairline);
                background: var(--bg-elevated);
                color: var(--text-secondary);
                cursor: pointer;
                transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
            }

            .ghost-btn:hover {
                background: var(--bg-hover);
                color: var(--text-primary);
                border-color: var(--hairline-hover);
            }

            .ghost-btn.danger:hover {
                color: #f87171;
                border-color: rgba(239, 68, 68, 0.35);
            }

            .char-pill {
                font-family: var(--font-mono);
                font-variant-numeric: tabular-nums;
                font-size: 11px;
                color: var(--text-muted);
                background: var(--bg-app);
                border: 1px solid var(--hairline);
                border-radius: 9999px;
                padding: 3px 9px;
            }

            .editor-textarea {
                width: 100%;
                box-sizing: border-box;
                resize: vertical;
                min-height: 118px;
                padding: 12px 14px;
                border-radius: 9px;
                border: 1px solid var(--hairline);
                background: var(--bg-app);
                color: var(--text-primary);
                font-family: inherit;
                font-size: 13px;
                line-height: 1.55;
                outline: none;
            }

            .editor-textarea.tall {
                min-height: 156px;
            }

            .toggle-pill {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 5px 10px;
                border-radius: 8px;
                background: var(--bg-app);
                border: 1px solid var(--hairline);
                cursor: pointer;
                font-size: 12px;
                color: var(--text-secondary);
                user-select: none;
            }

            .toggle-pill input {
                accent-color: #22c55e;
                width: 13px;
                height: 13px;
                cursor: pointer;
            }
        `,
    ];

    static properties = {
        selectedProfile: { type: String },
        onProfileChange: { type: Function },
        _context: { state: true },
        _resume: { state: true },
        _includeResume: { state: true },
        _targetRole: { state: true },
        _experienceLevel: { state: true },
        _responseTone: { state: true },
        _responseLength: { state: true },
        _preferredLanguage: { state: true },
        _codingConstraints: { state: true },
        _examSubject: { state: true },
        _examFormat: { state: true },
        _studyNotes: { state: true },
        _includeStudyNotes: { state: true },
        _salesProduct: { state: true },
        _salesAudience: { state: true },
        _salesPlaybook: { state: true },
        _includeSalesPlaybook: { state: true },
        _meetingGoal: { state: true },
        _meetingAudience: { state: true },
        _meetingNotes: { state: true },
        _includeMeetingNotes: { state: true },
        _statusMessage: { state: true },
    };

    constructor() {
        super();
        this.selectedProfile = 'exam';
        this.onProfileChange = () => {};
        this._context = '';
        this._resume = '';
        this._includeResume = true;
        this._targetRole = '';
        this._experienceLevel = 'auto';
        this._responseTone = 'natural';
        this._responseLength = 'balanced';
        this._preferredLanguage = '';
        this._codingConstraints = '';
        this._examSubject = '';
        this._examFormat = 'auto';
        this._studyNotes = '';
        this._includeStudyNotes = true;
        this._salesProduct = '';
        this._salesAudience = '';
        this._salesPlaybook = '';
        this._includeSalesPlaybook = true;
        this._meetingGoal = '';
        this._meetingAudience = '';
        this._meetingNotes = '';
        this._includeMeetingNotes = true;
        this._statusMessage = '';
        this._activeFileTarget = null;
    }

    connectedCallback() {
        super.connectedCallback();
        this._loadFromStorage();
    }

    async _loadFromStorage() {
        try {
            const prefs = await honest.storage.getPreferences();
            if (!this.isConnected) return;
            if (prefs.selectedProfile) {
                this.selectedProfile = prefs.selectedProfile;
            }
            this._context = prefs.customPrompt || '';
            this._resume = prefs.userResume || '';
            this._includeResume = prefs.includeResumeInAi !== false;
            this._targetRole = prefs.targetRole || '';
            this._experienceLevel = prefs.experienceLevel || 'auto';
            this._responseTone = prefs.responseTone || 'natural';
            this._responseLength = prefs.responseLength || 'balanced';
            this._preferredLanguage = prefs.preferredLanguage || '';
            this._codingConstraints = prefs.codingConstraints || '';
            this._examSubject = prefs.examSubject || '';
            this._examFormat = prefs.examFormat || 'auto';
            this._studyNotes = prefs.studyNotes || '';
            this._includeStudyNotes = prefs.includeStudyNotesInAi !== false;
            this._salesProduct = prefs.salesProduct || '';
            this._salesAudience = prefs.salesAudience || '';
            this._salesPlaybook = prefs.salesPlaybook || '';
            this._includeSalesPlaybook = prefs.includeSalesPlaybookInAi !== false;
            this._meetingGoal = prefs.meetingGoal || '';
            this._meetingAudience = prefs.meetingAudience || '';
            this._meetingNotes = prefs.meetingNotes || '';
            this._includeMeetingNotes = prefs.includeMeetingNotesInAi !== false;
            this.requestUpdate();
        } catch (error) {
            console.error('Error loading AI customize storage:', error);
        }
    }

    _selectProfile(profileId) {
        this.selectedProfile = profileId;
        this.onProfileChange(profileId);
    }

    async _updatePref(key, stateProp, value) {
        this[stateProp] = value;
        await honest.storage.updatePreference(key, value);
    }

    _triggerFileImport(prefKey, stateProp) {
        this._activeFileTarget = { prefKey, stateProp };
        const input = this.shadowRoot?.getElementById('localDocInput');
        if (input) {
            input.value = '';
            input.click();
        }
    }

    async _handleFileSelected(e) {
        const file = e.target?.files?.[0];
        const target = this._activeFileTarget;
        if (!file || !target) return;
        try {
            const text = await file.text();
            const trimmed = (text || '').trim().slice(0, 24000);
            if (!trimmed) {
                this._flashStatus('Selected file is empty');
                return;
            }
            await this._updatePref(target.prefKey, target.stateProp, trimmed);
            this._flashStatus(`Imported ${file.name}`);
        } catch (err) {
            this._flashStatus(`Import failed: ${err.message}`);
        }
    }

    _flashStatus(msg) {
        this._statusMessage = msg;
        this.requestUpdate();
        setTimeout(() => {
            this._statusMessage = '';
            this.requestUpdate();
        }, 2800);
    }

    async _clearAllLocalContext() {
        await Promise.all([
            this._updatePref('userResume', '_resume', ''),
            this._updatePref('targetRole', '_targetRole', ''),
            this._updatePref('experienceLevel', '_experienceLevel', 'auto'),
            this._updatePref('responseTone', '_responseTone', 'natural'),
            this._updatePref('responseLength', '_responseLength', 'balanced'),
            this._updatePref('preferredLanguage', '_preferredLanguage', ''),
            this._updatePref('codingConstraints', '_codingConstraints', ''),
            this._updatePref('examSubject', '_examSubject', ''),
            this._updatePref('examFormat', '_examFormat', 'auto'),
            this._updatePref('studyNotes', '_studyNotes', ''),
            this._updatePref('salesProduct', '_salesProduct', ''),
            this._updatePref('salesAudience', '_salesAudience', ''),
            this._updatePref('salesPlaybook', '_salesPlaybook', ''),
            this._updatePref('meetingGoal', '_meetingGoal', ''),
            this._updatePref('meetingAudience', '_meetingAudience', ''),
            this._updatePref('meetingNotes', '_meetingNotes', ''),
            this._updatePref('customPrompt', '_context', ''),
        ]);
        this._flashStatus('Cleared all local AI context');
    }

    _renderProfileIcon(id) {
        switch (id) {
            case 'interview':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`;
            case 'coding':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`;
            case 'exam':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
            case 'versatile_exam':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
            case 'sales':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`;
            case 'meeting':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
            case 'presentation':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/></svg>`;
            case 'negotiation':
                return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12v9"/><path d="m12 12 8-4.5"/><path d="m12 12-8-4.5"/></svg>`;
            default:
                return '';
        }
    }

    _renderProfileFields(profile, languages) {
        if (profile === 'interview' || profile === 'coding') {
            const experienceLevels = [
                { value: 'auto', label: 'Auto (General)' },
                { value: 'entry', label: 'Entry / Junior' },
                { value: 'mid', label: 'Mid-Level' },
                { value: 'senior', label: 'Senior' },
                { value: 'staff', label: 'Staff / Principal / Lead' },
            ];
            return html`
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Target Role &amp; Company</span>
                        <span class="setting-desc">Tailors answers to the exact role you are interviewing for</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="text"
                            placeholder="e.g. Senior Backend @ Acme"
                            .value=${this._targetRole}
                            @input=${e => this._updatePref('targetRole', '_targetRole', e.target.value)}
                        />
                    </div>
                </div>
                ${
                    profile === 'interview'
                        ? html`
                              <div class="setting-row">
                                  <div class="setting-info">
                                      <span class="setting-label">Experience Level</span>
                                      <span class="setting-desc">Adjusts system design depth and leadership framing</span>
                                  </div>
                                  <div class="setting-control">
                                      <select
                                          class="minimal-select"
                                          .value=${this._experienceLevel}
                                          @change=${e => this._updatePref('experienceLevel', '_experienceLevel', e.target.value)}
                                      >
                                          ${experienceLevels.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                                      </select>
                                  </div>
                              </div>
                          `
                        : html`
                              <div class="setting-row">
                                  <div class="setting-info">
                                      <span class="setting-label">Coding Preferences</span>
                                      <span class="setting-desc">Complexity targets or style constraints</span>
                                  </div>
                                  <div class="setting-control">
                                      <input
                                          class="minimal-input"
                                          type="text"
                                          placeholder="e.g. Optimal O(n), iterative"
                                          .value=${this._codingConstraints}
                                          @input=${e => this._updatePref('codingConstraints', '_codingConstraints', e.target.value)}
                                      />
                                  </div>
                              </div>
                          `
                }
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Preferred Coding Language</span>
                        <span class="setting-desc">Default language when not specified on screen</span>
                    </div>
                    <div class="setting-control">
                        <select
                            class="minimal-select"
                            .value=${this._preferredLanguage}
                            @change=${e => this._updatePref('preferredLanguage', '_preferredLanguage', e.target.value)}
                        >
                            ${languages.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                        </select>
                    </div>
                </div>
            `;
        }

        if (profile === 'exam' || profile === 'versatile_exam') {
            const examFormats = [
                { value: 'auto', label: 'Auto-detect from screen' },
                { value: 'mcq_only', label: 'MCQ + 1-Line Reason' },
                { value: 'mcq_strict', label: 'Strict MCQ (Option Only)' },
                { value: 'subjective', label: 'Subjective / Theory' },
                { value: 'numerical', label: 'Numerical / Step-by-Step' },
            ];
            return html`
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Subject / Course</span>
                        <span class="setting-desc">Anchors terminology and formulas to your subject</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="text"
                            placeholder="e.g. Data Structures, DBMS"
                            .value=${this._examSubject}
                            @input=${e => this._updatePref('examSubject', '_examSubject', e.target.value)}
                        />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Exam Answer Format</span>
                        <span class="setting-desc">Choose strict MCQ output, step-by-step math, or theory</span>
                    </div>
                    <div class="setting-control">
                        <select
                            class="minimal-select"
                            .value=${this._examFormat}
                            @change=${e => this._updatePref('examFormat', '_examFormat', e.target.value)}
                        >
                            ${examFormats.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                        </select>
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Preferred Coding Language</span>
                        <span class="setting-desc">Default language for coding exam questions</span>
                    </div>
                    <div class="setting-control">
                        <select
                            class="minimal-select"
                            .value=${this._preferredLanguage}
                            @change=${e => this._updatePref('preferredLanguage', '_preferredLanguage', e.target.value)}
                        >
                            ${languages.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                        </select>
                    </div>
                </div>
            `;
        }

        if (profile === 'sales') {
            return html`
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Product / Offer</span>
                        <span class="setting-desc">What you are pitching and your core value prop</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="text"
                            placeholder="e.g. B2B observability platform"
                            .value=${this._salesProduct}
                            @input=${e => this._updatePref('salesProduct', '_salesProduct', e.target.value)}
                        />
                    </div>
                </div>
                <div class="setting-row">
                    <div class="setting-info">
                        <span class="setting-label">Target Buyer / ICP</span>
                        <span class="setting-desc">Persona and priorities of the prospect</span>
                    </div>
                    <div class="setting-control">
                        <input
                            class="minimal-input"
                            type="text"
                            placeholder="e.g. VP Engineering, 50-500 devs"
                            .value=${this._salesAudience}
                            @input=${e => this._updatePref('salesAudience', '_salesAudience', e.target.value)}
                        />
                    </div>
                </div>
            `;
        }

        return html`
            <div class="setting-row">
                <div class="setting-info">
                    <span class="setting-label">Topic &amp; Goal</span>
                    <span class="setting-desc">What you want to achieve in this session</span>
                </div>
                <div class="setting-control">
                    <input
                        class="minimal-input"
                        type="text"
                        placeholder="e.g. Architecture review / comp talk"
                        .value=${this._meetingGoal}
                        @input=${e => this._updatePref('meetingGoal', '_meetingGoal', e.target.value)}
                    />
                </div>
            </div>
            <div class="setting-row">
                <div class="setting-info">
                    <span class="setting-label">Audience / Counterparty</span>
                    <span class="setting-desc">Who you are speaking with so tone matches</span>
                </div>
                <div class="setting-control">
                    <input
                        class="minimal-input"
                        type="text"
                        placeholder="e.g. Engineering leadership"
                        .value=${this._meetingAudience}
                        @input=${e => this._updatePref('meetingAudience', '_meetingAudience', e.target.value)}
                    />
                </div>
            </div>
        `;
    }

    _renderLocalDocCard({ title, desc, prefKey, stateProp, value, includePrefKey, includeStateProp, includeValue, placeholder }) {
        return html`
            <div class="settings-card">
                <div class="editor-block">
                    <div class="editor-header">
                        <div class="setting-info">
                            <span class="setting-label">${title}</span>
                            <span class="setting-desc">${desc}</span>
                        </div>
                        <div class="editor-actions">
                            <label class="toggle-pill" title="Include or pause this context without deleting it">
                                <input
                                    type="checkbox"
                                    .checked=${includeValue}
                                    @change=${e => this._updatePref(includePrefKey, includeStateProp, e.target.checked)}
                                />
                                <span>Include in AI</span>
                            </label>
                            <button class="ghost-btn" @click=${() => this._triggerFileImport(prefKey, stateProp)}>Import .txt/.md</button>
                            <button class="ghost-btn danger" @click=${() => this._updatePref(prefKey, stateProp, '')}>Clear</button>
                            <span class="char-pill">${(value || '').length} chars</span>
                        </div>
                    </div>
                    <textarea
                        class="editor-textarea tall"
                        placeholder=${placeholder}
                        .value=${value}
                        @input=${e => this._updatePref(prefKey, stateProp, e.target.value)}
                    ></textarea>
                </div>
            </div>
        `;
    }

    _renderProfileDocCard(profile) {
        if (profile === 'interview' || profile === 'coding') {
            return this._renderLocalDocCard({
                title: 'My Resume / Background',
                desc: 'AI refers directly to your real projects, metrics, and skills (local only)',
                prefKey: 'userResume',
                stateProp: '_resume',
                value: this._resume,
                includePrefKey: 'includeResumeInAi',
                includeStateProp: '_includeResume',
                includeValue: this._includeResume,
                placeholder: 'Paste your resume, key projects, impact metrics, and tech stack here...',
            });
        }
        if (profile === 'exam' || profile === 'versatile_exam') {
            return this._renderLocalDocCard({
                title: 'Study Notes / Formula Sheet / Syllabus',
                desc: 'AI checks your local notes and formulas when solving exam questions',
                prefKey: 'studyNotes',
                stateProp: '_studyNotes',
                value: this._studyNotes,
                includePrefKey: 'includeStudyNotesInAi',
                includeStateProp: '_includeStudyNotes',
                includeValue: this._includeStudyNotes,
                placeholder: 'Paste key formulas, definitions, theorems, or syllabus notes here...',
            });
        }
        if (profile === 'sales') {
            return this._renderLocalDocCard({
                title: 'Sales Playbook & Objection Handling',
                desc: 'AI uses your differentiators and objection responses on live calls',
                prefKey: 'salesPlaybook',
                stateProp: '_salesPlaybook',
                value: this._salesPlaybook,
                includePrefKey: 'includeSalesPlaybookInAi',
                includeStateProp: '_includeSalesPlaybook',
                includeValue: this._includeSalesPlaybook,
                placeholder: 'Paste competitor comparisons, common objections, ROI stats, and case studies here...',
            });
        }
        return this._renderLocalDocCard({
            title: 'Key Talking Points / Brief',
            desc: 'AI anchors responses in your prepared outline, facts, and boundaries',
            prefKey: 'meetingNotes',
            stateProp: '_meetingNotes',
            value: this._meetingNotes,
            includePrefKey: 'includeMeetingNotesInAi',
            includeStateProp: '_includeMeetingNotes',
            includeValue: this._includeMeetingNotes,
            placeholder: 'Paste your talking points, agenda, metrics, or negotiation targets here...',
        });
    }

    render() {
        const meta = PROFILE_META.find(p => p.id === this.selectedProfile) || PROFILE_META[0];
        const tones = [
            { value: 'natural', label: 'Natural Spoken' },
            { value: 'star', label: 'STAR Method (Behavioral)' },
            { value: 'concise', label: 'Ultra-Concise' },
            { value: 'technical', label: 'Deep Technical' },
        ];
        const lengths = [
            { value: 'short', label: 'Short' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'detailed', label: 'Detailed' },
        ];
        const languages = [
            { value: '', label: 'Auto-detect' },
            { value: 'Python', label: 'Python' },
            { value: 'JavaScript / TypeScript', label: 'JS / TypeScript' },
            { value: 'C++', label: 'C++' },
            { value: 'Java', label: 'Java' },
            { value: 'Go', label: 'Go' },
            { value: 'Rust', label: 'Rust' },
        ];

        return html`
            <div class="settings-shell">
                <input
                    id="localDocInput"
                    type="file"
                    accept=".txt,.md,.markdown,.csv,.json"
                    style="display: none;"
                    @change=${e => this._handleFileSelected(e)}
                />
                <div class="settings-container">
                    <nav class="settings-rail" aria-label="AI profiles">
                        <div class="rail-heading">AI Profiles</div>
                        ${PROFILE_META.map(
                            profile => html`
                                <button
                                    class="rail-item ${this.selectedProfile === profile.id ? 'active' : ''}"
                                    @click=${() => this._selectProfile(profile.id)}
                                >
                                    ${this._renderProfileIcon(profile.id)}
                                    <span>${profile.label}</span>
                                </button>
                            `
                        )}
                    </nav>

                    <main class="settings-main">
                        <header class="section-header-row">
                            <div class="section-header">
                                <h1 class="section-title">${meta.label}</h1>
                                <p class="section-subtitle">${meta.subtitle}</p>
                            </div>
                            <span class="status-pill" title="Saved locally only (0o600); wiped on Emergency Erase">
                                <span class="status-dot"></span>
                                ${this._statusMessage || 'Local Only · 0o600'}
                            </span>
                        </header>

                        <div class="settings-card">
                            ${this._renderProfileFields(this.selectedProfile, languages)}

                            <div class="setting-row">
                                <div class="setting-info">
                                    <span class="setting-label">Answer Style / Tone</span>
                                    <span class="setting-desc">Spoken clarity, STAR behavioral format, concise, or technical</span>
                                </div>
                                <div class="setting-control">
                                    <select
                                        class="minimal-select"
                                        .value=${this._responseTone}
                                        @change=${e => this._updatePref('responseTone', '_responseTone', e.target.value)}
                                    >
                                        ${tones.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                                    </select>
                                </div>
                            </div>

                            <div class="setting-row">
                                <div class="setting-info">
                                    <span class="setting-label">Response Length</span>
                                    <span class="setting-desc">Controls how concise or detailed answers should be</span>
                                </div>
                                <div class="setting-control">
                                    <div class="segmented" role="group" aria-label="Response Length">
                                        ${lengths.map(
                                            opt => html`
                                                <button
                                                    class="seg-btn ${this._responseLength === opt.value ? 'active' : ''}"
                                                    @click=${() => this._updatePref('responseLength', '_responseLength', opt.value)}
                                                >
                                                    ${opt.label}
                                                </button>
                                            `
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        ${this._renderProfileDocCard(this.selectedProfile)}

                        <div class="settings-card">
                            <div class="editor-block">
                                <div class="editor-header">
                                    <div class="setting-info">
                                        <span class="setting-label">Custom Instructions</span>
                                        <span class="setting-desc">Optional extra rules, job description notes, or constraints</span>
                                    </div>
                                    <div class="editor-actions">
                                        <span class="char-pill">${(this._context || '').length} chars</span>
                                        <button class="ghost-btn danger" @click=${() => this._clearAllLocalContext()}>Clear All</button>
                                    </div>
                                </div>
                                <textarea
                                    class="editor-textarea"
                                    placeholder="Add any extra instructions, constraints, or formatting preferences..."
                                    .value=${this._context}
                                    @input=${e => this._updatePref('customPrompt', '_context', e.target.value)}
                                ></textarea>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        `;
    }
}

customElements.define('ai-customize-view', AICustomizeView);
