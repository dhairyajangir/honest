import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class HistoryView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .unified-page {
                overflow-y: hidden;
            }

            .unified-wrap {
                height: 100%;
            }

            .search-wrap {
                position: relative;
                max-width: 280px;
            }

            .search-icon {
                position: absolute;
                left: 10px;
                top: 50%;
                transform: translateY(-50%);
                width: 14px;
                height: 14px;
                color: var(--text-muted);
                pointer-events: none;
            }

            .search-wrap .control {
                padding-left: 30px;
            }

            .list-shell {
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                background: var(--bg-surface);
                overflow: hidden;
                flex: 1;
                display: flex;
                flex-direction: column;
                min-height: 0;
            }

            .sessions-list {
                overflow-y: auto;
                flex: 1;
            }

            .session-card {
                width: 100%;
                border: none;
                border-bottom: 1px solid rgba(255, 255, 255, 0.07);
                background: transparent;
                text-align: left;
                padding: 14px 18px;
                cursor: pointer;
                transition: background 160ms ease;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
            }

            .session-card:last-child {
                border-bottom: none;
            }

            .session-card:hover {
                background: rgba(255, 255, 255, 0.035);
            }

            .session-left {
                display: flex;
                flex-direction: column;
                gap: 3px;
            }

            .session-profile {
                color: var(--text-primary);
                font-size: 13.5px;
                font-weight: 500;
                letter-spacing: -0.01em;
            }

            .session-date {
                color: var(--text-muted);
                font-size: 12px;
            }

            .session-badge {
                color: var(--text-primary);
                font-family: var(--font-mono);
                font-variant-numeric: tabular-nums;
                font-size: 11.5px;
                font-weight: 500;
                background: var(--bg-elevated);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 9999px;
                padding: 3px 10px;
                white-space: nowrap;
            }

            .detail-top {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
            }

            .back-btn {
                border: none;
                background: none;
                color: var(--text-muted);
                padding: 0;
                font-size: var(--font-size-sm);
                cursor: pointer;
                display: flex;
                align-items: center;
            }

            .back-btn svg {
                cursor: pointer;
            }

            .back-btn:hover {
                color: var(--text-primary);
            }

            .detail-info {
                color: var(--text-secondary);
                font-size: var(--font-size-sm);
            }

            .tab-row {
                display: flex;
                gap: 6px;
            }

            .tab-btn {
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                background: transparent;
                color: var(--text-muted);
                padding: 6px 10px;
                cursor: pointer;
                font-size: var(--font-size-xs);
            }

            .tab-btn:hover {
                color: var(--text-secondary);
            }

            .tab-btn.active {
                color: var(--text-primary);
                border-color: var(--text-secondary);
            }

            .details-scroll {
                overflow-y: auto;
                flex: 1;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: var(--space-sm);
                padding: var(--space-sm) 0;
            }

            .message-row {
                display: flex;
            }

            .message-row.user {
                justify-content: flex-end;
            }

            .message-row.ai,
            .message-row.screen {
                justify-content: flex-start;
            }

            .message {
                max-width: 75%;
                border-radius: 16px;
                padding: 8px 12px;
                word-break: break-word;
                user-select: text;
                cursor: text;
                font-size: var(--font-size-sm);
                line-height: 1.45;
            }

            .message-body {
                white-space: pre-wrap;
            }

            .message-meta {
                font-size: 10px;
                margin-top: 4px;
                opacity: 0.5;
            }

            .message-row.user .message {
                background: var(--accent);
                color: var(--bg-app);
                border-bottom-right-radius: 4px;
            }

            .message-row.user .message-meta {
                text-align: right;
            }

            .message-row.ai .message {
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-bottom-left-radius: 4px;
            }

            .message-row.screen .message {
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-bottom-left-radius: 4px;
            }

            .context-row {
                display: flex;
                align-items: flex-start;
                gap: var(--space-sm);
                padding: var(--space-sm);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                background: var(--bg-elevated);
            }

            .context-key {
                width: 84px;
                color: var(--text-muted);
                font-size: var(--font-size-xs);
                text-transform: uppercase;
                letter-spacing: 0.4px;
                flex-shrink: 0;
            }

            .context-value {
                color: var(--text-primary);
                font-size: var(--font-size-sm);
                line-height: 1.45;
                white-space: pre-wrap;
                word-break: break-word;
                user-select: text;
                cursor: text;
            }

            .empty {
                color: var(--text-muted);
                font-size: var(--font-size-sm);
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 120px;
                border: 1px dashed var(--border);
                border-radius: var(--radius-sm);
            }

            .session-badges {
                display: flex;
                align-items: center;
                gap: 6px;
            }

            .notes-pill {
                color: var(--accent);
                font-size: 11px;
                font-weight: 500;
                background: rgba(255, 255, 255, 0.06);
                border: 1px solid rgba(255, 255, 255, 0.12);
                border-radius: 999px;
                padding: 2px 8px;
            }

            .notes-panel {
                display: flex;
                flex-direction: column;
                gap: var(--space-sm);
                height: 100%;
                min-height: 240px;
            }

            .notes-toolbar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
            }

            .notes-actions {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
            }

            .notes-btn {
                border: 1px solid var(--border);
                background: var(--bg-elevated);
                color: var(--text-primary);
                border-radius: 8px;
                padding: 6px 11px;
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition: background 150ms ease, border-color 150ms ease;
            }

            .notes-btn:hover:not(:disabled) {
                background: rgba(255, 255, 255, 0.08);
            }

            .notes-btn.primary {
                background: var(--accent);
                color: var(--bg-app);
                border-color: var(--accent);
            }

            .notes-btn.primary:hover:not(:disabled) {
                opacity: 0.92;
            }

            .notes-btn:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }

            .notes-status {
                font-size: 11.5px;
                color: var(--text-muted);
            }

            .notes-textarea {
                flex: 1;
                min-height: 200px;
                width: 100%;
                box-sizing: border-box;
                resize: vertical;
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                padding: 12px;
                font-family: var(--font-mono);
                font-size: 12.5px;
                line-height: 1.55;
                outline: none;
                user-select: text;
            }

            .notes-textarea:focus {
                border-color: rgba(255, 255, 255, 0.28);
            }
        `,
    ];

    static properties = {
        sessions: { type: Array },
        selectedSession: { type: Object },
        selectedSessionId: { type: String },
        loading: { type: Boolean },
        activeTab: { type: String },
        searchQuery: { type: String },
        notesDraft: { type: String },
        notesSaving: { type: Boolean },
        notesSummarizing: { type: Boolean },
        notesStatus: { type: String },
    };

    constructor() {
        super();
        this.sessions = [];
        this.selectedSession = null;
        this.selectedSessionId = null;
        this.loading = true;
        this.activeTab = 'conversation';
        this.searchQuery = '';
        this.notesDraft = '';
        this.notesSaving = false;
        this.notesSummarizing = false;
        this.notesStatus = '';
        this.loadSessions();
    }

    async loadSessions() {
        try {
            this.loading = true;
            this.sessions = await honest.storage.getAllSessions();
        } catch (error) {
            console.error('Error loading sessions:', error);
            this.sessions = [];
        } finally {
            this.loading = false;
            this.requestUpdate();
        }
    }

    async openSession(sessionId) {
        try {
            const session = await honest.storage.getSession(sessionId);
            if (session) {
                this.selectedSession = session;
                this.selectedSessionId = sessionId;
                this.activeTab = 'conversation';
                this.notesDraft = session.notes?.content || '';
                this.notesStatus = '';
                this.requestUpdate();
            }
        } catch (error) {
            console.error('Error loading session:', error);
        }
    }

    closeSession() {
        this.selectedSession = null;
        this.selectedSessionId = null;
        this.activeTab = 'conversation';
        this.notesDraft = '';
        this.notesStatus = '';
    }

    handleNotesInput(e) {
        this.notesDraft = e.target.value;
    }

    async saveNotes() {
        if (!this.selectedSessionId || this.notesSaving) return;
        this.notesSaving = true;
        this.notesStatus = 'Saving...';
        try {
            const saved = await honest.storage.saveSessionNotes(this.selectedSessionId, {
                content: this.notesDraft,
                updatedAt: Date.now(),
                generatedBy: 'manual',
            });
            if (saved) {
                this.selectedSession = { ...this.selectedSession, notes: saved };
                this.sessions = this.sessions.map(s =>
                    s.sessionId === this.selectedSessionId ? { ...s, hasNotes: Boolean(saved.content?.trim()) } : s
                );
                this.notesStatus = 'Saved locally';
            } else {
                this.notesStatus = 'Could not save notes';
            }
        } catch (err) {
            this.notesStatus = err.message || 'Save failed';
        } finally {
            this.notesSaving = false;
        }
    }

    async summarizeNotes() {
        if (!this.selectedSessionId || this.notesSummarizing) return;
        this.notesSummarizing = true;
        this.notesStatus = 'Summarizing session...';
        try {
            const res = await honest.storage.summarizeSessionNotes(this.selectedSessionId);
            if (res?.success && res.notes) {
                this.notesDraft = res.notes.content || '';
                this.selectedSession = { ...this.selectedSession, notes: res.notes };
                this.sessions = this.sessions.map(s =>
                    s.sessionId === this.selectedSessionId ? { ...s, hasNotes: Boolean(res.notes.content?.trim()) } : s
                );
                this.notesStatus = res.notes.generatedBy === 'ai' ? 'Summarized with AI' : 'Generated local summary';
            } else {
                this.notesStatus = res?.error || 'Could not summarize session';
            }
        } catch (err) {
            this.notesStatus = err.message || 'Summarization failed';
        } finally {
            this.notesSummarizing = false;
        }
    }

    async copyNotes() {
        if (!this.notesDraft.trim()) return;
        try {
            await navigator.clipboard.writeText(this.notesDraft);
            this.notesStatus = 'Copied to clipboard';
        } catch (_) {
            this.notesStatus = 'Clipboard copy failed';
        }
    }

    exportNotesMarkdown() {
        if (!this.notesDraft.trim()) return;
        const blob = new Blob([this.notesDraft], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateTag = new Date(this.selectedSession?.createdAt || Date.now()).toISOString().slice(0, 10);
        a.href = url;
        a.download = `honest-meeting-notes-${dateTag}.md`;
        a.click();
        URL.revokeObjectURL(url);
        this.notesStatus = 'Exported .md';
    }

    handleSearchInput(e) {
        this.searchQuery = e.target.value;
    }

    formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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

    _getProfileLabel(session) {
        if (!session) return 'Session';
        if (session.profile) {
            const names = this.getProfileNames();
            return names[session.profile] || session.profile;
        }
        return 'Session';
    }

    getSessionPreview(session) {
        const parts = [];
        if (session.messageCount > 0) parts.push(`${session.messageCount} messages`);
        if (session.screenAnalysisCount > 0) parts.push(`${session.screenAnalysisCount} screen`);
        if (session.profile) {
            const profileNames = this.getProfileNames();
            parts.push(profileNames[session.profile] || session.profile);
        }
        return parts.length > 0 ? parts.join(' · ') : 'Empty session';
    }

    getFilteredSessions() {
        if (!this.searchQuery.trim()) return this.sessions;
        const q = this.searchQuery.toLowerCase();
        return this.sessions.filter(session => {
            const preview = this.getSessionPreview(session).toLowerCase();
            const date = this.formatDate(session.createdAt).toLowerCase();
            return preview.includes(q) || date.includes(q);
        });
    }

    collectConversation(session) {
        const messages = [];
        const history = session.conversationHistory || [];
        history.forEach(turn => {
            if (turn.transcription) messages.push({ type: 'user', content: turn.transcription, timestamp: turn.timestamp });
            if (turn.ai_response) messages.push({ type: 'ai', content: turn.ai_response, timestamp: turn.timestamp });
        });
        return messages;
    }

    renderTabContent() {
        if (!this.selectedSession) return html`<div class="empty">Select a session.</div>`;

        if (this.activeTab === 'conversation') {
            const messages = this.collectConversation(this.selectedSession);
            if (!messages.length) return html`<div class="empty">No conversation data.</div>`;
            return messages.map(
                msg => html`
                    <div class="message-row ${msg.type}">
                        <div class="message">
                            <div class="message-body">${msg.content}</div>
                            <div class="message-meta">${this.formatTime(msg.timestamp)}</div>
                        </div>
                    </div>
                `
            );
        }

        if (this.activeTab === 'screen') {
            const screen = this.selectedSession.screenAnalysisHistory || [];
            if (!screen.length) return html`<div class="empty">No screen analysis data.</div>`;
            return screen.map(
                entry => html`
                    <div class="message-row screen">
                        <div class="message">
                            <div class="message-body">${entry.response || ''}</div>
                            <div class="message-meta">${this.formatTime(entry.timestamp)}</div>
                        </div>
                    </div>
                `
            );
        }

        if (this.activeTab === 'notes') {
            return html`
                <div class="notes-panel">
                    <div class="notes-toolbar">
                        <div class="notes-actions">
                            <button class="notes-btn primary" ?disabled=${this.notesSummarizing} @click=${this.summarizeNotes}>
                                ${this.notesSummarizing ? 'Summarizing...' : 'Summarize Session'}
                            </button>
                            <button class="notes-btn" ?disabled=${this.notesSaving} @click=${this.saveNotes}>
                                ${this.notesSaving ? 'Saving...' : 'Save'}
                            </button>
                            <button class="notes-btn" ?disabled=${!this.notesDraft.trim()} @click=${this.copyNotes}>Copy</button>
                            <button class="notes-btn" ?disabled=${!this.notesDraft.trim()} @click=${this.exportNotesMarkdown}>Export .md</button>
                        </div>
                        ${this.notesStatus ? html`<span class="notes-status">${this.notesStatus}</span>` : ''}
                    </div>
                    <textarea
                        class="notes-textarea"
                        placeholder="Write meeting notes or click 'Summarize Session' to generate a structured summary, key takeaways, and action items..."
                        .value=${this.notesDraft}
                        @input=${this.handleNotesInput}
                        @blur=${this.saveNotes}
                    ></textarea>
                </div>
            `;
        }

        const profile = this.selectedSession.profile;
        const prompt = this.selectedSession.customPrompt;
        if (!profile && !prompt) return html`<div class="empty">No context saved for this session.</div>`;

        return html`
            ${
                profile
                    ? html`
                          <div class="context-row">
                              <span class="context-key">Profile</span>
                              <span class="context-value">${this.getProfileNames()[profile] || profile}</span>
                          </div>
                      `
                    : ''
            }
            ${
                prompt
                    ? html`
                          <div class="context-row">
                              <span class="context-key">Prompt</span>
                              <span class="context-value">${prompt}</span>
                          </div>
                      `
                    : ''
            }
        `;
    }

    renderListView() {
        const filteredSessions = this.getFilteredSessions();
        return html`
            <div class="page-header">
                <div class="page-title">History</div>
                <div class="page-subtitle">Review past sessions, meeting notes, transcripts, and screen analyses.</div>
            </div>

            <div class="search-wrap">
                <svg
                    class="search-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input class="control" type="text" placeholder="Search sessions..." .value=${this.searchQuery} @input=${this.handleSearchInput} />
            </div>

            <section class="list-shell">
                <div class="sessions-list">
                    ${this.loading ? html`<div class="empty" style="margin:var(--space-md);">Loading sessions...</div>` : ''}
                    ${!this.loading && filteredSessions.length === 0 ? html`<div class="empty" style="margin:var(--space-md);">No matching sessions.</div>` : ''}
                    ${
                        !this.loading
                            ? filteredSessions.map(
                                  session => html`
                                      <button class="session-card" @click=${() => this.openSession(session.sessionId)}>
                                          <div class="session-left">
                                              <span class="session-profile">${this._getProfileLabel(session)}</span>
                                              <span class="session-date"
                                                  >${this.formatDate(session.createdAt)} · ${this.formatTime(session.createdAt)}</span
                                              >
                                          </div>
                                          <div class="session-badges">
                                              ${session.hasNotes ? html`<span class="notes-pill">Notes</span>` : ''}
                                              ${session.messageCount > 0 ? html`<span class="session-badge">${session.messageCount}</span>` : ''}
                                          </div>
                                      </button>
                                  `
                              )
                            : ''
                    }
                </div>
            </section>
        `;
    }

    renderDetailView() {
        const conversationCount = this.collectConversation(this.selectedSession).length;
        const screenCount = this.selectedSession?.screenAnalysisHistory?.length || 0;

        return html`
            <div class="page-title">Session Detail</div>
            <div class="detail-top">
                <button class="back-btn" @click=${this.closeSession}>
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <polyline points="15 18 9 12 15 6" />
                    </svg>
                </button>
                <span class="detail-info"
                    >${this._getProfileLabel(this.selectedSession)} · ${this.formatDate(this.selectedSession?.createdAt)} ·
                    ${this.formatTime(this.selectedSession?.createdAt)}</span
                >
            </div>
            <div class="tab-row">
                <button
                    class="tab-btn ${this.activeTab === 'conversation' ? 'active' : ''}"
                    @click=${() => {
                        this.activeTab = 'conversation';
                    }}
                >
                    Conversation (${conversationCount})
                </button>
                <button
                    class="tab-btn ${this.activeTab === 'screen' ? 'active' : ''}"
                    @click=${() => {
                        this.activeTab = 'screen';
                    }}
                >
                    Screen (${screenCount})
                </button>
                <button
                    class="tab-btn ${this.activeTab === 'notes' ? 'active' : ''}"
                    @click=${() => {
                        this.activeTab = 'notes';
                    }}
                >
                    Notes${this.selectedSession?.notes?.content?.trim() ? ' •' : ''}
                </button>
                <button
                    class="tab-btn ${this.activeTab === 'context' ? 'active' : ''}"
                    @click=${() => {
                        this.activeTab = 'context';
                    }}
                >
                    Context
                </button>
            </div>
            <section class="details-scroll">${this.renderTabContent()}</section>
        `;
    }

    render() {
        return html`
            <div class="unified-page">
                <div class="unified-wrap">${this.selectedSession ? this.renderDetailView() : this.renderListView()}</div>
            </div>
        `;
    }
}

customElements.define('history-view', HistoryView);
