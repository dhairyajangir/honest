const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { pipeline } = require("stream/promises");
const { Readable } = require("stream");

const GITHUB_OWNER = "dhairyajangir";
const GITHUB_REPO = "honest-releases";
const PUBLIC_MANIFEST_URL = "https://beinghonest.here/latest.json";
const GITHUB_LATEST_RELEASE_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RAW_PACKAGE_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json`;

function normalizeVersion(version) {
  if (!version || typeof version !== "string") return "";
  return version.trim().replace(/^v/i, "");
}

function isNewerVersion(remote, current) {
  const rNorm = normalizeVersion(remote);
  const cNorm = normalizeVersion(current);
  if (!rNorm || !cNorm) return false;

  const rParts = rNorm.split(".").map((n) => parseInt(n, 10) || 0);
  const cParts = cNorm.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(rParts.length, cParts.length, 3);

  for (let i = 0; i < len; i++) {
    const r = rParts[i] || 0;
    const c = cParts[i] || 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

function selectAssetForPlatform(
  assets,
  platform = process.platform,
  arch = process.arch,
) {
  if (!Array.isArray(assets) || assets.length === 0) return null;

  const normalized = assets
    .filter((a) => a && a.name && (a.browser_download_url || a.url))
    .map((a) => ({
      name: a.name,
      url: a.browser_download_url || a.url,
      size: a.size || 0,
      sha256: typeof a.sha256 === "string" ? a.sha256.trim().toLowerCase() : "",
    }));

  if (platform === "win32") {
    const setupExe = normalized.find((a) => /setup\.exe$/i.test(a.name));
    if (setupExe) return setupExe;
    return normalized.find((a) => /\.exe$/i.test(a.name)) || null;
  }

  if (platform === "darwin") {
    const dmgs = normalized.filter((a) => /\.dmg$/i.test(a.name));
    if (dmgs.length > 0) {
      const archMatch = dmgs.find((a) =>
        a.name.toLowerCase().includes(arch.toLowerCase()),
      );
      return archMatch || dmgs[0];
    }
    const zips = normalized.filter((a) => /\.zip$/i.test(a.name));
    if (zips.length > 0) {
      const archMatch = zips.find((a) =>
        a.name.toLowerCase().includes(arch.toLowerCase()),
      );
      return archMatch || zips[0];
    }
    return null;
  }

  if (platform === "linux") {
    return normalized.find((a) => /\.appimage$/i.test(a.name)) || null;
  }

  return null;
}

function resolveMacAppBundlePath(execPath = process.execPath) {
  if (!execPath || typeof execPath !== "string") return null;
  let current = execPath;
  for (let i = 0; i < 6; i++) {
    if (current.endsWith(".app")) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

function isValidSha256(value) {
  return /^[a-f0-9]{64}$/.test(
    String(value || "")
      .trim()
      .toLowerCase(),
  );
}

function manifestAssetError(asset) {
  if (!asset) return null;
  if (isValidSha256(asset.sha256)) return null;
  return "Update manifest is missing a valid SHA-256 hash for the installer; refusing to download an unverified update";
}

async function checkForUpdate(
  currentVersion,
  { platform = process.platform, arch = process.arch } = {},
) {
  const current = normalizeVersion(currentVersion);

  // 1. Primary: public manifest hosted on beinghonest.here (works even when GitHub repo is private)
  try {
    const manifestRes = await fetch(PUBLIC_MANIFEST_URL, {
      headers: { "User-Agent": "honest-app-updater" },
      cache: "no-store",
    });
    if (manifestRes.ok) {
      const manifest = await manifestRes.json();
      const latestVersion = normalizeVersion(
        manifest.version || manifest.tag_name || "",
      );
      const asset = selectAssetForPlatform(manifest.assets, platform, arch);
      if (latestVersion) {
        const updateAvailable = isNewerVersion(latestVersion, current);
        const hashError = updateAvailable
          ? manifestAssetError(asset) ||
            (asset && !isTrustedDownloadUrl(asset.url)
              ? "Update manifest asset URL is not a trusted download host"
              : null)
          : null;
        if (hashError) {
          return {
            success: false,
            updateAvailable,
            currentVersion: current,
            latestVersion,
            asset: null,
            source: "manifest",
            error: hashError,
          };
        }
        return {
          success: true,
          updateAvailable,
          currentVersion: current,
          latestVersion,
          asset,
          source: "manifest",
          releaseUrl:
            manifest.releaseUrl || "https://beinghonest.here/#download",
        };
      }
    }
  } catch (_) {
    // Fallback below
  }

  // 2. Secondary: GitHub Releases API (if repo is public)
  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_URL, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "honest-app-updater",
      },
      cache: "no-store",
    });

    if (res.ok) {
      const release = await res.json();
      const latestVersion = normalizeVersion(
        release.tag_name || release.name || "",
      );
      const asset = selectAssetForPlatform(release.assets, platform, arch);
      const updateAvailable = isNewerVersion(latestVersion, current);
      const hashError = updateAvailable ? manifestAssetError(asset) : null;
      if (hashError) {
        return {
          success: false,
          updateAvailable,
          currentVersion: current,
          latestVersion,
          asset: null,
          source: "github-releases",
          error: hashError,
        };
      }
      return {
        success: true,
        updateAvailable,
        currentVersion: current,
        latestVersion,
        asset,
        source: "github-releases",
        releaseUrl:
          release.html_url ||
          `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      };
    }
  } catch (_) {
    // Fallback below
  }

  try {
    const pkgRes = await fetch(RAW_PACKAGE_URL, { cache: "no-store" });
    if (!pkgRes.ok) {
      return {
        success: false,
        updateAvailable: false,
        currentVersion: current,
        error: `HTTP ${pkgRes.status}`,
      };
    }
    const pkg = await pkgRes.json();
    const latestVersion = normalizeVersion(pkg.version || "");
    const fallbackAsset =
      platform === "win32"
        ? {
            name: `honest-${latestVersion}.Setup.exe`,
            url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${latestVersion}/honest-${latestVersion}.Setup.exe`,
            size: 0,
          }
        : platform === "darwin"
          ? {
              name: `honest-${latestVersion}-${arch}.dmg`,
              url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${latestVersion}/honest-${latestVersion}-${arch}.dmg`,
              size: 0,
            }
          : platform === "linux"
            ? {
                name: `honest-${latestVersion}-${arch === "arm64" ? "arm64" : "x64"}.AppImage`,
                url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${latestVersion}/honest-${latestVersion}-${arch === "arm64" ? "arm64" : "x64"}.AppImage`,
                size: 0,
              }
            : null;

    const updateAvailable = isNewerVersion(latestVersion, current);
    const hashError = updateAvailable
      ? manifestAssetError(fallbackAsset)
      : null;
    if (hashError) {
      return {
        success: false,
        updateAvailable,
        currentVersion: current,
        latestVersion,
        asset: null,
        source: "fallback",
        error: hashError,
      };
    }
    return {
      success: true,
      updateAvailable,
      currentVersion: current,
      latestVersion,
      asset: fallbackAsset,
      source: "fallback",
      releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${latestVersion}`,
    };
  } catch (err) {
    return {
      success: false,
      updateAvailable: false,
      currentVersion: current,
      error: err.message,
    };
  }
}

const TRUSTED_DOWNLOAD_HOSTS = new Set([
  "beinghonest.here",
  "github.com",
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
]);

function isTrustedDownloadUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      TRUSTED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch (_) {
    return false;
  }
}

async function downloadFileWithProgress(url, destPath, onProgress) {
  if (!isTrustedDownloadUrl(url)) {
    throw new Error("Blocked untrusted update download URL");
  }
  const res = await fetch(url, {
    headers: { "User-Agent": "honest-app-updater" },
    redirect: "follow",
  });
  if (res.url && !isTrustedDownloadUrl(res.url)) {
    throw new Error("Blocked untrusted update redirect URL");
  }

  if (!res.ok || !res.body) {
    throw new Error(`Failed to download update (HTTP ${res.status})`);
  }

  const totalBytes = Number(res.headers.get("content-length") || 0);
  let receivedBytes = 0;
  let lastEmit = 0;

  const reader = res.body.getReader();
  const nodeStream = new Readable({
    async read() {
      try {
        const { done, value } = await reader.read();
        if (done) {
          this.push(null);
          return;
        }
        receivedBytes += value.byteLength;
        const now = Date.now();
        if (
          onProgress &&
          (now - lastEmit > 180 ||
            (totalBytes > 0 && receivedBytes >= totalBytes))
        ) {
          lastEmit = now;
          const percentage =
            totalBytes > 0
              ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100))
              : null;
          onProgress({ receivedBytes, totalBytes, percentage });
        }
        this.push(Buffer.from(value));
      } catch (err) {
        this.destroy(err);
      }
    },
  });

  await pipeline(nodeStream, fs.createWriteStream(destPath));
  return destPath;
}

function safeUpdateFileName(name) {
  const base = path.basename(String(name || ""));
  if (!base || base !== String(name || "")) return null;
  if (!/^[A-Za-z0-9._-]{1,180}$/.test(base)) return null;
  if (!/\.(exe|dmg|zip|AppImage)$/i.test(base)) return null;
  return base;
}

function fileMatchesSha256(filePath, expected) {
  const hex = String(expected || "")
    .trim()
    .toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(hex)) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => {
      const digest = hash.digest();
      const expectedBuf = Buffer.from(hex, "hex");
      resolve(
        digest.length === expectedBuf.length &&
          crypto.timingSafeEqual(digest, expectedBuf),
      );
    });
  });
}

function buildWindowsInstallScript(installerPath) {
  const raw = String(installerPath);
  if (/["\r\n]/.test(raw)) {
    throw new Error("Unsafe installer path");
  }
  // cmd.exe expands %VAR% even inside quotes.
  const quoted = raw.replace(/%/g, "%%");
  return [
    "@echo off",
    "ping 127.0.0.1 -n 3 > nul",
    `start "" "${quoted}"`,
    'del "%~f0"',
    "",
  ].join("\r\n");
}

function buildMacDmgInstallScript(dmgPath, targetAppPath) {
  const esc = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
  return [
    "#!/bin/sh",
    "sleep 1",
    "MNT=$(mktemp -d /tmp/honest-update-mnt.XXXXXX)",
    `if hdiutil attach -nobrowse -readonly -mountpoint "$MNT" ${esc(dmgPath)} >/dev/null 2>&1; then`,
    '  SRC_APP=$(find "$MNT" -maxdepth 2 -name "*.app" | head -n 1)',
    '  if [ -n "$SRC_APP" ] && [ -d "$SRC_APP" ]; then',
    `    rm -rf ${esc(targetAppPath)}`,
    `    ditto "$SRC_APP" ${esc(targetAppPath)}`,
    `    xattr -cr ${esc(targetAppPath)} 2>/dev/null || true`,
    "  fi",
    '  hdiutil detach "$MNT" >/dev/null 2>&1 || true',
    "fi",
    'rmdir "$MNT" 2>/dev/null || true',
    `rm -f ${esc(dmgPath)}`,
    `open -n ${esc(targetAppPath)}`,
    'rm -f "$0"',
    "",
  ].join("\n");
}

function launchInstallerAndQuit({
  app,
  shell,
  downloadedPath,
  platform = process.platform,
  execPath = process.execPath,
}) {
  if (platform === "win32") {
    const cmdPath = path.join(os.tmpdir(), `honest-update-${Date.now()}.cmd`);
    fs.writeFileSync(
      cmdPath,
      buildWindowsInstallScript(downloadedPath),
      "utf8",
    );
    const child = spawn("cmd.exe", ["/c", cmdPath], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.unref();
    setTimeout(() => app.quit(), 150);
    return { success: true, mode: "windows-squirrel" };
  }

  if (platform === "darwin") {
    const appBundlePath = resolveMacAppBundlePath(execPath);
    if (!appBundlePath || appBundlePath.includes("node_modules")) {
      if (shell) {
        shell.openPath(downloadedPath);
      }
      return {
        success: true,
        mode: "darwin-dmg-opened",
        message:
          "Opened DMG installer (running in dev mode; packaged .app updates automatically).",
      };
    }

    const shPath = path.join(os.tmpdir(), `honest-update-${Date.now()}.sh`);
    fs.writeFileSync(
      shPath,
      buildMacDmgInstallScript(downloadedPath, appBundlePath),
      { mode: 0o755 },
    );
    const child = spawn("/bin/sh", [shPath], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    setTimeout(() => app.quit(), 150);
    return { success: true, mode: "darwin-dmg-replace" };
  }

  if (platform === "linux") {
    try {
      fs.chmodSync(downloadedPath, 0o755);
    } catch (_) {}
    const currentAppImage = process.env.APPIMAGE;
    if (currentAppImage && fs.existsSync(currentAppImage)) {
      const shPath = path.join(os.tmpdir(), `honest-update-${Date.now()}.sh`);
      const escapedSrc = downloadedPath.replace(/'/g, "'\\''");
      const escapedDst = currentAppImage.replace(/'/g, "'\\''");
      const script = [
        "#!/bin/sh",
        `while kill -0 ${process.pid} 2>/dev/null; do sleep 0.2; done`,
        `cp -f '${escapedSrc}' '${escapedDst}' && chmod +x '${escapedDst}' && rm -f '${escapedSrc}'`,
        `'${escapedDst}' >/dev/null 2>&1 &`,
        'rm -f "$0"',
      ].join("\n");
      fs.writeFileSync(shPath, script, { mode: 0o755 });
      const child = spawn("/bin/sh", [shPath], {
        detached: true,
        stdio: "ignore",
      });
      child.unref();
      setTimeout(() => app.quit(), 150);
      return { success: true, mode: "linux-appimage-replace" };
    }
    if (shell) {
      shell.showItemInFolder(downloadedPath);
    }
    return { success: true, mode: "linux-appimage-downloaded" };
  }

  if (shell) {
    shell.openPath(downloadedPath);
  }
  return { success: true, mode: "external-open" };
}

module.exports = {
  normalizeVersion,
  isNewerVersion,
  selectAssetForPlatform,
  resolveMacAppBundlePath,
  safeUpdateFileName,
  isValidSha256,
  manifestAssetError,
  fileMatchesSha256,
  buildWindowsInstallScript,
  buildMacDmgInstallScript,
  checkForUpdate,
  downloadFileWithProgress,
  launchInstallerAndQuit,
  isTrustedDownloadUrl,
};
