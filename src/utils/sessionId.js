const path = require("path");

// History files are named `${sessionId}.json`. Reject anything that could
// escape the history directory if a renderer ever passed a crafted id.
function normalizeSessionId(sessionId) {
  if (sessionId == null) return null;
  const id = String(sessionId).trim();
  if (!id || id.length > 128) return null;
  if (id === "." || id === ".." || id.includes("..")) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(id)) return null;
  return id;
}

function resolveSessionFile(historyDir, sessionId) {
  const id = normalizeSessionId(sessionId);
  if (!id) return null;
  const resolvedDir = path.resolve(historyDir);
  const resolvedFile = path.resolve(resolvedDir, `${id}.json`);
  const prefix = resolvedDir.endsWith(path.sep)
    ? resolvedDir
    : resolvedDir + path.sep;
  if (!resolvedFile.startsWith(prefix)) return null;
  return resolvedFile;
}

module.exports = {
  normalizeSessionId,
  resolveSessionFile,
};
