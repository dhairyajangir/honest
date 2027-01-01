// Reject IPC from unexpected frames or non-file origins so a compromised
// subframe cannot invoke privileged main-process handlers.
function isTrustedIpcSender(event) {
  try {
    if (!event || !event.sender) return false;
    if (
      typeof event.sender.isDestroyed === "function" &&
      event.sender.isDestroyed()
    ) {
      return false;
    }
    const senderFrame = event.senderFrame;
    const mainFrame = event.sender.mainFrame;
    if (senderFrame && mainFrame && senderFrame !== mainFrame) {
      return false;
    }
    const url =
      (senderFrame && senderFrame.url) ||
      (typeof event.sender.getURL === "function" ? event.sender.getURL() : "");
    if (!url) return true;
    return String(url).startsWith("file:");
  } catch (_) {
    return false;
  }
}

function installIpcGuards(ipcMain) {
  if (!ipcMain || ipcMain.__honestGuardsInstalled) return;
  ipcMain.__honestGuardsInstalled = true;

  const originalHandle = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (channel, listener) => {
    originalHandle(channel, async (event, ...args) => {
      if (!isTrustedIpcSender(event)) {
        return { success: false, error: "Blocked untrusted IPC sender" };
      }
      return listener(event, ...args);
    });
  };

  const originalOn = ipcMain.on.bind(ipcMain);
  ipcMain.on = (channel, listener) => {
    originalOn(channel, (event, ...args) => {
      if (!isTrustedIpcSender(event)) return;
      return listener(event, ...args);
    });
  };
}

module.exports = {
  isTrustedIpcSender,
  installIpcGuards,
};
