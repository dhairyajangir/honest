import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class HelpView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .shortcut-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
            }

            .shortcut-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 10px 14px;
                border: 1px solid rgba(255, 255, 255, 0.07);
                border-radius: 9px;
                background: var(--bg-elevated);
            }

            .shortcut-label {
                color: var(--text-primary);
                font-size: 12.5px;
                font-weight: 500;
            }

            .shortcut-keys {
                display: inline-flex;
                gap: 4px;
                flex-wrap: wrap;
                justify-content: flex-end;
            }

            .key {
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 6px;
                padding: 2px 7px;
                font-size: 11px;
                font-weight: 500;
                color: var(--text-primary);
                background: var(--bg-surface);
                font-family: var(--font-mono);
            }

            .list {
                display: grid;
                gap: var(--space-sm);
            }

            .list-item {
                padding: var(--space-sm);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                color: var(--text-secondary);
                font-size: var(--font-size-sm);
                line-height: 1.45;
                background: var(--bg-elevated);
            }

            .link-row {
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
            }

            .link-button {
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 8px;
                padding: 8px 14px;
                background: var(--bg-elevated);
                color: var(--text-primary);
                font-size: 12.5px;
                font-weight: 500;
                cursor: pointer;
                transition:
                    border-color 160ms ease,
                    background 160ms ease,
                    transform 120ms ease;
            }

            .link-button:hover {
                border-color: rgba(255, 255, 255, 0.18);
                background: rgba(255, 255, 255, 0.06);
            }

            .link-button:active {
                transform: scale(0.98);
            }

            .quit-button {
                border: 1px solid #dc2626;
                border-radius: 8px;
                padding: 8px 14px;
                background: #ef4444;
                color: #ffffff;
                font-size: 12.5px;
                font-weight: 600;
                cursor: pointer;
                transition:
                    background 160ms ease,
                    border-color 160ms ease,
                    transform 120ms ease;
            }

            .quit-button:hover {
                background: #dc2626;
                border-color: #b91c1c;
            }

            .quit-button:active {
                transform: scale(0.98);
            }

            @media (max-width: 820px) {
                .shortcut-grid {
                    grid-template-columns: 1fr;
                }
            }
        `,
    ];

    static properties = {
        onExternalLinkClick: { type: Function },
        keybinds: { type: Object },
        _updateStatus: { state: true },
        _isUpdating: { state: true },
    };

    constructor() {
        super();
        this.onExternalLinkClick = () => {};
        this.keybinds = this.getDefaultKeybinds();
        this._updateStatus = '';
        this._isUpdating = false;
        this._reportStatus = '';
        this._isReporting = false;
        this._unsubUpdater = null;
        this._loadKeybinds();
    }

    connectedCallback() {
        super.connectedCallback();
        this._loadKeybinds();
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

    async _handleCheckAndInstallUpdate() {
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

    async _loadKeybinds() {
        try {
            const keybinds = await honest.storage.getKeybinds();
            if (keybinds) {
                this.keybinds = { ...this.getDefaultKeybinds(), ...keybinds };
                this.requestUpdate();
            }
        } catch (error) {
            console.error('Error loading keybinds:', error);
        }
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
            autoWrite: isMac ? 'Cmd+Alt+W' : 'Ctrl+Alt+W',
            autoWriteCancel: isMac ? 'Cmd+Alt+D' : 'Alt+D',
            increaseOpacity: isMac ? 'Cmd+Shift+=' : 'Ctrl+Shift+=',
            decreaseOpacity: isMac ? 'Cmd+Shift+-' : 'Ctrl+Shift+-',
        };
    }

    _formatKeybind(keybind) {
        if (!keybind || typeof keybind !== 'string') return '';
        return keybind.split('+').map(key => html`<span class="key">${key}</span>`);
    }

    async _handleSendErrorReport() {
        if (this._isReporting) return;
        this._isReporting = true;
        this._reportStatus = 'Sending redacted error logs...';
        this.requestUpdate();
        try {
            const res = await honest.submitErrorReport?.({
                source: 'user:help-view',
                message: 'Manual user error & log submission from HelpView',
            });
            if (res && res.success) {
                this._reportStatus = 'Error report & redacted logs sent. Thank you!';
            } else {
                this._reportStatus = `Could not send report (${res?.error || 'network error'}). You can email hello@beinghonest.here instead.`;
            }
        } catch (err) {
            this._reportStatus = `Could not send report: ${err.message}`;
        } finally {
            this._isReporting = false;
            this.requestUpdate();
        }
    }

    _open(url) {
        this.onExternalLinkClick(url);
    }

    async _quitApp() {
        const ipcRenderer = window.electronAPI?.ipcRenderer || window.require?.('electron')?.ipcRenderer;
        await ipcRenderer?.invoke('quit-application');
    }

    render() {
        const shortcutRows = [
            ['Move Window Up', this.keybinds.moveUp],
            ['Move Window Down', this.keybinds.moveDown],
            ['Move Window Left', this.keybinds.moveLeft],
            ['Move Window Right', this.keybinds.moveRight],
            ['Toggle Visibility', this.keybinds.toggleVisibility],
            ['Toggle Click-through', this.keybinds.toggleClickThrough],
            ['Queue Screenshot (No Answer)', this.keybinds.multiScreenshot || (honest.isMacOS ? 'Cmd+Shift+Enter' : 'Ctrl+Shift+Enter')],
            ['Solve Question / Solve All Queued', this.keybinds.nextStep],
            ['Auto-Write Answer (Pause/Resume)', this.keybinds.autoWrite || (honest.isMacOS ? 'Cmd+Alt+W' : 'Ctrl+Alt+W')],
            ['Cancel Auto-Write', this.keybinds.autoWriteCancel || (honest.isMacOS ? 'Cmd+Alt+D' : 'Alt+D')],
            ['Toggle Teleprompter', this.keybinds.toggleTeleprompter || (honest.isMacOS ? 'Cmd+Shift+T' : 'Ctrl+Shift+T')],
            ['Increase Opacity (+10%)', this.keybinds.increaseOpacity || (honest.isMacOS ? 'Cmd+Shift+=' : 'Ctrl+Shift+=')],
            ['Decrease Opacity (-10%)', this.keybinds.decreaseOpacity || (honest.isMacOS ? 'Cmd+Shift+-' : 'Ctrl+Shift+-')],
            ['Pulse Caps Lock LED (MCQ)', this.keybinds.pulseCapsLed || (honest.isMacOS ? 'Cmd+Shift+L' : 'Ctrl+Shift+L')],
            ['Previous Response', this.keybinds.previousResponse],
            ['Next Response', this.keybinds.nextResponse],
            ['Scroll Response Up', this.keybinds.scrollUp],
            ['Scroll Response Down', this.keybinds.scrollDown],
            ['Emergency Erase (Wipe All)', this.keybinds.emergencyErase || (honest.isMacOS ? 'Cmd+Shift+E' : 'Ctrl+Shift+E')],
        ];

        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    <div class="page-header">
                        <div class="page-title">Help</div>
                        <div class="page-subtitle">Active global keyboard shortcuts and key combinations.</div>
                    </div>

                    <section class="surface">
                        <div class="surface-title">App Updates</div>
                        <div class="shortcut-row" style="margin-bottom: 12px;">
                            <span class="shortcut-label">${this._updateStatus || 'Check and install the latest version directly inside HONEST.'}</span>
                        </div>
                        <div class="action-row" style="display: flex; flex-wrap: wrap; gap: 10px;">
                            <button class="link-button" ?disabled=${this._isUpdating} @click=${() => this._handleCheckAndInstallUpdate()}>
                                ${this._isUpdating ? 'Updating…' : 'Download Update'}
                            </button>
                        </div>
                    </section>

                    <section class="surface">
                        <div class="surface-title">Support &amp; Error Reporting</div>
                        <div class="shortcut-row" style="margin-bottom: 12px;">
                            <span class="shortcut-label">${this._reportStatus || 'Need help or hit an unexpected bug? Send redacted error logs directly to the developer (all API keys are stripped) or reach hello@beinghonest.here.'}</span>
                        </div>
                        <div class="action-row" style="display: flex; flex-wrap: wrap; gap: 10px;">
                            <button class="link-button" ?disabled=${this._isReporting} @click=${() => this._handleSendErrorReport()}>
                                ${this._isReporting ? 'Sending…' : 'Report Error & Logs'}
                            </button>
                            <button class="link-button" @click=${() => this._open("mailto:hello@beinghonest.here?subject=HONEST%20Support&body=Hi%20HONEST%20team%2C%0A%0AI'm%20facing%20the%20following%20issue%3A%0A")}>Get Support</button>
                        </div>
                    </section>

                    <section class="surface">
                        <div class="surface-title">Keyboard Shortcuts</div>
                        <div class="shortcut-grid">
                            ${shortcutRows.map(
                                ([label, keys]) => html`
                                    <div class="shortcut-row">
                                        <span class="shortcut-label">${label}</span>
                                        <span class="shortcut-keys">${this._formatKeybind(keys)}</span>
                                    </div>
                                `
                            )}
                        </div>
                    </section>
                </div>
            </div>
        `;
    }
}

customElements.define('help-view', HelpView);
