import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class AICustomizeView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .unified-page {
                height: 100%;
                overflow-y: auto;
            }
            .unified-wrap {
                gap: 14px;
                padding-bottom: 24px;
            }
            section.surface {
                display: flex;
                flex-direction: column;
                padding: 0;
                overflow: hidden;
            }
            .privacy-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                padding: 12px 16px;
                border-radius: 10px;
                background: rgba(34, 197, 94, 0.08);
                border: 1px solid rgba(34, 197, 94, 0.25);
            }
            .privacy-banner-text {
                display: flex;
                flex-direction: column;
                gap: 2px;
            }
            .privacy-title {
                font-size: 12.5px;
                font-weight: 600;
                color: #4ade80;
            }
            .privacy-desc {
                font-size: 11.5px;
                color: var(--text-secondary);
            }
            .ai-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 20px;
                padding: 13px 18px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            }
            .ai-row:last-child {
                border-bottom: none;
            }
            .ai-row-info {
                display: flex;
                flex-direction: column;
                gap: 2px;
                min-width: 0;
            }
            .ai-row-label {
                font-size: 13px;
                font-weight: 500;
                letter-spacing: -0.01em;
                color: var(--text-primary);
            }
            .ai-row-desc {
                font-size: 11.5px;
                color: var(--text-muted);
            }
            .ai-editor-wrap {
                display: flex;
                flex-direction: column;
                gap: 10px;
                padding: 14px 18px 16px;
            }
            .ai-editor-top {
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
            .mini-btn {
                padding: 5px 10px;
                font-size: 11.5px;
                font-weight: 500;
                border-radius: 6px;
                border: 1px solid rgba(255, 255, 255, 0.12);
                background: var(--bg-elevated);
                color: var(--text-secondary);
                cursor: pointer;
                transition: background 140ms ease, color 140ms ease;
            }
            .mini-btn:hover {
                background: var(--bg-hover);
                color: var(--text-primary);
            }
            .mini-btn.danger:hover {
                color: #f87171;
                border-color: rgba(248, 113, 113, 0.35);
            }
            input.control {
                min-width: 240px;
                max-width: 320px;
                padding: 7px 11px;
                font-size: 12.5px;
                border-radius: 7px;
                border: 1px solid rgba(255, 255, 255, 0.12);
                background: var(--bg-app);
                color: var(--text-primary);
                outline: none;
            }
            input.control:focus,
            select.control:focus,
            textarea.control:focus {
                border-color: rgba(255, 255, 255, 0.32);
            }
            select.control {
                min-width: 210px;
            }
            textarea.control {
                resize: vertical;
                overflow-y: auto;
                min-height: 110px;
                padding: 11px 13px;
                line-height: 1.5;
                font-size: 12.5px;
                background: var(--bg-app);
            }
            textarea.control.large-box {
                min-height: 150px;
            }
            .toggle-pill {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                cursor: pointer;
                font-size: 12px;
                color: var(--text-secondary);
                user-select: none;
            }
            .toggle-pill input {
                accent-color: #4ade80;
                width: 14px;
                height: 14px;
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
        _importStatus: { state: true },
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
        this._importStatus = '';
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

    _handleProfileChange(e) {
        this.selectedProfile = e.target.value;
        this.onProfileChange(e.target.value);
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
                this._importStatus = 'File was empty';
                return;
            }
            await this._updatePref(target.prefKey, target.stateProp, trimmed);
            this._importStatus = `Imported ${file.name} locally`;
            setTimeout(() => {
                this._importStatus = '';
                this.requestUpdate();
            }, 3000);
        } catch (err) {
            this._importStatus = `Could not read file: ${err.message}`;
        }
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
        this._importStatus = 'Cleared all local AI context';
        setTimeout(() => {
            this._importStatus = '';
            this.requestUpdate();
        }, 2500);
    }

    _renderLocalDocCard({ title, desc, prefKey, stateProp, value, includePrefKey, includeStateProp, includeValue, placeholder }) {
        return html`
            <section class="surface">
                <div class="ai-editor-wrap">
                    <div class="ai-editor-top">
                        <div class="ai-row-info">
                            <span class="ai-row-label">${title}</span>
                            <span class="ai-row-desc">${desc}</span>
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
                            <button class="mini-btn" @click=${() => this._triggerFileImport(prefKey, stateProp)}>Import .txt/.md</button>
                            <button class="mini-btn danger" @click=${() => this._updatePref(prefKey, stateProp, '')}>Clear</button>
                            <span class="char-pill">${(value || '').length} chars</span>
                        </div>
                    </div>
                    <textarea
                        class="control large-box"
                        placeholder=${placeholder}
                        .value=${value}
                        @input=${e => this._updatePref(prefKey, stateProp, e.target.value)}
                    ></textarea>
                </div>
            </section>
        `;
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
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Target Role &amp; Company</span>
                        <span class="ai-row-desc">Tailors answers to the exact role you are interviewing for</span>
                    </div>
                    <input
                        class="control"
                        type="text"
                        placeholder="e.g. Senior Backend Engineer @ Acme"
                        .value=${this._targetRole}
                        @input=${e => this._updatePref('targetRole', '_targetRole', e.target.value)}
                    />
                </div>
                ${
                    profile === 'interview'
                        ? html`
                              <div class="ai-row">
                                  <div class="ai-row-info">
                                      <span class="ai-row-label">Experience Level</span>
                                      <span class="ai-row-desc">Adjusts system design depth and leadership framing</span>
                                  </div>
                                  <select
                                      class="control"
                                      .value=${this._experienceLevel}
                                      @change=${e => this._updatePref('experienceLevel', '_experienceLevel', e.target.value)}
                                  >
                                      ${experienceLevels.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                                  </select>
                              </div>
                          `
                        : html`
                              <div class="ai-row">
                                  <div class="ai-row-info">
                                      <span class="ai-row-label">Coding Preferences</span>
                                      <span class="ai-row-desc">Complexity targets, style rules, or interview constraints</span>
                                  </div>
                                  <input
                                      class="control"
                                      type="text"
                                      placeholder="e.g. Optimal O(n), iterative over recursive"
                                      .value=${this._codingConstraints}
                                      @input=${e => this._updatePref('codingConstraints', '_codingConstraints', e.target.value)}
                                  />
                              </div>
                          `
                }
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Preferred Coding Language</span>
                        <span class="ai-row-desc">Default language for coding questions when not specified</span>
                    </div>
                    <select
                        class="control"
                        .value=${this._preferredLanguage}
                        @change=${e => this._updatePref('preferredLanguage', '_preferredLanguage', e.target.value)}
                    >
                        ${languages.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                    </select>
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
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Subject / Course</span>
                        <span class="ai-row-desc">Anchors terminology and formulas to your subject</span>
                    </div>
                    <input
                        class="control"
                        type="text"
                        placeholder="e.g. Data Structures, DBMS, Operating Systems"
                        .value=${this._examSubject}
                        @input=${e => this._updatePref('examSubject', '_examSubject', e.target.value)}
                    />
                </div>
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Exam Answer Format</span>
                        <span class="ai-row-desc">Force strict MCQ output, step-by-step math, or theory answers</span>
                    </div>
                    <select
                        class="control"
                        .value=${this._examFormat}
                        @change=${e => this._updatePref('examFormat', '_examFormat', e.target.value)}
                    >
                        ${examFormats.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                    </select>
                </div>
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Preferred Coding Language</span>
                        <span class="ai-row-desc">Default language for coding questions when not specified</span>
                    </div>
                    <select
                        class="control"
                        .value=${this._preferredLanguage}
                        @change=${e => this._updatePref('preferredLanguage', '_preferredLanguage', e.target.value)}
                    >
                        ${languages.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                    </select>
                </div>
            `;
        }

        if (profile === 'sales') {
            return html`
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Product / Offer</span>
                        <span class="ai-row-desc">What you are pitching and your core value proposition</span>
                    </div>
                    <input
                        class="control"
                        type="text"
                        placeholder="e.g. B2B observability platform for Kubernetes"
                        .value=${this._salesProduct}
                        @input=${e => this._updatePref('salesProduct', '_salesProduct', e.target.value)}
                    />
                </div>
                <div class="ai-row">
                    <div class="ai-row-info">
                        <span class="ai-row-label">Target Buyer / ICP</span>
                        <span class="ai-row-desc">Persona, company size, and priorities of the prospect</span>
                    </div>
                    <input
                        class="control"
                        type="text"
                        placeholder="e.g. VP Engineering, 50-500 engineers"
                        .value=${this._salesAudience}
                        @input=${e => this._updatePref('salesAudience', '_salesAudience', e.target.value)}
                    />
                </div>
            `;
        }

        return html`
            <div class="ai-row">
                <div class="ai-row-info">
                    <span class="ai-row-label">Topic &amp; Goal</span>
                    <span class="ai-row-desc">What you want to achieve in this meeting, talk, or negotiation</span>
                </div>
                <input
                    class="control"
                    type="text"
                    placeholder="e.g. Q3 architecture review / salary negotiation"
                    .value=${this._meetingGoal}
                    @input=${e => this._updatePref('meetingGoal', '_meetingGoal', e.target.value)}
                />
            </div>
            <div class="ai-row">
                <div class="ai-row-info">
                    <span class="ai-row-label">Audience / Counterparty</span>
                    <span class="ai-row-desc">Who you are speaking with so tone and framing match</span>
                </div>
                <input
                    class="control"
                    type="text"
                    placeholder="e.g. Engineering leadership / Hiring manager"
                    .value=${this._meetingAudience}
                    @input=${e => this._updatePref('meetingAudience', '_meetingAudience', e.target.value)}
                />
            </div>
        `;
    }

    _renderProfileDocCard(profile) {
        if (profile === 'interview' || profile === 'coding') {
            return this._renderLocalDocCard({
                title: 'My Resume / Background (Local Only)',
                desc: 'AI refers directly to your real projects, skills, and metrics during interviews',
                prefKey: 'userResume',
                stateProp: '_resume',
                value: this._resume,
                includePrefKey: 'includeResumeInAi',
                includeStateProp: '_includeResume',
                includeValue: this._includeResume,
                placeholder: 'Paste your resume, key projects, impact metrics, tech stack, and experience here...',
            });
        }
        if (profile === 'exam' || profile === 'versatile_exam') {
            return this._renderLocalDocCard({
                title: 'Study Notes / Formula Sheet / Syllabus (Local Only)',
                desc: 'AI checks your local notes and formulas when solving exam or assessment questions',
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
                title: 'Sales Playbook & Objection Handling (Local Only)',
                desc: 'AI uses your pricing, differentiators, and objection responses on live calls',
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
            title: 'Key Talking Points / Brief (Local Only)',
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

        const tones = [
            { value: 'natural', label: 'Natural Spoken' },
            { value: 'star', label: 'STAR Method (Behavioral)' },
            { value: 'concise', label: 'Ultra-Concise' },
            { value: 'technical', label: 'Deep Technical' },
        ];

        const lengths = [
            { value: 'short', label: 'Short (2-4 lines)' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'detailed', label: 'Detailed' },
        ];

        const languages = [
            { value: '', label: 'Auto-detect from screen' },
            { value: 'Python', label: 'Python' },
            { value: 'JavaScript / TypeScript', label: 'JavaScript / TypeScript' },
            { value: 'C++', label: 'C++' },
            { value: 'Java', label: 'Java' },
            { value: 'Go', label: 'Go' },
            { value: 'Rust', label: 'Rust' },
        ];

        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    <div class="page-header">
                        <div class="page-title">AI Customization</div>
                        <div class="page-subtitle">Options adapt to your selected profile — stored 100% locally on your device.</div>
                    </div>

                    <input
                        id="localDocInput"
                        type="file"
                        accept=".txt,.md,.markdown,.csv,.json"
                        style="display: none;"
                        @change=${e => this._handleFileSelected(e)}
                    />

                    <div class="privacy-banner">
                        <div class="privacy-banner-text">
                            <span class="privacy-title">100% Local &amp; Private (0o600)</span>
                            <span class="privacy-desc">
                                ${this._importStatus || 'Saved only in your local config folder. Never uploaded to HONEST servers; wiped instantly on Emergency Erase.'}
                            </span>
                        </div>
                        <button class="mini-btn danger" @click=${() => this._clearAllLocalContext()}>Clear All</button>
                    </div>

                    <section class="surface">
                        <div class="ai-row">
                            <div class="ai-row-info">
                                <span class="ai-row-label">Active Profile</span>
                                <span class="ai-row-desc">Switching profile adapts the customization options below</span>
                            </div>
                            <select class="control" .value=${this.selectedProfile} @change=${this._handleProfileChange}>
                                ${profiles.map(profile => html`<option value=${profile.value}>${profile.label}</option>`)}
                            </select>
                        </div>

                        ${this._renderProfileFields(this.selectedProfile, languages)}

                        <div class="ai-row">
                            <div class="ai-row-info">
                                <span class="ai-row-label">Answer Style / Tone</span>
                                <span class="ai-row-desc">Choose spoken clarity, STAR behavioral format, concise, or deep technical</span>
                            </div>
                            <select
                                class="control"
                                .value=${this._responseTone}
                                @change=${e => this._updatePref('responseTone', '_responseTone', e.target.value)}
                            >
                                ${tones.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                            </select>
                        </div>

                        <div class="ai-row">
                            <div class="ai-row-info">
                                <span class="ai-row-label">Response Length</span>
                                <span class="ai-row-desc">Controls how detailed or concise answers should be</span>
                            </div>
                            <select
                                class="control"
                                .value=${this._responseLength}
                                @change=${e => this._updatePref('responseLength', '_responseLength', e.target.value)}
                            >
                                ${lengths.map(opt => html`<option value=${opt.value}>${opt.label}</option>`)}
                            </select>
                        </div>
                    </section>

                    ${this._renderProfileDocCard(this.selectedProfile)}

                    <section class="surface">
                        <div class="ai-editor-wrap">
                            <div class="ai-editor-top">
                                <div class="ai-row-info">
                                    <span class="ai-row-label">Custom Instructions</span>
                                    <span class="ai-row-desc">Optional extra rules, job description notes, or formatting constraints</span>
                                </div>
                                <span class="char-pill">${(this._context || '').length} chars</span>
                            </div>
                            <textarea
                                class="control"
                                placeholder="Add any extra instructions, constraints, or formatting preferences..."
                                .value=${this._context}
                                @input=${e => this._updatePref('customPrompt', '_context', e.target.value)}
                            ></textarea>
                        </div>
                    </section>
                </div>
            </div>
        `;
    }
}

customElements.define('ai-customize-view', AICustomizeView);
