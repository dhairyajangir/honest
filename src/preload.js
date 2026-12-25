const { contextBridge, ipcRenderer } = require('electron');

const ALLOWED_INVOKE_CHANNELS = new Set([
    'autowrite:extract',
    'autowrite:pause',
    'autowrite:resume',
    'autowrite:start',
    'autowrite:status',
    'autowrite:stop',
    'cancel-local-initialization',
    'capture-native-screen',
    'close-session',
    'error:report',
    'error:submit-report',
    'get-app-version',
    'get-current-session',
    'initialize-cloud',
    'initialize-gemini',
    'initialize-local',
    'led:pulse-latest',
    'led:stop',
    'led:test-ready',
    'open-external',
    'open-screen-recording-settings',
    'quit-application',
    'send-audio-content',
    'send-image-content',
    'send-text-message',
    'send-versatile-question',
    'session:summarize-notes',
    'start-macos-audio',
    'start-new-session',
    'stop-macos-audio',
    'storage:clear-all',
    'storage:delete-all-sessions',
    'storage:delete-session',
    'storage:get-all-sessions',
    'storage:get-api-key',
    'storage:get-config',
    'storage:get-credentials',
    'storage:get-gemini-api-keys',
    'storage:get-groq-api-key',
    'storage:get-keybinds',
    'storage:get-openrouter-api-key',
    'storage:get-preferences',
    'storage:get-session',
    'storage:get-today-limits',
    'storage:rotate-gemini-api-key',
    'storage:save-session',
    'storage:save-session-notes',
    'storage:set-api-key',
    'storage:set-config',
    'storage:set-credentials',
    'storage:set-gemini-api-keys',
    'storage:set-groq-api-key',
    'storage:set-keybinds',
    'storage:set-openrouter-api-key',
    'storage:set-preferences',
    'storage:update-config',
    'storage:update-preference',
    'toggle-window-visibility',
    'update-google-search-setting',
    'updater:check',
    'updater:install',
    'window-autosize',
    'window-maximize',
    'window-minimize',
]);

const ALLOWED_SEND_CHANNELS = new Set(['log-message', 'update-keybinds', 'view-changed']);

const ALLOWED_RECEIVE_CHANNELS = new Set([
    'autowrite-progress',
    'autowrite-stopped',
    'clear-sensitive-data',
    'click-through-toggled',
    'extracted-text',
    'live-transcription',
    'local-ai-download-progress',
    'navigate-next-response',
    'navigate-previous-response',
    'new-response',
    'opacity-changed',
    'reconnect-failed',
    'save-conversation-turn',
    'save-screen-analysis',
    'save-session-context',
    'scroll-response-down',
    'scroll-response-up',
    'session-initializing',
    'trigger-autowrite',
    'update-response',
    'update-status',
    'updater:status',
    'whisper-downloading',
]);

// Map original renderer callbacks to their IPC wrapper functions so removeListener works
const listenerWrappers = new WeakMap();

function getOrCreateWrapper(listener) {
    if (typeof listener !== 'function') return null;
    let wrapper = listenerWrappers.get(listener);
    if (!wrapper) {
        wrapper = (event, ...args) => listener(event, ...args);
        listenerWrappers.set(listener, wrapper);
    }
    return wrapper;
}

contextBridge.exposeInMainWorld('electronAPI', {
    platform: process.platform,
    ipcRenderer: {
        invoke: (channel, ...args) => {
            if (!ALLOWED_INVOKE_CHANNELS.has(channel)) {
                return Promise.reject(new Error(`Blocked IPC invoke channel: ${channel}`));
            }
            return ipcRenderer.invoke(channel, ...args);
        },
        send: (channel, ...args) => {
            if (!ALLOWED_SEND_CHANNELS.has(channel)) return;
            ipcRenderer.send(channel, ...args);
        },
        on: (channel, listener) => {
            if (!ALLOWED_RECEIVE_CHANNELS.has(channel)) return;
            const wrapper = getOrCreateWrapper(listener);
            if (wrapper) ipcRenderer.on(channel, wrapper);
        },
        once: (channel, listener) => {
            if (!ALLOWED_RECEIVE_CHANNELS.has(channel)) return;
            if (typeof listener === 'function') {
                ipcRenderer.once(channel, (event, ...args) => listener(event, ...args));
            }
        },
        removeListener: (channel, listener) => {
            if (!ALLOWED_RECEIVE_CHANNELS.has(channel)) return;
            const wrapper = listenerWrappers.get(listener);
            if (wrapper) ipcRenderer.removeListener(channel, wrapper);
        },
        removeAllListeners: channel => {
            if (!ALLOWED_RECEIVE_CHANNELS.has(channel)) return;
            ipcRenderer.removeAllListeners(channel);
        },
    },
});
