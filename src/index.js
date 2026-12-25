if (require('electron-squirrel-startup')) {
    process.exit(0);
}

const { app, BrowserWindow, shell, ipcMain, desktopCapturer, screen, systemPreferences, nativeImage, session } = require('electron');

// ---- Startup / runtime switches (must be set before app is ready) ----
// This is a transparent always-on-top overlay. Windows' native occlusion detection
// will happily decide the window is hidden and stop painting it; renderer and timer
// backgrounding do the same thing when the app is not focused - which, for an overlay
// you deliberately never focus, is all the time.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,WebRtcAllowWgcScreenCapturer,WebRtcAllowWgcWindowCapturer');
app.commandLine.appendSwitch('enable-features', 'WebRtcAllowDXGIScreenCapturer');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
if (process.platform === 'linux') {
    app.commandLine.appendSwitch('enable-transparent-visuals');
}
// Only one instance should own the global shortcuts and the audio device.
if (!app.requestSingleInstanceLock()) {
    app.quit();
    process.exit(0);
}

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { createWindow, autoSizeWindow, updateGlobalShortcuts } = require('./utils/window');
const { setupGeminiIpcHandlers, stopMacOSAudioCapture, sendToRenderer, getLatestResponse } = require('./utils/gemini');
const autoWriter = require('./utils/autoWriter');
const capsLed = require('./utils/capsLed');
const updater = require('./utils/updater');
const { isAllowedExternalUrl } = require('./utils/externalUrl');
const storage = require('./storage');
const { reportError, submitUserApprovedErrorReport, installGlobalErrorHandlers } = require('./utils/errorReporter');
const { summarizeSessionNotes } = require('./utils/meetingNotes');

installGlobalErrorHandlers({ app });

const geminiSessionRef = { current: null };
let mainWindow = null;

function createMainWindow() {
    mainWindow = createWindow(sendToRenderer, geminiSessionRef);
    if (process.env.BSDK_AUTOSIZE === '1') {
        mainWindow.once('ready-to-show', () => {
            autoSizeWindow(mainWindow);
        });
    }
    return mainWindow;
}

app.whenReady().then(async () => {
    // Deny all unsolicited web permission prompts at the Chromium session layer
    try {
        session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
        session.defaultSession.setPermissionCheckHandler(() => false);
    } catch (_) {}

    // Initialize storage (checks version, resets if needed)
    storage.initializeStorage();

    // Run as stealth background overlay on macOS (no eager screen capture on launch)
    if (process.platform === 'darwin') {
        if (app.dock) {
            try {
                app.dock.hide();
            } catch (_) {}
        }
    }

    createMainWindow();
    setupGeminiIpcHandlers(geminiSessionRef);
    setupStorageIpcHandlers();
    setupGeneralIpcHandlers();

    // Clean up any legacy auto-launch artifacts on Windows
    if (process.platform === 'win32') {
        try {
            const fs = require('node:fs');
            const path = require('node:path');
            const startupShortcut = path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'BSDK AI.lnk');
            if (fs.existsSync(startupShortcut)) {
                fs.unlinkSync(startupShortcut);
            }
        } catch (_) {}
    }

    if (process.env.BSDK_SMOKE_TEST === '1' || process.argv.includes('--smoke-test')) {
        mainWindow.webContents.once('did-finish-load', () => {
            console.log('[SMOKE_TEST] App window loaded successfully, shutting down cleanly.');
            setTimeout(() => {
                app.quit();
                process.exit(0);
            }, 500);
        });
    }
});

app.on('window-all-closed', () => {
    stopMacOSAudioCapture();
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    stopMacOSAudioCapture();
    autoWriter.stopAutoWrite();
    capsLed.stopPulse();
    storage.flushPendingWrites();
    // localai pulls in the native runtime, so only load it if a local session was used.
    if (require.cache[require.resolve('./utils/localai')]) {
        require('./utils/localai').closeLocalSession();
    }
});

app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
        if (!mainWindow.isVisible()) {
            mainWindow.showInactive();
        }
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
    }
});

function setupStorageIpcHandlers() {
    // Every one of these used to be a hand-written 8-line try/catch wrapper around a
    // single storage call. Same behaviour, one implementation.
    const handlers = {
        // Config
        'storage:get-config': () => storage.getConfig(),
        'storage:set-config': (e, config) => storage.setConfig(config),
        'storage:update-config': (e, key, value) => storage.updateConfig(key, value),

        // Credentials
        'storage:get-credentials': () => storage.getCredentials(),
        'storage:set-credentials': (e, credentials) => storage.setCredentials(credentials),
        'storage:get-api-key': () => storage.getApiKey(),
        'storage:set-api-key': (e, apiKey) => storage.setApiKey(apiKey),
        'storage:get-gemini-api-keys': () => storage.getGeminiApiKeys(),
        'storage:set-gemini-api-keys': (e, keys) => storage.setGeminiApiKeys(keys),
        'storage:rotate-gemini-api-key': async () => {
            const nextKey = storage.rotateGeminiApiKey();
            const activeIndex = storage.getCredentials().geminiKeyIndex || 0;
            const { switchActiveSessionKey } = require('./utils/gemini');
            const sessionRes = await switchActiveSessionKey(nextKey);
            return {
                nextKey,
                activeIndex,
                totalKeys: storage.getGeminiApiKeys().length,
                reconnected: sessionRes?.reconnected || false,
            };
        },
        'storage:get-groq-api-key': () => storage.getGroqApiKey(),
        'storage:set-groq-api-key': (e, key) => storage.setGroqApiKey(key),
        'storage:get-openrouter-api-key': () => storage.getOpenRouterApiKey(),
        'storage:set-openrouter-api-key': (e, key) => storage.setOpenRouterApiKey(key),

        // Preferences
        'storage:get-preferences': () => storage.getPreferences(),
        'storage:set-preferences': (e, preferences) => storage.setPreferences(preferences),
        'storage:update-preference': (e, key, value) => storage.updatePreference(key, value),

        // Keybinds
        'storage:get-keybinds': () => storage.getKeybinds(),
        'storage:set-keybinds': (e, keybinds) => {
            const result = storage.setKeybinds(keybinds);
            if (mainWindow) {
                updateGlobalShortcuts(keybinds, mainWindow, sendToRenderer, geminiSessionRef);
            }
            return result;
        },

        // History
        'storage:get-all-sessions': () => storage.getAllSessions(),
        'storage:get-session': (e, sessionId) => storage.getSession(sessionId),
        'storage:save-session': (e, sessionId, data) => storage.saveSession(sessionId, data),
        'storage:save-session-notes': (e, sessionId, notes) => storage.saveSessionNotes(sessionId, notes),
        'storage:delete-session': (e, sessionId) => storage.deleteSession(sessionId),
        'storage:delete-all-sessions': () => storage.deleteAllSessions(),
        'session:summarize-notes': (e, sessionId) => summarizeSessionNotes(sessionId),

        // Limits
        'storage:get-today-limits': () => storage.getTodayLimits(),

        // Clear all
        'storage:clear-all': () => storage.clearAllData(),
    };

    for (const [channel, fn] of Object.entries(handlers)) {
        ipcMain.handle(channel, async (event, ...args) => {
            try {
                return { success: true, data: await fn(event, ...args) };
            } catch (error) {
                console.error(`Error in ${channel}:`, error);
                return { success: false, error: error.message };
            }
        });
    }
}

function setupGeneralIpcHandlers() {
    ipcMain.handle('get-app-version', async () => {
        return app.getVersion();
    });

    ipcMain.handle('capture-native-screen', async (event, quality = 'medium') => {
        try {
            const cursorPoint = screen.getCursorScreenPoint();
            const activeDisplay = screen.getDisplayNearestPoint(cursorPoint) || screen.getPrimaryDisplay();
            const { width, height } = activeDisplay.size;

            let maxWidth = 1280;
            if (quality === 'high') maxWidth = 1600;
            if (quality === 'low') maxWidth = 960;

            let destWidth = width;
            let destHeight = height;
            if (width > maxWidth) {
                destWidth = maxWidth;
                destHeight = Math.round(height * (maxWidth / width));
            }

            let qualityScale = 60;
            if (quality === 'high') qualityScale = 80;
            if (quality === 'low') qualityScale = 45;

            const isDarwin = process.platform === 'darwin';

            // On macOS, capture the entire active display via native one-shot screencapture (-x, no cursor selection)
            if (isDarwin) {
                const screenAccess = systemPreferences.getMediaAccessStatus?.('screen') || 'unknown';
                const allDisplays = screen.getAllDisplays();
                const displayIndex = Math.max(
                    1,
                    allDisplays.findIndex(d => d.id === activeDisplay.id) + 1
                );

                const runNativeScreencapture = args =>
                    new Promise((resolve, reject) => {
                        execFile('/usr/sbin/screencapture', args, { timeout: 8000 }, (err, _stdout, stderr) => {
                            if (err) {
                                err.stderrText = (stderr || '').trim();
                                reject(err);
                            } else {
                                resolve();
                            }
                        });
                    });

                const readCapturedShot = shotPath => {
                    if (!fs.existsSync(shotPath)) return null;
                    let img = nativeImage.createFromPath(shotPath);
                    if (img.isEmpty()) return null;
                    const sz = img.getSize();
                    if (sz.width > destWidth) {
                        img = img.resize({ width: destWidth });
                    }
                    const base64Image = img.toJPEG(qualityScale).toString('base64');
                    return base64Image ? { success: true, base64Data: base64Image, width: destWidth, height: destHeight } : null;
                };

                const tmpShot = path.join(os.tmpdir(), `honest-shot-${Date.now()}.jpg`);
                let captureErr = null;
                try {
                    const args = allDisplays.length > 1 ? ['-x', '-D', String(displayIndex), '-t', 'jpg', tmpShot] : ['-x', '-t', 'jpg', tmpShot];
                    try {
                        await runNativeScreencapture(args);
                        const encoded = readCapturedShot(tmpShot);
                        if (encoded) return encoded;
                    } catch (silentErr) {
                        captureErr = silentErr;
                    }
                } finally {
                    try {
                        if (fs.existsSync(tmpShot)) fs.unlinkSync(tmpShot);
                    } catch (_) {}
                }

                const stderrDetail = captureErr?.stderrText || captureErr?.message || '';
                const needsPermission = screenAccess !== 'granted' || /TCC|declined|display capture|not permitted/i.test(stderrDetail);
                reportError({
                    source: 'capture:macos-screencapture',
                    message: `macOS whole-screen capture failed (screenAccess=${screenAccess}): ${stderrDetail || 'no image produced'}`,
                });
                return {
                    success: false,
                    needsScreenPermission: needsPermission,
                    error: needsPermission
                        ? 'Screen Recording permission is required for HONEST. Click "Open Screen Recording Settings", toggle honest ON (or remove with "-" and re-add if already ON), Quit & Reopen HONEST, then press Cmd+Enter.'
                        : 'Could not capture full screen. Please try again.',
                };
            }

            try {
                const sources = await desktopCapturer.getSources({
                    types: ['screen'],
                    thumbnailSize: { width: destWidth, height: destHeight },
                    fetchWindowIcons: false,
                });

                if (sources && sources.length > 0) {
                    const targetDisplayId = String(activeDisplay.id);
                    const source = sources.find(s => String(s.display_id) === targetDisplayId) || sources[0];
                    if (source && source.thumbnail && !source.thumbnail.isEmpty()) {
                        const base64Image = source.thumbnail.toJPEG(qualityScale).toString('base64');
                        if (base64Image) {
                            return { success: true, base64Data: base64Image, width: destWidth, height: destHeight };
                        }
                    }
                }
            } catch (capErr) {
                console.warn('desktopCapturer failed:', capErr.message);
                reportError({ source: 'capture:desktopCapturer', error: capErr });
            }

            // On Linux (Wayland/X11), fall back to native screenshot utilities if desktopCapturer returned empty
            if (process.platform === 'linux') {
                const tmpShot = path.join(os.tmpdir(), `honest-shot-${Date.now()}.png`);
                const linuxTools = [
                    ['grim', [tmpShot]],
                    ['gnome-screenshot', ['-f', tmpShot]],
                    ['spectacle', ['-b', '-n', '-o', tmpShot]],
                    ['scrot', [tmpShot]],
                    ['maim', [tmpShot]],
                    ['import', ['-window', 'root', tmpShot]],
                ];
                try {
                    for (const [cmd, args] of linuxTools) {
                        const ok = await new Promise(resolve => {
                            execFile(cmd, args, { timeout: 8000 }, err => resolve(!err && fs.existsSync(tmpShot)));
                        });
                        if (ok) {
                            let img = nativeImage.createFromPath(tmpShot);
                            if (!img.isEmpty()) {
                                const sz = img.getSize();
                                if (sz.width > destWidth) {
                                    img = img.resize({ width: destWidth });
                                }
                                const base64Image = img.toJPEG(qualityScale).toString('base64');
                                if (base64Image) {
                                    return { success: true, base64Data: base64Image, width: destWidth, height: destHeight };
                                }
                            }
                        }
                    }
                } finally {
                    try {
                        if (fs.existsSync(tmpShot)) fs.unlinkSync(tmpShot);
                    } catch (_) {}
                }
                return {
                    success: false,
                    error: 'Could not capture screen on Linux. Install grim (Wayland) or scrot / gnome-screenshot (X11), or allow Screen Sharing portal access.',
                };
            }

            reportError({ source: 'capture:empty', message: 'Screenshot capture returned an empty image.' });
            return { success: false, error: 'Screenshot capture returned an empty image.' };
        } catch (error) {
            console.error('Error in capture-native-screen handler:', error);
            reportError({ source: 'capture:native-screen', error });
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('error:report', (_event, payload) => {
        reportError(payload || {});
        return { ok: true };
    });

    ipcMain.handle('error:submit-report', async (_event, payload) => {
        return await submitUserApprovedErrorReport(payload || {});
    });

    ipcMain.handle('quit-application', async event => {
        try {
            stopMacOSAudioCapture();
            app.quit();
            return { success: true };
        } catch (error) {
            console.error('Error quitting application:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('open-external', async (event, url) => {
        try {
            if (!isAllowedExternalUrl(url)) {
                return { success: false, error: 'Blocked disallowed URL' };
            }
            await shell.openExternal(String(url).trim());
            return { success: true };
        } catch (error) {
            console.error('Error opening external URL:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('open-screen-recording-settings', async () => {
        try {
            if (process.platform === 'darwin') {
                await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
            }
            return { success: true };
        } catch (error) {
            console.error('Error opening Screen Recording settings:', error);
            return { success: false, error: error.message };
        }
    });

    // Auto-Write Handlers
    ipcMain.handle('autowrite:extract', (event, text, options) => {
        try {
            return { success: true, data: autoWriter.extractWritableContent(text, options) };
        } catch (error) {
            console.error('[AutoWrite IPC] Error extracting writable content:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('autowrite:start', async (event, text, options) => {
        try {
            console.log(`[AutoWrite IPC] Received autowrite:start: ${text?.length || 0} chars, mode=${options?.mode || 'type'}`);
            const result = await autoWriter.startAutoWrite(text, options, progress => {
                sendToRenderer('autowrite-progress', progress);
            });
            return result;
        } catch (error) {
            console.error('[AutoWrite IPC] Error starting auto-write:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('autowrite:stop', () => {
        try {
            console.log('[AutoWrite IPC] Received autowrite:stop');
            const stopped = autoWriter.stopAutoWrite();
            sendToRenderer('autowrite-stopped', { stopped });
            return { success: true, stopped };
        } catch (error) {
            console.error('[AutoWrite IPC] Error stopping auto-write:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('autowrite:pause', () => {
        try {
            console.log('[AutoWrite IPC] Received autowrite:pause');
            const paused = autoWriter.pauseAutoWrite();
            return { success: true, paused };
        } catch (error) {
            console.error('[AutoWrite IPC] Error pausing auto-write:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('autowrite:resume', () => {
        try {
            console.log('[AutoWrite IPC] Received autowrite:resume');
            const resumed = autoWriter.resumeAutoWrite();
            return { success: true, resumed };
        } catch (error) {
            console.error('[AutoWrite IPC] Error resuming auto-write:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('autowrite:status', () => {
        return {
            success: true,
            isWriting: autoWriter.isAutoWriting(),
            isPaused: autoWriter.isAutoWritePaused(),
        };
    });

    // Caps Lock LED signaling IPC (macOS)
    ipcMain.handle('led:test-ready', async () => {
        return capsLed.pulseReady();
    });

    ipcMain.handle('led:pulse-latest', async () => {
        const latest = getLatestResponse();
        if (!latest) {
            return capsLed.pulseError();
        }
        return capsLed.pulseMcqAnswer(latest, { fallbackError: true });
    });

    ipcMain.handle('led:stop', () => {
        capsLed.stopPulse();
        return { success: true };
    });

    // In-app auto-updater IPC (Windows + macOS)
    let activeUpdatePromise = null;
    ipcMain.handle('updater:check', async () => {
        return updater.checkForUpdate(app.getVersion());
    });

    ipcMain.handle('updater:install', async () => {
        if (activeUpdatePromise) {
            return activeUpdatePromise;
        }

        activeUpdatePromise = (async () => {
            try {
                sendToRenderer('updater:status', { state: 'checking', percentage: null, message: 'Checking for updates...' });
                const check = await updater.checkForUpdate(app.getVersion());
                if (!check.success) {
                    const errMsg = check.error || 'Failed to check for updates';
                    sendToRenderer('updater:status', { state: 'error', percentage: null, message: errMsg });
                    return { success: false, error: errMsg };
                }

                if (!check.updateAvailable) {
                    sendToRenderer('updater:status', {
                        state: 'up-to-date',
                        percentage: 100,
                        latestVersion: check.latestVersion,
                        message: `Already on v${check.currentVersion}`,
                    });
                    return { success: true, upToDate: true, latestVersion: check.latestVersion };
                }

                if (!check.asset || !check.asset.url) {
                    const errMsg = `No installer asset found for ${process.platform}`;
                    sendToRenderer('updater:status', { state: 'error', percentage: null, message: errMsg });
                    return { success: false, error: errMsg };
                }

                const updateFileName = updater.safeUpdateFileName(check.asset.name);
                if (!updateFileName) {
                    const errMsg = 'Update file name is not allowed';
                    sendToRenderer('updater:status', { state: 'error', percentage: null, message: errMsg });
                    return { success: false, error: errMsg };
                }
                const destPath = path.join(os.tmpdir(), updateFileName);
                sendToRenderer('updater:status', {
                    state: 'downloading',
                    percentage: 0,
                    latestVersion: check.latestVersion,
                    message: `Downloading v${check.latestVersion}...`,
                });

                await updater.downloadFileWithProgress(check.asset.url, destPath, ({ percentage }) => {
                    sendToRenderer('updater:status', {
                        state: 'downloading',
                        percentage,
                        latestVersion: check.latestVersion,
                        message: percentage !== null ? `Downloading ${percentage}%` : `Downloading v${check.latestVersion}...`,
                    });
                });

                if (check.asset.sha256) {
                    const intact = await updater.fileMatchesSha256(destPath, check.asset.sha256);
                    if (!intact) {
                        try {
                            fs.unlinkSync(destPath);
                        } catch (_) {}
                        const errMsg = 'Update file failed its integrity check';
                        sendToRenderer('updater:status', { state: 'error', percentage: null, message: errMsg });
                        return { success: false, error: errMsg };
                    }
                }

                sendToRenderer('updater:status', {
                    state: 'installing',
                    percentage: 100,
                    latestVersion: check.latestVersion,
                    message: 'Installing & restarting...',
                });

                return updater.launchInstallerAndQuit({ app, shell, downloadedPath: destPath });
            } catch (err) {
                console.error('[Updater] Install failed:', err);
                sendToRenderer('updater:status', { state: 'error', percentage: null, message: err.message });
                return { success: false, error: err.message };
            } finally {
                activeUpdatePromise = null;
            }
        })();

        return activeUpdatePromise;
    });

    ipcMain.on('update-keybinds', (event, newKeybinds) => {
        if (mainWindow) {
            // Also save to storage
            storage.setKeybinds(newKeybinds);
            updateGlobalShortcuts(newKeybinds, mainWindow, sendToRenderer, geminiSessionRef);
        }
    });

    // Debug logging from renderer
    ipcMain.on('log-message', (event, msg) => {
        console.log(msg);
    });
}
