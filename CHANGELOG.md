# Changelog

All notable changes, improvements, and fixes across every **HONEST** release (`v0.0.1` → `v1.5.1`).

---

## [v1.5.1](https://github.com/dhairyajangir/honest/releases/tag/v1.5.1) — Portable Windows ZIP & Release Code-Signing Support

### Compared to `v1.5.0`
- **Windows Distribution Reliability**: Adds a **portable Windows `.zip`** (`@electron-forge/maker-zip`) alongside `Setup.exe` so Windows users who hit Squirrel `SquirrelTemp` installer errors can extract and launch `honest.exe` directly without running `Setup.exe`.
- **CI Code-Signing Readiness**: Adds optional Windows Authenticode signing (`WINDOWS_CERT_BASE64` / `WINDOWS_CERT_PASSWORD`) to `forge.config.js` and `.github/workflows/release.yml`.

### What Changed
- **Portable Windows Build (`forge.config.js`, `package.json`)**: Added `@electron-forge/maker-zip` for `win32`.
- **Optional Authenticode Signing (`forge.config.js`, `.github/workflows/release.yml`)**: Automatically signs Windows binaries and `Setup.exe` when `WINDOWS_CERT_BASE64` and `WINDOWS_CERT_PASSWORD` secrets are configured.

---

## [v1.5.0](https://github.com/dhairyajangir/honest/releases/tag/v1.5.0) — Minimal UI Redesign, Electron Security Hardening & Top-Bar Controls

### Compared to `v0.1.0`
- **Settings & Home Architecture**: Replaced `v0.1.0`'s single long-scrolling Settings stack and cluttered Home `<details>` accordions with a clean **sidebar-rail Settings** (`8` focused categories, pill switches, segmented controls, aligned sliders with live previews, and solid red **Delete all data**) and a **centered Home launchpad** featuring the theme-adaptive `HONEST.` wordmark.
- **Instant Top-Bar Controls**: Moved **Quit**, **GitHub**, conditional **Update Available**, **Light/Dark Theme toggle**, **Hover Opacity slider (`0%`–`100%`)**, **Auto-size**, and **Hide** directly into dedicated top-bar icon buttons instead of buried text pills or Help buttons.
- **Security**: Upgraded from `nodeIntegration: true` / `contextIsolation: false` in `v0.1.0` to **`contextIsolation: true` + `nodeIntegration: false`** backed by `src/preload.js`.
- **Teleprompter & Assistant**: Added pause-on-hover, `Space` / `[` / `]` hotkeys, and one-click follow-up chips (`Shorter`, `Bullets`, `Simpler`) over `v0.1.0`.

### What Changed
- **Minimalist Settings Redesign (`CustomizeView.js`)**: Rebuilt Settings with a sticky category rail (`General`, `API Keys`, `Appearance`, `Teleprompter`, `Auto-Write`, `Caps Lock LED`, `Shortcuts`, `Privacy & Data`), unified hairline-bordered cards, segmented controls, pill toggle switches, aligned precision slider bars with live typography/teleprompter preview strips, filterable shortcuts, and a solid red **Delete all data** button.
- **Centered Home Launchpad (`MainView.js`)**: Centered Home with a larger, theme-adaptive `HONEST.` wordmark SVG (`src/assets/wordmark.svg`), AI Engine segmented control (`Cloud / API` vs `Local AI`), Session Mode selector with crisp dropdown chevron, and color-only smooth hover transitions. Transferred **API Keys** and **Caps Lock LED** configuration cleanly into **Settings**.
- **Consistent Minimal UI Across All Views (`sharedPageStyles.js`, `AICustomizeView.js`, `HistoryView.js`, `HelpView.js`)**: Unified typography, spacing, `1px` hairline surfaces, character counter pill in AI Context, and clean session rows in History.
- **Top-Bar Window Controls (`CheatingDaddyApp.js`)**:
  - Top-left: Dedicated **Quit**, **GitHub**, and conditional **Update Available** icon buttons (shown only when an update is available), replacing simulated traffic-light dots and removing the redundant top-left `HONEST` label.
  - Top-right: **Theme Toggle** (Sun/Moon click to switch Light/Dark) with a **hover-revealed Opacity slider** (`0%`–`100%`), plus dedicated **Auto-size** and **Hide** icon buttons.
- **Teleprompter & Assistant Polish (`AssistantView.js`)**: Added **pause-on-hover**, `Space` play/pause, `[` / `]` speed hotkeys, speed pill button, and one-click follow-up chips (`Shorter`, `Bullets`, `Simpler`).
- **Electron Security Hardening (`src/preload.js`, `src/utils/window.js`)**: Enabled `contextIsolation: true` and `nodeIntegration: false`, exposing `window.electronAPI` via `contextBridge` with `WeakMap`-tracked IPC listeners across all renderer views.
- **CI Workflow (`.github/workflows/ci.yml`)**: Added automated `npm test` runs on pushes and pull requests to `main`.

---

## [v0.1.0](https://github.com/dhairyajangir/honest/releases/tag/v0.1.0) — Full-Stage Teleprompter, Real-Time Whisper/Gemini STT & Routing Fixes

### Compared to `v0.0.9`
- **Teleprompter Stage**: Upgraded `v0.0.9`'s small top-only teleprompter strip to a **full-stage, theme-aware Teleprompter** with Settings integration and a global `Cmd+Shift+T` / `Ctrl+Shift+T` shortcut.
- **Speech-to-Text**: Replaced WebSocket-only Live audio dependency with **Groq `whisper-large-v3-turbo`** and **Gemini `gemini-flash-latest`** REST STT (`src/utils/groqWhisper.js`) + VAD chunking.
- **Reliability**: Fixed macOS `SystemAudioDump EACCES`, deprecated Groq `404` models, and routed **Exam Assistant** directly to DeepSeek by default.

### What Changed
- **Full-Stage Theme-Aware Teleprompter (`AssistantView.js`)**: Redesigned the Teleprompter to cover the full assistant stage with a centered, high-contrast right-to-left reading lane, edge fade, and live interviewer transcript, matching both Light and Dark system themes via CSS variables.
- **Teleprompter Settings & Shortcut (`Cmd+Shift+T` / `Ctrl+Shift+T`)**: Moved **Auto-enable in Job Interview mode**, **Scroll Speed** (`0.75x`–`2.5x`), and **Teleprompter Font Size** (`18px`–`44px`) into **Settings → Teleprompter**, and added a customizable global `toggleTeleprompter` shortcut (`Cmd+Shift+T` / `Ctrl+Shift+T`).
- **Real-Time Speech-to-Text (`src/utils/groqWhisper.js`)**: Added energy-based VAD + WAV chunking supporting both **Groq `whisper-large-v3-turbo`** and **Gemini `gemini-flash-latest`** (`generateContent` REST) for real-time Interview transcription without requiring Gemini Live WebSockets.
- **Session Mode on Home & Universal `Cmd+Enter`**: Added a **Session Mode** selector directly on **Home** and enabled `Cmd+Enter` / `Ctrl+Enter` to start a session from any tab.
- **Exam Assistant Defaults to DeepSeek**: `shouldPreferDeepSeek()` in `src/utils/gemini.js` routes **Exam Assistant** (`exam` / `versatile_exam`) text and OCR screenshot requests to DeepSeek by default when available.
- **Stability & Bug Fixes**:
  - Fixed `SystemAudioDump EACCES` on macOS (`chmod +x` + `fs.chmodSync` + `.on('error')` guard).
  - Replaced deprecated Groq model `qwen/qwen3.6-27b` with `llama-3.3-70b-versatile` and added automatic local Vision OCR fallback when Groq image models return `404`.

---

## [v0.0.9](https://github.com/dhairyajangir/honest/releases/tag/v0.0.9) — Real-Time Right-to-Left Teleprompter & Adaptive Session Memory

### What Improved
- **Fixed-Angle Right-to-Left Teleprompter**: Added a fixed-position horizontal teleprompter dock in `AssistantView.js` (auto-enabled in **Job Interview** mode and toggleable anytime) that smoothly scrolls ready-to-speak answers **from right to left (`←`)** via `requestAnimationFrame` (`0.75x`–`2.5x` speed, Play/Pause, Replay), keeping your eyes on a single fixed angle.
- **Real-Time Interview Transcription & Fast Routing**: `src/utils/gemini.js` now streams `live-transcription` updates to the Teleprompter header as the interviewer speaks and routes transcribed questions to Groq or DeepSeek (`sendToConfiguredTextProvider`) for fast real-time answers.
- **Adaptive Session Memory (`src/utils/sessionMemory.js`)**: Extracts recurring topics and recent Q&A history from saved sessions and injects a compact `<learned_session_memory>` context block into future prompts so responses become more tailored after every session.

---

## [v0.0.8](https://github.com/dhairyajangir/honest/releases/tag/v0.0.8) — Bulletproof Screen Capture & Multi-Layer Fallbacks

### What Improved
- **Fixed `"Screen capture unavailable"` error**: In `src/index.js`, `capture-native-screen` now checks `!source.thumbnail.isEmpty()` before accepting a frame from Electron's `desktopCapturer` (previously, an empty 0-byte thumbnail returned `success: true` with `base64Data: ""`).
- **macOS `/usr/sbin/screencapture` fallback**: If `desktopCapturer` returns an empty frame or fails on macOS, `capture-native-screen` automatically falls back to native `/usr/sbin/screencapture`, resizes to the target quality width, and returns a clean JPEG payload.
- **On-demand `getDisplayMedia` fallback**: In `src/utils/renderer.js`, `getRawScreenshotBase64()` now initializes `navigator.mediaDevices.getDisplayMedia` on-demand if native capture fails and no active video stream exists.

---

## [v0.0.7](https://github.com/dhairyajangir/honest/releases/tag/v0.0.7) — Optional BYOK API Keys + Permission Prompt Fix

### What Improved
- **Restored Collapsible `API Keys (Optional)` Section**: Added a compact, collapsed-by-default **API Keys (Optional)** section in `MainView.js` supporting **DeepSeek**, **Gemini** (multi-key rotation), **Groq**, **OpenRouter**, **xAI**, **Text Response Provider** routing, and **Live audio (Gemini)**. Leaving fields empty continues to use the built-in global key seamlessly.
- **Stopped Repeated macOS Screen Recording Prompts**: Updated `src/index.js` to check `systemPreferences.getMediaAccessStatus('screen')` so macOS only triggers the permission prompt when status is `'not-determined'` rather than repeatedly on every startup or capture.

---

## [v0.0.6](https://github.com/dhairyajangir/honest/releases/tag/v0.0.6) — Start Session Fix & Apple Notarized macOS DMG

### What Improved
- **Fixed `Start Session` Silent Block**: Removed a stale client-side gate in `MainView.js` (`_liveAudioEnabled !== false`) that defaulted to `true` and blocked **Start Session** when no Gemini Live key was entered, even when DeepSeek was configured and Live Audio was off.
- **Explicit `liveAudioEnabled: false` Default**: Added `liveAudioEnabled: false` to `DEFAULT_PREFERENCES` in `src/storage.js` so text/OCR mode is cleanly aligned between the UI and main process.
- **Apple Developer ID Signed & Notarized DMG**: `honest-0.0.6-arm64.dmg` was signed inside-out (all `.dylib`s, frameworks, helpers, and main bundle) with `Developer ID Application`, notarized by Apple (`Accepted`), stapled, and validated.

---

## [v0.0.5](https://github.com/dhairyajangir/honest/releases/tag/v0.0.5) — Zero-Setup Experience, Global Build-Time Keys & Windows OCR

### What Improved
- **Zero-Setup First Launch**: Set `DEFAULT_CONFIG.onboarded = true` in `src/storage.js` so fresh installs skip onboarding and open straight to the main screen, ready to start immediately.
- **Global Build-Time Key Injection**: Added `src/config/globalKeys.js` (empty in source control, populated during GitHub Actions release builds from repository secrets such as `HONEST_DEEPSEEK_API_KEY`) so distributed `.dmg` and `.Setup.exe` installers work out-of-the-box without exposing keys in the public repo.
- **Built-in Windows OCR (`Windows.Media.Ocr`)**: Added `src/utils/scripts/ocr-win.ps1` and updated `src/utils/ocr.js` (with `app.asar` temp-script resolution) so screenshot text extraction and DeepSeek work natively on Windows as well as macOS (`ocr-darwin`).

---

## [v0.0.4](https://github.com/dhairyajangir/honest/releases/tag/v0.0.4) — Global HONEST Favicon Icon Across Windows & Website Auto-Latest

### What Improved
- **Windows Installed Apps & Control Panel Icon**: Added `iconUrl: 'https://dhairyajangir.github.io/honest/favicon.ico'` to `@electron-forge/maker-squirrel` in `forge.config.js` so Windows **Installed Apps / Control Panel** displays the HONEST favicon alongside `honest.exe` and `Setup.exe`.
- **Website Always Targets Latest Release**: Updated `docs/script.js` to bypass browser cache (`cache: 'no-store'`) on the GitHub `releases/latest` API check and point fallback links to the newest installers.

---

## [v0.0.3](https://github.com/dhairyajangir/honest/releases/tag/v0.0.3) — Packaged Windows Auto-Write Fix

### What Improved
- **Fixed Auto-Write in Packaged Windows `.exe`**: Added `resolveRunnableWinScriptPath()` in `src/utils/autoWriter.js` so `autowrite-win.ps1` is extracted from `app.asar` to a runnable temp path before invoking `powershell.exe` (PowerShell cannot execute `-File` paths directly inside an `.asar` archive).

---

## [v0.0.2](https://github.com/dhairyajangir/honest/releases/tag/v0.0.2) — One-Click In-App Auto-Updater (Windows & macOS)

### What Improved
- **One-Click In-App Auto-Updater**: Added `src/utils/updater.js` with `updater:check` and `updater:install` IPC handlers in `src/index.js`, replacing the old external browser redirect.
  - **Live Progress UI**: Clicking **Update available** (sidebar/header) or **Check & Install Update** (**Help → Support**) downloads the update inside the app with live percentage progress.
  - **Windows In-Place Upgrade**: Downloads `honest-<version>.Setup.exe`, exits cleanly, updates `%LocalAppData%\honest` in-place while preserving settings/credentials, and relaunches.
  - **macOS In-Place DMG Upgrade**: Downloads `honest-<version>-arm64.dmg`, silently mounts via `hdiutil`, replaces `/Applications/honest.app` via `ditto`, detaches/cleans up, and relaunches.
- **Fixed Upstream Update Check URL**: Pointed `UPDATE_MANIFEST_URL` in `src/utils/renderer.js` to `dhairyajangir/honest` instead of upstream, eliminating false update popups.
- **Reliable CI Release Uploads**: Added retry logic around `gh release upload` in `.github/workflows/release.yml` to prevent concurrent macOS/Windows upload races.

---

## [v0.0.1](https://github.com/dhairyajangir/honest/releases/tag/v0.0.1) — Initial HONEST Release & Windows Caps Lock LED

### What Was Built
- **HONEST Rebrand & Stealth Overlay**: Borderless floating overlay hidden from Dock, `Cmd+Tab`, Mission Control, and screen capture (`setContentProtection(true)` + macOS non-activating panel mode).
- **Multi-Provider AI & Local AI**: DeepSeek (`deepseek-flash` default), Gemini (multi-key rotation), Groq, OpenRouter, xAI, and offline Local AI (`llama.cpp` + `whisper.cpp`).
- **Caps Lock LED Signaling (macOS & Windows)**:
  - macOS native `IOKit` helper (`src/native/caps-led.c` → `caps-led-darwin`).
  - Windows native `user32.dll` P/Invoke helper (`src/utils/scripts/caps-led-win.ps1`) with modifier-release wait, clean stop-file interruption, and initial Caps Lock state restoration.
- **Focus-Safe Auto-Write**: Types answers with human cadence (`150wpm` default) and automatically pauses if focus, cursor, or active window changes.
- **Custom HONEST Branding & Landing Site**: Replaced app/installer icons (`.icns`, `.ico`, `.png`) and launched https://dhairyajangir.github.io/honest/ with SVG logo, favicons, and legal pages.
