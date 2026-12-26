<p align="center">
  <img src="docs/assets/logo.svg" alt="HONEST." width="420" />
</p>

<p align="center">
  <strong>H</strong>aving <strong>O</strong>utside <strong>N</strong>eural <strong>E</strong>xpertise <strong>S</strong>eems <strong>T</strong>otally-fair
</p>

<p align="center">
  <a href="https://beinghonest.here">Website</a> &middot;
  <a href="https://github.com/dhairyajangir/honest-releases/releases/latest">Releases</a> &middot;
  <a href="./CHANGELOG.md">Changelog</a> &middot;
  <a href="./docs-notes/version-progression.md">Progression</a> &middot;
  <a href="./LICENSE">MIT License</a> &middot;
  <a href="https://github.com/dhairyajangir/honest/issues">Issues</a> &middot;
  <a href="./SECURITY.md">Security</a>
</p>

---

## Install (`v1.6.2` · Free & Open Source)

| Platform | Direct Installer | CLI / Package Manager |
|---|---|---|
| **macOS** *(Apple Silicon, Signed & Notarized)* | [`honest-1.6.2-arm64.dmg`](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-arm64.dmg) | `brew install --cask dhairyajangir/tap/honest`<br>`curl -fsSL https://beinghonest.here/install.sh \| sh` |
| **Windows** *(x64)* | [`honest-1.6.2.Setup.exe`](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2.Setup.exe) | `irm https://beinghonest.here/install.ps1 \| iex` |
| **Linux** *(x64 AppImage)* | [`honest-1.6.2-x64.AppImage`](https://github.com/dhairyajangir/honest-releases/releases/download/v1.6.2/honest-1.6.2-x64.AppImage) | `curl -fsSL https://beinghonest.here/install-linux.sh \| sh` |

---

## AI Engines (BYOK + Offline Local AI)

HONEST has **no subscriptions, no paywalls, and no license keys**. Configure keys or offline models in **Settings → API Keys**:

| Mode | Supported Providers / Runtimes |
|---|---|
| **Cloud / API (BYOK)** | Google Gemini *(multi-key rotation)*, Groq, OpenRouter, DeepSeek, xAI, OpenAI |
| **Local AI (Offline)** | `llama-server` GGUF models *(optional `mmproj` + on-device OCR fallback)* & Whisper |

---

## Features

| Feature | What It Does | Platforms |
|---|---|---|
| **On-Demand Capture** | Silent full-display screenshot only when you press `Cmd/Ctrl + Enter` — zero background screen or audio recording | macOS, Windows, Linux |
| **Zero-Click Hover Preview** | Hover `Teleprompter`, `Shorter`, `Bullets`, `Simpler`, `Copy`, or `Auto-Write` (`600ms`) without stealing OS focus; click to lock sticky defaults | macOS, Windows, Linux |
| **Profile-Adaptive Customization** | Synced with Home **Session Mode** (`0o600` local storage): attach Resume + STAR for interviews, Study Notes for exams, or Playbooks for sales/meetings | macOS, Windows, Linux |
| **Fixed-Angle Teleprompter** | Scrolls answers right-to-left (`←`) in a top-aligned ticker with Play/Pause, Speed (`0.75x`–`2.5x`), and Replay | macOS, Windows, Linux |
| **Built-in Vision OCR** | On-device screen text extraction via Apple Vision (`ocr-darwin`), `Windows.Media.Ocr`, and `tesseract-ocr` | macOS, Windows, Linux |
| **Stealth Overlay** | Frameless, low-contrast window hidden from Dock, `Cmd+Tab`, Mission Control, and screen sharing, with sandboxed renderer & strict CSP | macOS, Windows, Linux |
| **Focus-Safe Auto-Write** | Types answers into the active editor and auto-pauses if focus, cursor, or mouse position changes | macOS, Windows, Linux *(X11)* |
| **Caps Lock LED Signaling** | Pulses MCQ answers directly on your Caps Lock LED (`A=1`…`E=5`, `5` long pulses on error) and restores initial state | macOS, Windows |
| **Privacy & Crash Protection** | Zero background telemetry, local `0o600` `errors.log`, opt-in crash report popup, `render-process-gone` self-heal | macOS, Windows, Linux |
| **One-Click Auto-Updater** | Top-left icon-only update button (green checkmark when up to date) + **Settings → App Updates** | macOS, Windows, Linux |

---

## Shortcuts

| macOS | Windows / Linux | Action |
|---|---|---|
| `Cmd + Enter` | `Ctrl + Enter` | Start session / Capture screen & answer |
| `Cmd + Shift + Enter` | `Ctrl + Shift + Enter` | Queue multi-screen capture |
| `Cmd + Shift + L` | `Ctrl + Shift + L` | Capture MCQ & pulse answer on Caps Lock LED |
| `Cmd + Shift + T` | `Ctrl + Shift + T` | Toggle Teleprompter |
| `Cmd + Alt + W` | `Ctrl + Alt + W` | Start / Pause / Resume Auto-Write |
| `Cmd + Alt + D` | `Alt + D` | Cancel Auto-Write |
| `Cmd + Shift + M` | `Ctrl + M` | Toggle click-through mode |
| `Cmd + \` | `Ctrl + \` | Show / Hide window |
| `Option + Arrows` | `Ctrl + Arrows` | Move window |
| `Cmd + Shift + E` | `Ctrl + Shift + E` | Emergency Erase (wipe config & quit) |

---

## Development

```bash
npm install
npm test        # Run unit tests
npm start       # Launch locally
npm run make    # Build platform installer
```

Bugs and questions: [GitHub Issues](https://github.com/dhairyajangir/honest/issues). Security reports: [Private Vulnerability Reporting](https://github.com/dhairyajangir/honest/security/advisories/new). See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).

<details>
<summary>macOS Permissions & Linux Dependencies</summary>

- **macOS:** Drag `honest.app` to **Applications** (signed & Apple-notarized). Grant **Screen Recording** when prompted, and **Accessibility** in System Settings for **Caps Lock LED** / **Auto-Write**.
- **Linux:** For local OCR install `tesseract-ocr`; for Auto-Write on X11 install `xdotool`; on Wayland ensure `grim` (or `gnome-screenshot` / `spectacle`) or the Screen Sharing portal is available.

</details>

---

## License

Open-Source under the **MIT License**. See [LICENSE](./LICENSE), [Legal](https://beinghonest.here/legal.html), and [Terms of Use](https://beinghonest.here/terms.html).
