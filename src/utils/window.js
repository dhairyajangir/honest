const { BrowserWindow, globalShortcut, ipcMain, screen } = require('electron');
const path = require('node:path');
const storage = require('../storage');

let mouseEventsIgnored = false;
let _lastEraseKeyAt = 0;

const DEFAULT_MAIN_WINDOW_SIZE = { width: 1100, height: 800 };
const MIN_WINDOW_SIZE = { width: 700, height: 320 };

function autoSizeWindow(mainWindow) {
    if (!mainWindow || mainWindow.isDestroyed()) return;

    const display = screen.getDisplayMatching(mainWindow.getBounds()) || screen.getPrimaryDisplay();
    const { x, y, width, height } = display.workArea;
    const windowWidth = Math.min(DEFAULT_MAIN_WINDOW_SIZE.width, width);
    const windowHeight = Math.min(DEFAULT_MAIN_WINDOW_SIZE.height, height);
    const windowX = x + Math.round((width - windowWidth) / 2);
    const windowY = y + Math.round((height - windowHeight) / 2);

    if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
    }
    mainWindow.setBounds({
        x: windowX,
        y: windowY,
        width: windowWidth,
        height: windowHeight,
    });
}

function applyOverlayWindowProperties(win) {
    if (!win || win.isDestroyed()) return;
    try {
        win.setContentProtection(true);
        win.setSkipTaskbar(true);
        win.setAlwaysOnTop(true, 'screen-saver', 1);
        win.setVisibleOnAllWorkspaces(true, {
            visibleOnFullScreen: true,
            skipTransformProcessType: true,
        });
        if (process.platform === 'darwin') {
            win.setHiddenInMissionControl(true);
        }
    } catch (e) {
        console.warn('Could not set overlay window properties:', e.message);
    }
}

function createWindow(sendToRenderer, geminiSessionRef) {
    // Restore the last window size/position so a restart lands where the user left it.
    const savedBounds = storage.getConfig().windowBounds;
    const bounds =
        savedBounds && Number.isFinite(savedBounds.width) && Number.isFinite(savedBounds.height) ? savedBounds : { ...DEFAULT_MAIN_WINDOW_SIZE };

    const mainWindow = new BrowserWindow({
        width: bounds.width,
        height: bounds.height,
        x: Number.isFinite(bounds.x) ? bounds.x : undefined,
        y: Number.isFinite(bounds.y) ? bounds.y : undefined,
        minWidth: MIN_WINDOW_SIZE.width,
        minHeight: MIN_WINDOW_SIZE.height,
        icon: path.join(__dirname, '../assets/logo.png'),
        ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
        skipTaskbar: true,
        resizable: true,
        frame: false,
        transparent: true,
        hasShadow: false,
        alwaysOnTop: true,
        // Start hidden and reveal on 'ready-to-show' so the first thing the user sees is
        // the painted UI, not a transparent flash of an empty frame.
        show: false,
        paintWhenInitiallyHidden: true,
        webPreferences: {
            preload: path.join(__dirname, '../preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            backgroundThrottling: false,
            enableBlinkFeatures: 'GetDisplayMedia',
            webSecurity: true,
            allowRunningInsecureContent: false,
            // Nothing here uses <webview>, and leaving it on costs an extra process.
            webviewTag: false,
            spellcheck: false,
            v8CacheOptions: 'code',
        },
        backgroundColor: '#00000000',
    });

    // Block unexpected navigations and popups so remote content can never inherit the preload bridge
    mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
        try {
            const parsed = new URL(targetUrl);
            if (parsed.protocol !== 'file:') {
                event.preventDefault();
            }
        } catch (_) {
            event.preventDefault();
        }
    });

    let shown = false;
    const revealWindow = () => {
        if (shown || mainWindow.isDestroyed()) return;
        shown = true;
        mainWindow.showInactive();
        applyOverlayWindowProperties(mainWindow);
    };
    mainWindow.once('ready-to-show', revealWindow);
    // Safety net: transparent windows occasionally never fire 'ready-to-show'.
    setTimeout(revealWindow, 3000).unref?.();

    // Screen sharing / display-media picker is disabled on macOS (one-shot screenshots only)
    if (process.platform !== 'darwin') {
        const { session, desktopCapturer } = require('electron');
        session.defaultSession.setDisplayMediaRequestHandler(
            (request, callback) => {
                desktopCapturer
                    .getSources({ types: ['screen'] })
                    .then(sources => {
                        callback({ video: sources[0], audio: 'loopback' });
                    })
                    .catch(error => {
                        console.error('Failed to enumerate screen sources:', error);
                        callback({});
                    });
            },
            { useSystemPicker: true }
        );
    }

    mainWindow.setContentProtection(true);
    applyOverlayWindowProperties(mainWindow);
    mainWindow.on('show', () => applyOverlayWindowProperties(mainWindow));
    mainWindow.on('restore', () => applyOverlayWindowProperties(mainWindow));

    // Hide from Windows taskbar
    if (process.platform === 'win32') {
        try {
            mainWindow.setSkipTaskbar(true);
        } catch (error) {
            console.warn('Could not hide from taskbar:', error.message);
        }
    }

    // Hide from Mission Control on macOS
    if (process.platform === 'darwin') {
        try {
            mainWindow.setHiddenInMissionControl(true);
        } catch (error) {
            console.warn('Could not hide from Mission Control:', error.message);
        }
    }

    // Persist size/position on drag-end and resize-end (these events don't fire per-pixel).
    const persistBounds = () => {
        if (mainWindow.isDestroyed()) return;
        storage.updateConfig('windowBounds', mainWindow.getBounds());
    };
    mainWindow.on('moved', persistBounds);
    mainWindow.on('resized', persistBounds);

    mainWindow.loadFile(path.join(__dirname, '../index.html'));

    // After window is created, initialize keybinds
    mainWindow.webContents.once('dom-ready', () => {
        const defaultKeybinds = getDefaultKeybinds();
        const savedKeybinds = storage.getKeybinds();
        const keybinds = savedKeybinds ? { ...defaultKeybinds, ...savedKeybinds } : defaultKeybinds;
        updateGlobalShortcuts(keybinds, mainWindow, sendToRenderer, geminiSessionRef);
    });

    setupWindowIpcHandlers(mainWindow, sendToRenderer, geminiSessionRef);

    return mainWindow;
}

function getDefaultKeybinds() {
    const isMac = process.platform === 'darwin';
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
        pulseCapsLed: isMac ? 'Cmd+Shift+L' : 'Ctrl+Shift+L',
        toggleTeleprompter: isMac ? 'Cmd+Shift+T' : 'Ctrl+Shift+T',
        increaseOpacity: isMac ? 'Cmd+Shift+=' : 'Ctrl+Shift+=',
        decreaseOpacity: isMac ? 'Cmd+Shift+-' : 'Ctrl+Shift+-',
        emergencyErase: isMac ? 'Cmd+Shift+E' : 'Ctrl+Shift+E',
        switchKey: isMac ? 'Cmd+Shift+K' : 'Ctrl+Shift+K',
        autoWrite: isMac ? 'Cmd+Alt+W' : 'Ctrl+Alt+W',
        autoWriteCancel: isMac ? 'Cmd+Alt+D' : 'Alt+D',
    };
}

function updateGlobalShortcuts(keybinds, mainWindow, sendToRenderer, geminiSessionRef) {
    // Unregister all existing shortcuts
    if (globalShortcut && typeof globalShortcut.unregisterAll === 'function') {
        globalShortcut.unregisterAll();
    }

    const isMac = process.platform === 'darwin';
    const effectiveKeybinds = keybinds ? { ...getDefaultKeybinds(), ...keybinds } : getDefaultKeybinds();

    if (!screen || typeof screen.getPrimaryDisplay !== 'function') {
        return;
    }

    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const moveIncrement = Math.floor(Math.min(width, height) * 0.1);

    const movementActions = {
        moveUp: () => {
            if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX, currentY - moveIncrement);
        },
        moveDown: () => {
            if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX, currentY + moveIncrement);
        },
        moveLeft: () => {
            if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX - moveIncrement, currentY);
        },
        moveRight: () => {
            if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
            const [currentX, currentY] = mainWindow.getPosition();
            mainWindow.setPosition(currentX + moveIncrement, currentY);
        },
    };

    Object.keys(movementActions).forEach(action => {
        const keybind = effectiveKeybinds[action];
        if (keybind) {
            try {
                globalShortcut.register(keybind, movementActions[action]);
            } catch (error) {
                console.error(`Failed to register ${action} (${keybind}):`, error);
            }
        }
    });

    // Register toggle visibility shortcut
    const handleToggleVisibility = () => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (mainWindow.isVisible()) {
            mainWindow.hide();
        } else {
            mainWindow.showInactive();
            applyOverlayWindowProperties(mainWindow);
        }
    };

    if (effectiveKeybinds.toggleVisibility) {
        try {
            globalShortcut.register(effectiveKeybinds.toggleVisibility, handleToggleVisibility);
        } catch (error) {
            console.error(`Failed to register toggleVisibility (${effectiveKeybinds.toggleVisibility}):`, error);
        }
    }

    // On macOS, also register convenient aliases so user can always hide/show effortlessly
    if (isMac) {
        const aliases = ['Alt+\\', 'Ctrl+\\', 'Cmd+Shift+\\'];
        for (const alias of aliases) {
            if (alias !== effectiveKeybinds.toggleVisibility) {
                try {
                    globalShortcut.register(alias, handleToggleVisibility);
                } catch (_) {}
            }
        }
    }

    // Register toggle click-through shortcut
    if (effectiveKeybinds.toggleClickThrough) {
        try {
            globalShortcut.register(effectiveKeybinds.toggleClickThrough, () => {
                if (!mainWindow || mainWindow.isDestroyed()) return;
                mouseEventsIgnored = !mouseEventsIgnored;
                if (mouseEventsIgnored) {
                    mainWindow.setIgnoreMouseEvents(true, { forward: true });
                    console.log('Mouse events ignored');
                } else {
                    mainWindow.setIgnoreMouseEvents(false);
                    console.log('Mouse events enabled');
                }
                mainWindow.webContents.send('click-through-toggled', mouseEventsIgnored);
            });
        } catch (error) {
            console.error(`Failed to register toggleClickThrough (${effectiveKeybinds.toggleClickThrough}):`, error);
        }
    }

    // Register next step shortcut (either starts session or takes screenshot based on view)
    if (effectiveKeybinds.nextStep) {
        try {
            let _lastNextStepTime = 0;
            globalShortcut.register(effectiveKeybinds.nextStep, async () => {
                const now = Date.now();
                if (now - _lastNextStepTime < 350) return;
                _lastNextStepTime = now;

                console.log('Next step shortcut triggered');
                if (!mainWindow || mainWindow.isDestroyed()) return;
                try {
                    // Determine the shortcut key format
                    const shortcutKey = isMac ? 'cmd+enter' : 'ctrl+enter';

                    // Use the new handleShortcut function
                    mainWindow.webContents
                        .executeJavaScript(
                            `
                            if (typeof honest !== 'undefined' && honest && typeof honest.handleShortcut === 'function') {
                                honest.handleShortcut('${shortcutKey}');
                            }
                        `
                        )
                        .catch(err => console.warn('executeJavaScript (nextStep) error:', err.message));
                } catch (error) {
                    console.error('Error handling next step shortcut:', error);
                }
            });
        } catch (error) {
            console.error(`Failed to register nextStep (${effectiveKeybinds.nextStep}):`, error);
        }
    }

    // Register multi-screenshot shortcut (captures multiple screens in composite analysis)
    if (effectiveKeybinds.multiScreenshot) {
        try {
            let _lastMultiScreenshotTime = 0;
            globalShortcut.register(effectiveKeybinds.multiScreenshot, async () => {
                const now = Date.now();
                if (now - _lastMultiScreenshotTime < 350) return;
                _lastMultiScreenshotTime = now;

                console.log('Multi-screenshot shortcut triggered');
                if (!mainWindow || mainWindow.isDestroyed()) return;
                try {
                    const shortcutKey = isMac ? 'cmd+shift+enter' : 'ctrl+shift+enter';
                    mainWindow.webContents
                        .executeJavaScript(
                            `
                            if (typeof honest !== 'undefined' && honest && typeof honest.handleShortcut === 'function') {
                                honest.handleShortcut('${shortcutKey}');
                            }
                        `
                        )
                        .catch(err => console.warn('executeJavaScript (multiScreenshot) error:', err.message));
                } catch (error) {
                    console.error('Error handling multi-screenshot shortcut:', error);
                }
            });
        } catch (error) {
            console.error(`Failed to register multiScreenshot (${effectiveKeybinds.multiScreenshot}):`, error);
        }
    }

    // Register previous response shortcut
    if (effectiveKeybinds.previousResponse) {
        try {
            globalShortcut.register(effectiveKeybinds.previousResponse, () => {
                console.log('Previous response shortcut triggered');
                sendToRenderer('navigate-previous-response');
            });
        } catch (error) {
            console.error(`Failed to register previousResponse (${effectiveKeybinds.previousResponse}):`, error);
        }
    }

    // Register next response shortcut
    if (effectiveKeybinds.nextResponse) {
        try {
            globalShortcut.register(effectiveKeybinds.nextResponse, () => {
                console.log('Next response shortcut triggered');
                sendToRenderer('navigate-next-response');
            });
        } catch (error) {
            console.error(`Failed to register nextResponse (${effectiveKeybinds.nextResponse}):`, error);
        }
    }

    // Register scroll up shortcut
    if (effectiveKeybinds.scrollUp) {
        try {
            globalShortcut.register(effectiveKeybinds.scrollUp, () => {
                console.log('Scroll up shortcut triggered');
                sendToRenderer('scroll-response-up');
            });
        } catch (error) {
            console.error(`Failed to register scrollUp (${effectiveKeybinds.scrollUp}):`, error);
        }
    }

    // Register scroll down shortcut
    if (effectiveKeybinds.scrollDown) {
        try {
            globalShortcut.register(effectiveKeybinds.scrollDown, () => {
                console.log('Scroll down shortcut triggered');
                sendToRenderer('scroll-response-down');
            });
        } catch (error) {
            console.error(`Failed to register scrollDown (${effectiveKeybinds.scrollDown}):`, error);
        }
    }

    // Register Caps Lock LED pulse shortcut (macOS MCQ capture + LED signaling)
    if (effectiveKeybinds.pulseCapsLed) {
        try {
            let _lastLedTime = 0;
            globalShortcut.register(effectiveKeybinds.pulseCapsLed, () => {
                const now = Date.now();
                if (now - _lastLedTime < 350) return;
                _lastLedTime = now;

                if (!mainWindow || mainWindow.isDestroyed()) return;
                const shortcutKey = isMac ? 'cmd+shift+l' : 'ctrl+shift+l';
                mainWindow.webContents
                    .executeJavaScript(
                        `
                        if (typeof honest !== 'undefined' && honest && typeof honest.handleShortcut === 'function') {
                            honest.handleShortcut('${shortcutKey}');
                        }
                    `
                    )
                    .catch(err => console.warn('executeJavaScript (pulseCapsLed) error:', err.message));
            });
        } catch (error) {
            console.error(`Failed to register pulseCapsLed (${effectiveKeybinds.pulseCapsLed}):`, error);
        }
    }

    // Register emergency erase shortcut
    if (effectiveKeybinds.emergencyErase) {
        try {
            globalShortcut.register(effectiveKeybinds.emergencyErase, () => {
                // This wipes ALL data (keys, history, settings) and quits. It's a global
                // shortcut, so a single accidental press was silently nuking everything.
                // Require a confirming second press within 2s.
                const now = Date.now();
                if (now - _lastEraseKeyAt > 2000) {
                    _lastEraseKeyAt = now;
                    sendToRenderer('update-status', 'Press erase again within 2s to wipe ALL data');
                    return;
                }
                _lastEraseKeyAt = 0;
                console.log('Emergency Erase triggered!');
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.hide();

                    if (geminiSessionRef.current) {
                        geminiSessionRef.current.close();
                        geminiSessionRef.current = null;
                    }

                    sendToRenderer('clear-sensitive-data');
                    // Wipe directly in the main process too - the renderer round-trip
                    // above could be cut off by the quit below and leave data behind.
                    try {
                        storage.clearAllData();
                    } catch (e) {
                        console.error('Emergency erase failed:', e.message);
                    }

                    setTimeout(() => {
                        const { app } = require('electron');
                        app.quit();
                    }, 300);
                }
            });
        } catch (error) {
            console.error(`Failed to register emergencyErase (${effectiveKeybinds.emergencyErase}):`, error);
        }
    }

    // Register Teleprompter toggle shortcut
    if (effectiveKeybinds.toggleTeleprompter) {
        try {
            globalShortcut.register(effectiveKeybinds.toggleTeleprompter, () => {
                console.log('Toggle Teleprompter shortcut triggered!');
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents
                        .executeJavaScript("window.honest?.handleShortcut?.('toggle_teleprompter')")
                        .catch(err => console.warn('executeJavaScript (toggleTeleprompter) error:', err.message));
                }
            });
        } catch (error) {
            console.error(`Failed to register toggleTeleprompter (${effectiveKeybinds.toggleTeleprompter}):`, error);
        }
    }

    // Register Increase / Decrease Opacity shortcuts
    const adjustOpacity = delta => {
        try {
            const prefs = storage.getPreferences();
            const current = typeof prefs.backgroundTransparency === 'number' ? prefs.backgroundTransparency : 0.8;
            const next = Math.round(Math.max(0, Math.min(1, current + delta)) * 100) / 100;
            storage.updatePreference('backgroundTransparency', next);
            if (typeof sendToRenderer === 'function') {
                sendToRenderer('opacity-changed', next);
            }
        } catch (err) {
            console.warn('adjustOpacity error:', err.message);
        }
    };

    if (effectiveKeybinds.increaseOpacity) {
        try {
            globalShortcut.register(effectiveKeybinds.increaseOpacity, () => adjustOpacity(0.1));
        } catch (error) {
            console.error(`Failed to register increaseOpacity (${effectiveKeybinds.increaseOpacity}):`, error);
        }
    }

    if (effectiveKeybinds.decreaseOpacity) {
        try {
            globalShortcut.register(effectiveKeybinds.decreaseOpacity, () => adjustOpacity(-0.1));
        } catch (error) {
            console.error(`Failed to register decreaseOpacity (${effectiveKeybinds.decreaseOpacity}):`, error);
        }
    }

    // Register switch API key shortcut
    if (effectiveKeybinds.switchKey) {
        try {
            globalShortcut.register(effectiveKeybinds.switchKey, () => {
                console.log('Switch API Key shortcut triggered!');
                const nextKey = storage.rotateGeminiApiKey();
                const creds = storage.getCredentials();
                const keys = storage.getGeminiApiKeys();
                let statusMsg = 'No keys configured';
                if (keys && keys.length > 0) {
                    const activeKey = nextKey || keys[creds.geminiKeyIndex % keys.length] || '';
                    statusMsg = `Key #${(creds.geminiKeyIndex || 0) + 1}/${keys.length} (...${activeKey.slice(-4)})`;
                }
                sendToRenderer('update-status', `Switched API key: ${statusMsg}`);
                // Reconnect the live session on the new key too - the IPC path does this,
                // so the hotkey must as well or a running session keeps the old key.
                if (nextKey) {
                    require('./gemini')
                        .switchActiveSessionKey(nextKey)
                        .catch(err => console.error('switchKey: live reconnect failed:', err.message));
                }
            });
        } catch (error) {
            console.error(`Failed to register switchKey (${effectiveKeybinds.switchKey}):`, error);
        }
    }

    // Register auto-write shortcut
    const handleAutoWrite = async () => {
        console.log('Auto-write shortcut triggered');
        if (!mainWindow || mainWindow.isDestroyed()) return;
        const autoWriter = require('./autoWriter');
        const cancelKey = effectiveKeybinds.autoWriteCancel || (isMac ? 'Cmd+Alt+D' : 'Alt+D');
        if (autoWriter.isAutoWriting()) {
            if (!autoWriter.isAutoWritePaused()) {
                autoWriter.pauseAutoWrite();
                console.log('[AutoWrite] Paused by user shortcut');
                sendToRenderer('update-status', `Auto-write PAUSED (Press ${effectiveKeybinds.autoWrite} to resume, ${cancelKey} to cancel)`);
                sendToRenderer('autowrite-progress', { status: 'Paused' });
                return;
            } else {
                autoWriter.resumeAutoWrite();
                console.log('[AutoWrite] Resumed by user shortcut');
                sendToRenderer('update-status', 'Auto-write resumed...');
                sendToRenderer('autowrite-progress', { status: 'Typing...' });
                return;
            }
        }

        // Retrieve latest answer directly from main process session
        const storage = require('../storage');
        const { requireVerifiedPlan, isProPlan } = require('./license');
        const activeKey = (storage.getCredentials().licenseKey || '').trim();
        const planCheck = await requireVerifiedPlan(activeKey).catch(() => ({ valid: false, error: 'Could not verify license' }));
        if (!planCheck || !planCheck.valid) {
            sendToRenderer('update-status', planCheck?.error || 'Active HONEST license required (beinghonest.here/#pricing)');
            return;
        }
        if (!isProPlan(planCheck.plan)) {
            sendToRenderer('update-status', 'Auto-Write requires HONEST Pro (beinghonest.here/#pricing)');
            return;
        }

        const gemini = require('./gemini');
        const latestText = gemini.getLatestResponse();

        if (latestText && latestText.trim()) {
            const prefs = storage.getPreferences() || {};
            const targetType = prefs.autoWriteTarget || 'auto';
            const targetMode = 'type';
            const targetSpeed = prefs.autoWriteSpeed || '150wpm';
            const startDelayMs = prefs.autoWriteDelay !== undefined ? Number(prefs.autoWriteDelay) : 500;

            const extracted = autoWriter.extractWritableContent(latestText, { contentType: targetType });
            const textToWrite = extracted.text || latestText;

            console.log(
                `[AutoWrite] Direct start: ${textToWrite.length} chars (type=${extracted.type}, mode=${targetMode}, speed=${targetSpeed}, delay=${startDelayMs}ms)`
            );

            sendToRenderer(
                'update-status',
                `Auto-writing ${extracted.type}... (Press ${effectiveKeybinds.autoWrite} to pause, ${cancelKey} to cancel)`
            );
            sendToRenderer('autowrite-progress', { percent: 0, status: 'Starting...' });

            // Also signal renderer to update UI if assistant view is active
            sendToRenderer('trigger-autowrite', { text: textToWrite, type: extracted.type, handledByMain: true });

            try {
                const result = await autoWriter.startAutoWrite(
                    textToWrite,
                    {
                        mode: targetMode,
                        speed: targetSpeed,
                        startDelayMs,
                        contentType: extracted.type,
                        language: extracted.language,
                    },
                    progress => {
                        if (progress && progress.reason === 'focus-changed') {
                            sendToRenderer(
                                'update-status',
                                `Auto-write PAUSED (field/focus changed — press ${effectiveKeybinds.autoWrite} to resume, ${cancelKey} to cancel)`
                            );
                        }
                        sendToRenderer('autowrite-progress', progress);
                    }
                );

                if (result && result.success) {
                    console.log('[AutoWrite] Completed successfully');
                    sendToRenderer('update-status', 'Auto-write complete!');
                } else if (result && result.cancelled) {
                    console.log('[AutoWrite] Cancelled');
                    sendToRenderer('update-status', 'Auto-write stopped');
                } else {
                    console.error('[AutoWrite] Failed:', result?.error);
                    sendToRenderer('update-status', `Auto-write error: ${result?.error || 'failed'}`);
                }
            } catch (err) {
                console.error('[AutoWrite] Execution error:', err);
                sendToRenderer('update-status', `Auto-write error: ${err.message}`);
            } finally {
                sendToRenderer('autowrite-stopped', { stopped: true });
            }
        } else {
            console.log('[AutoWrite] No cached response in main process; signaling renderer');
            sendToRenderer('trigger-autowrite', {});
            sendToRenderer('update-status', 'No answer available to auto-write');
        }
    };

    if (effectiveKeybinds.autoWrite) {
        try {
            globalShortcut.register(effectiveKeybinds.autoWrite, handleAutoWrite);
        } catch (error) {
            console.error(`Failed to register autoWrite (${effectiveKeybinds.autoWrite}):`, error);
        }
    }

    // Register auto-write cancel shortcut (Alt+D)
    const cancelShortcut = effectiveKeybinds.autoWriteCancel || (isMac ? 'Cmd+Alt+D' : 'Alt+D');
    const handleAutoWriteCancel = () => {
        console.log(`Auto-write cancel shortcut triggered (${cancelShortcut})`);
        if (!mainWindow || mainWindow.isDestroyed()) return;
        const autoWriter = require('./autoWriter');
        if (autoWriter.isAutoWriting()) {
            autoWriter.stopAutoWrite();
            console.log('[AutoWrite] Cancelled by user shortcut');
            sendToRenderer('update-status', `Auto-write cancelled (${cancelShortcut})`);
            sendToRenderer('autowrite-stopped', { stopped: true });
        }
    };

    try {
        globalShortcut.register(cancelShortcut, handleAutoWriteCancel);
    } catch (error) {
        console.error(`Failed to register autoWriteCancel (${cancelShortcut}):`, error);
    }

    // Register convenient aliases on macOS
    if (isMac) {
        const autoWriteAliases = ['Cmd+Shift+W', 'Cmd+Alt+W'];
        for (const alias of autoWriteAliases) {
            if (alias !== effectiveKeybinds.autoWrite) {
                try {
                    globalShortcut.register(alias, handleAutoWrite);
                } catch (_) {}
            }
        }
        const cancelAliases = ['Cmd+Shift+X', 'Cmd+Alt+D'];
        for (const alias of cancelAliases) {
            if (alias !== cancelShortcut) {
                try {
                    globalShortcut.register(alias, handleAutoWriteCancel);
                } catch (_) {}
            }
        }
    }
}

function setupWindowIpcHandlers(mainWindow, sendToRenderer, geminiSessionRef) {
    try {
        ipcMain.removeHandler('window-minimize');
        ipcMain.removeHandler('window-maximize');
        ipcMain.removeHandler('window-autosize');
        ipcMain.removeHandler('toggle-window-visibility');
        ipcMain.removeAllListeners('view-changed');
    } catch {}

    ipcMain.on('view-changed', (event, view) => {
        if (!mainWindow.isDestroyed()) {
            const isLiveMode = view === 'assistant';

            // Always keep the overlay on top across all views
            applyOverlayWindowProperties(mainWindow);

            if (!isLiveMode) {
                mainWindow.setIgnoreMouseEvents(false);
            }
        }
    });

    ipcMain.handle('window-minimize', () => {
        if (!mainWindow.isDestroyed()) {
            mainWindow.hide();
        }
    });

    ipcMain.handle('window-maximize', () => {
        if (!mainWindow.isDestroyed()) {
            if (mainWindow.isMaximized()) {
                mainWindow.unmaximize();
            } else {
                mainWindow.maximize();
            }
        }
    });

    ipcMain.handle('window-autosize', () => {
        autoSizeWindow(mainWindow);
    });

    ipcMain.handle('toggle-window-visibility', async event => {
        try {
            if (mainWindow.isDestroyed()) {
                return { success: false, error: 'Window has been destroyed' };
            }

            if (mainWindow.isVisible()) {
                mainWindow.hide();
                return { success: true, visible: false };
            } else {
                mainWindow.showInactive();
                applyOverlayWindowProperties(mainWindow);
                return { success: true, visible: true };
            }
        } catch (error) {
            console.error('Error toggling window visibility:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = {
    createWindow,
    autoSizeWindow,
    getDefaultKeybinds,
    updateGlobalShortcuts,
    setupWindowIpcHandlers,
};
