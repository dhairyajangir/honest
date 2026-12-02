import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class HelpView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .shortcut-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: var(--space-sm);
            }

            .shortcut-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
                padding: var(--space-sm);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                background: var(--bg-elevated);
            }

            .shortcut-label {
                color: var(--text-secondary);
                font-size: var(--font-size-xs);
            }

            .shortcut-keys {
                display: inline-flex;
                gap: 4px;
                flex-wrap: wrap;
                justify-content: flex-end;
            }

            .key {
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                padding: 2px 6px;
                font-size: var(--font-size-xs);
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
                gap: var(--space-sm);
            }

            .link-button {
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                padding: 8px 10px;
                background: var(--bg-elevated);
                color: var(--text-primary);
                font-size: var(--font-size-sm);
                cursor: pointer;
                transition:
                    border-color var(--transition),
                    color var(--transition),
                    background var(--transition);
            }

            .link-button:hover {
                color: var(--text-primary);
                border-color: var(--accent);
                background: rgba(63, 125, 229, 0.14);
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
        this._unsubUpdater = null;
        this._loadKeybinds();
    }

    connectedCallback() {
        super.connectedCallback();
        this._loadKeybinds();
        if (cheatingDaddy.onUpdateStatus) {
            this._unsubUpdater = cheatingDaddy.onUpdateStatus(status => {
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
            const res = await cheatingDaddy.installUpdate();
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
            const keybinds = await cheatingDaddy.storage.getKeybinds();
            if (keybinds) {
                this.keybinds = { ...this.getDefaultKeybinds(), ...keybinds };
                this.requestUpdate();
            }
        } catch (error) {
            console.error('Error loading keybinds:', error);
        }
    }

    getDefaultKeybinds() {
        const isMac = cheatingDaddy.isMacOS || navigator.platform.includes('Mac');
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
        };
    }

    _formatKeybind(keybind) {
        if (!keybind || typeof keybind !== 'string') return '';
        return keybind.split('+').map(key => html`<span class="key">${key}</span>`);
    }

    _open(url) {
        this.onExternalLinkClick(url);
    }

    async _quitApp() {
        if (window.require) {
            const { ipcRenderer } = window.require('electron');
            await ipcRenderer.invoke('quit-application');
        }
    }

    render() {
        const shortcutRows = [
            ['Move Window Up', this.keybinds.moveUp],
            ['Move Window Down', this.keybinds.moveDown],
            ['Move Window Left', this.keybinds.moveLeft],
            ['Move Window Right', this.keybinds.moveRight],
            ['Toggle Visibility', this.keybinds.toggleVisibility],
            ['Toggle Click-through', this.keybinds.toggleClickThrough],
            ['Switch API Key', this.keybinds.switchKey || (cheatingDaddy.isMacOS ? 'Cmd+Shift+K' : 'Ctrl+Shift+K')],
            ['Queue Screenshot (No Answer)', this.keybinds.multiScreenshot || (cheatingDaddy.isMacOS ? 'Cmd+Shift+Enter' : 'Ctrl+Shift+Enter')],
            ['Solve Question / Solve All Queued', this.keybinds.nextStep],
            ['Auto-Write Answer (Pause/Resume)', this.keybinds.autoWrite || (cheatingDaddy.isMacOS ? 'Cmd+Alt+W' : 'Ctrl+Alt+W')],
            ['Cancel Auto-Write', this.keybinds.autoWriteCancel || (cheatingDaddy.isMacOS ? 'Cmd+Alt+D' : 'Alt+D')],
            ['Toggle Teleprompter', this.keybinds.toggleTeleprompter || (cheatingDaddy.isMacOS ? 'Cmd+Shift+T' : 'Ctrl+Shift+T')],
            ['Pulse Caps Lock LED (MCQ)', this.keybinds.pulseCapsLed || (cheatingDaddy.isMacOS ? 'Cmd+Shift+L' : 'Ctrl+Shift+L')],
            ['Previous Response', this.keybinds.previousResponse],
            ['Next Response', this.keybinds.nextResponse],
            ['Scroll Response Up', this.keybinds.scrollUp],
            ['Scroll Response Down', this.keybinds.scrollDown],
            ['Emergency Erase (Wipe All)', this.keybinds.emergencyErase || (cheatingDaddy.isMacOS ? 'Cmd+Shift+E' : 'Ctrl+Shift+E')],
        ];

        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    <div class="page-title">Help</div>

                    <section class="surface">
                        <div class="surface-title">Support</div>
                        <div class="link-row">
                            <button class="link-button" @click=${() => this._open('https://github.com/dhairyajangir/honest')}>GitHub</button>
                            <button class="link-button" ?disabled=${this._isUpdating} @click=${this._handleCheckAndInstallUpdate}>
                                ${this._updateStatus || 'Check & Install Update'}
                            </button>
                            <button class="link-button" style="color: #f14c4c; border-color: rgba(241, 76, 76, 0.4);" @click=${this._quitApp}>
                                Quit App
                            </button>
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
