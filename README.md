<p align="center">
  <img src="docs/assets/logo.svg" alt="HONEST." width="460" />
</p>

> **H**aving **O**utside **N**eural **E**xpertise **S**eems **T**otally-fair

**Website:** https://beinghonest.here  
**Support & Enterprise:** hello@beinghonest.here

## Download (`v1.6.2` · Open Source MIT)

- **macOS Terminal Installer:**
  ```bash
  curl -fsSL https://beinghonest.here/install.sh | sh
  ```
- **Windows PowerShell Installer:**
  ```powershell
  irm https://beinghonest.here/install.ps1 | iex
  ```
- **Linux Terminal Installer (`AppImage`):**
  ```bash
  curl -fsSL https://beinghonest.here/install-linux.sh | sh
  ```
- **macOS (Apple Silicon, Signed & Notarized):** [honest-1.6.2-arm64.dmg](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-arm64.dmg)
- **Windows (x64 Installer):** [honest-1.6.2.Setup.exe](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2.Setup.exe)
- **Linux (x64 AppImage):** [honest-1.6.2-x64.AppImage](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-x64.AppImage)
- **Public Releases:** https://github.com/dhairyajangir/honest-releases/releases
- **Homebrew Tap (`macOS`):** https://github.com/dhairyajangir/homebrew-tap (`brew install --cask dhairyajangir/tap/honest`)
- **Changelog (`v0.0.1` → `v1.6.2`):** [CHANGELOG.md](./CHANGELOG.md)
- **Multi-Version & Multi-Repo Progression:** [version-progression.md](./docs-notes/version-progression.md)

## Bring Your Own Key (BYOK) & Local AI

HONEST is **100% free and open source (MIT License)** with **no subscriptions, no paywall, and no license keys**. Connect your own API keys or run offline Local AI in **Configuration** or **Settings → API Keys**:

- **Cloud / BYOK Providers:** Google Gemini (with multi-key rotation), Groq, OpenRouter, DeepSeek, xAI, and OpenAI.
- **Local AI:** Offline local model & Whisper support with zero cloud calls.

## Features

- **Full-Screen Screenshot-Only Mode**: No continuous capture and no microphone/audio capture (`SystemAudioDump` removed) — HONEST captures the active display silently on demand when you press `Cmd + Enter` (`Ctrl + Enter`).
- **Zero-Click Hover Preview & Sticky Action Defaults**: Hover `Teleprompter`, `Shorter`, `Bullets`, `Simpler`, `Copy`, or `Auto-Write` (`600ms`) to preview/act without clicking or stealing OS focus from active windows; click any view button to lock it as your sticky default.
- **Profile-Adaptive AI Customization (100% Local `0o600`)**: Dedicated left-rail customization UI synced with Home **Session Mode** — attach your **Resume** + Target Role + STAR Method for interviews, **Study Notes / Formula Sheets** + Subject + Exam Format for exams, **Sales Playbooks** for calls, or **Talking Points** for meetings/presentations/negotiations (with `.txt`/`.md` import & `Include in AI` toggles).
- **All AI Providers, BYOK & Local AI**: Full **Cloud / API** (multi-key Gemini rotation, Groq, OpenRouter, DeepSeek, xAI, OpenAI) and **Local AI** (`llama-server` + Hugging Face GGUF models with optional `mmproj` & on-device OCR fallback).
- **Privacy & Crash Protection**: Zero background telemetry (logs stay in local `0o600` `errors.log`), opt-in crash/error report popup & **Report Error & Logs** in Help, Chromium session permission lockdown, strict CSP, `8s` screencapture timeout, and automatic renderer crash recovery.
- **One-Click In-App Auto-Updater**: Top-left icon-only **Download Update** button (animates into a green checkmark when already up to date) plus **Settings → App Updates** via `https://beinghonest.here/latest.json`.
- **Signed & Apple-Notarized macOS App**: Signed with `Developer ID Application` (`TeamIdentifier=9PPPUAUX9V`) and notarized/stapled by Apple so macOS opens cleanly without Gatekeeper warnings and preserves Screen Recording permissions across updates.
- **Real-Time Fixed-Angle Teleprompter**: Scrolls answers **right-to-left (`←`)** in a top-aligned ticker window with Play/Pause, Speed (`0.75x`–`2.5x`), and Replay — keeping your gaze locked on one angle.
- **Built-in Cross-Platform Vision OCR**: Extracts screen text natively via **macOS Vision** (`ocr-darwin`), **Windows OCR** (`Windows.Media.Ocr`), and **Linux OCR** (`tesseract-ocr`) on demand.
- **Borderless Stealth Overlay**: Clean, low-contrast floating window hidden from the Dock, `Cmd+Tab`, Mission Control, and screen sharing, with OS-level renderer sandboxing and Linux transparent-visuals support.
- **Caps Lock LED Signaling (macOS & Windows)**: Pulses MCQ answers directly on your keyboard's Caps Lock LED (`A=1`, `B=2`, `C=3`, `D=4`, `E=5`, `5` long pulses on error) and restores the initial state.
- **Focus-Safe Auto-Write (macOS, Windows & Linux)**: Types answers into the active field (`xdotool` on Linux X11) and **automatically pauses** if the cursor, focused field, mouse click, or active window changes.

---

## Shortcuts (macOS / Windows)

| macOS | Windows | Action |
|---|---|---|
| `Cmd + Enter` | `Ctrl + Enter` | Start session / Capture screen & answer |
| `Cmd + Shift + Enter` | `Ctrl + Shift + Enter` | Queue multi-screen capture |
| `Cmd + Shift + L` | `Ctrl + Shift + L` | Capture MCQ & pulse answer on Caps Lock LED (Pro) |
| `Cmd + Shift + T` | `Ctrl + Shift + T` | Toggle full-screen Teleprompter |
| `Cmd + Alt + W` | `Ctrl + Alt + W` | Start / Pause / Resume Auto-Write (Pro) |
| `Cmd + Alt + D` | `Alt + D` | Cancel Auto-Write |
| `Cmd + Shift + M` | `Ctrl + M` | Toggle click-through mode |
| `Cmd + \` | `Ctrl + \` | Show / Hide window |
| `Option + Arrows` | `Ctrl + Arrows` | Move window |
| `Cmd + Shift + E` | `Ctrl + Shift + E` | Emergency Erase (wipe config & quit) |

---

## Development (Internal)

```bash
npm install
npm test
npm start
```

### Build Installers

```bash
npm run make
```

### macOS Permissions & Accessibility

1. Drag **`honest.app`** into **Applications** *(signed & Apple-notarized — opens directly without Gatekeeper warnings)*.
2. Grant **Screen Recording** once when prompted *(or click **Open Screen Recording Settings** in the app if needed)*.
3. Grant **Accessibility** in **System Settings → Privacy & Security** if using **Caps Lock LED signaling** or **Auto-Write** (Pro).

---

## License

Open-Source under the **MIT License**. See [LICENSE](./LICENSE), [Legal](https://beinghonest.here/legal.html), and [Terms of Use](https://beinghonest.here/terms.html).
