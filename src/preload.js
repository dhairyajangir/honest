const { contextBridge, ipcRenderer } = require('electron');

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
        invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
        send: (channel, ...args) => ipcRenderer.send(channel, ...args),
        on: (channel, listener) => {
            const wrapper = getOrCreateWrapper(listener);
            if (wrapper) ipcRenderer.on(channel, wrapper);
        },
        once: (channel, listener) => {
            if (typeof listener === 'function') {
                ipcRenderer.once(channel, (event, ...args) => listener(event, ...args));
            }
        },
        removeListener: (channel, listener) => {
            const wrapper = listenerWrappers.get(listener);
            if (wrapper) ipcRenderer.removeListener(channel, wrapper);
        },
        removeAllListeners: channel => ipcRenderer.removeAllListeners(channel),
    },
});
