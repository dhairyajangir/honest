<p align="center">
  <img src="docs/assets/logo.svg" alt="HONEST." width="460" />
</p>

> **H**aving **O**utside **N**eural **E**xpertise **S**eems **T**otally-fair

**Website:** https://beinghonest.here  
**Support & Enterprise:** hello@beinghonest.here

## Download (`v1.5.12`)

- **macOS Terminal Installer:**
  ```bash
  curl -fsSL https://beinghonest.here/install.sh | sh
  ```
- **Windows PowerShell Installer:**
  ```powershell
  irm https://beinghonest.here/install.ps1 | iex
  ```
- **macOS (Apple Silicon):** [honest-1.5.11-arm64.dmg](https://github.com/dhairyajangir/honest-releases/releases/download/v1.5.12/honest-1.5.12-arm64.dmg)
- **Windows (x64 Installer):** [honest-1.5.12.Setup.exe](https://github.com/dhairyajangir/honest-releases/releases/download/v1.5.12/honest-1.5.12.Setup.exe)
- **Public Releases:** https://github.com/dhairyajangir/honest-releases/releases
- **Changelog (`v0.0.1` → `v1.5.12`):** [CHANGELOG.md](./CHANGELOG.md)

## Plans & Access

HONEST is commercial desktop software powered by HONEST's license-gated DeepSeek proxy (`https://api.beinghonest.here`) and Dodo Payments (with zero BYOK / API key configuration needed — enter your license key on first launch to unlock sessions, defaulting to **Exam Assistant**):

- **Starter (`$9/mo`, 150 requests/mo):** One-shot `Cmd+Enter` capture & solve, top-aligned stealth Teleprompter, bundled DeepSeek AI with zero API setup.
- **Pro (`$24/mo`, 1,000 requests/mo):** Everything in Starter, plus priority reasoning models, Auto-Write, Caps Lock LED signaling, and session memory.
- **Special / Enterprise (`Custom`):** Custom monthly caps, team seats, and feature requests via `hello@beinghonest.here`.

## Features

- **Screenshot-Only Mode (Zero Recording Prompts)**: No continuous capture, no microphone/audio capture (`SystemAudioDump` removed), and no macOS Screen Sharing permission prompts — HONEST takes one screenshot strictly when you press `Cmd + Enter` (`Ctrl + Enter`).
- **Exam Assistant Default & License Activation**: Prompts for your `HONEST-XXXX-XXXX-XXXX` license key on launch, routes exclusively via HONEST's DeepSeek backend, and defaults to **Exam Assistant**.
- **One-Click In-App Auto-Updater (`Download Update`)**: Check and install the latest release directly from the top-left **Download Update** button or **Settings → App Updates** via `https://beinghonest.here/latest.json`.
- **Real-Time Fixed-Angle Teleprompter**: Scrolls answers **right-to-left (`←`)** in a top-aligned ticker window with Play/Pause, Speed (`0.75x`–`2.5x`), and Replay — keeping your gaze locked on one angle.
- **Built-in Cross-Platform Vision OCR**: Extracts screen text natively via **macOS Vision** (`ocr-darwin`) and **Windows OCR** (`Windows.Media.Ocr`) on demand.
- **Borderless Stealth Overlay**: Clean, low-contrast floating window hidden from the Dock, `Cmd+Tab`, Mission Control, and screen sharing, with OS-level renderer sandboxing.
- **Caps Lock LED Signaling (Pro · macOS & Windows)**: Pulses MCQ answers directly on your keyboard's Caps Lock LED (`A=1`, `B=2`, `C=3`, `D=4`, `E=5`, `5` long pulses on error) and restores the initial state.
- **Focus-Safe Auto-Write (Pro · macOS & Windows)**: Types answers into the active field and **automatically pauses** if the cursor, focused field, mouse click, or active window changes.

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

### macOS Gatekeeper & Accessibility

1. Drag **`honest.app`** into **Applications**.
2. If macOS Gatekeeper warns on an unsigned build, open **System Settings → Privacy & Security** and click **Open Anyway** *(or run `xattr -cr /Applications/honest.app` in Terminal)*.
3. Grant **Accessibility** in **System Settings → Privacy & Security** if using **Caps Lock LED signaling** or **Auto-Write** (Pro).

---

## License

Proprietary Commercial Software — All Rights Reserved. See [LICENSE](./LICENSE), [Legal & EULA](https://beinghonest.here/legal.html), and [Terms of Use](https://beinghonest.here/terms.html).
