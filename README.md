<p align="center">
  <img src="docs/assets/logo.svg" alt="HONEST." width="460" />
</p>



> **H**aving **O**utside **N**eural **E**xpertise **S**eems **T**otally-fair 

**Website:** https://beinghonest.here

## Download (`v1.5.7`)

- **macOS Terminal Installer:**
  ```bash
  curl -fsSL https://beinghonest.here/install.sh | sh
  ```
- **macOS (Apple Silicon):** [honest-1.5.7-arm64.dmg](https://github.com/dhairyajangir/honest/releases/download/v1.5.7/honest-1.5.7-arm64.dmg)
- **Windows (x64 Installer):** [honest-1.5.7.Setup.exe](https://github.com/dhairyajangir/honest/releases/download/v1.5.7/honest-1.5.7.Setup.exe)
- **Latest Release:** https://github.com/dhairyajangir/honest/releases/latest
- **All Releases:** https://github.com/dhairyajangir/honest/releases
- **Changelog (`v0.0.1` → `v1.5.7`):** [CHANGELOG.md](./CHANGELOG.md)

## Features

- **Real-Time Fixed-Angle Teleprompter (Interview Mode)**: Scrolls spoken answers **right-to-left (`←`)** in a fixed-position ticker window with live interviewer transcription, Play/Pause, Speed (`0.75x`–`2.5x`), and Replay — keeping your gaze locked on one angle.
- **Adaptive Session Memory**: Persists interview & session Q&A history and feeds recurring domain topics and context into future sessions so answers improve with every use.

- **Borderless Stealth Overlay**: Clean, low-contrast floating window hidden from the Dock, `Cmd+Tab`, Mission Control, and screen sharing.
- **Zero-Setup + Optional BYOK**: Ready to use out-of-the-box, with **Settings → API Keys** to add your own **DeepSeek**, **Gemini**, **Groq**, **OpenRouter**, or **xAI** keys, plus offline **Local AI** (`llama.cpp` + `whisper.cpp`).
- **One-Shot On-Demand Screenshots**: No continuous background screen capture — HONEST only captures a single screenshot when you press `Cmd + Enter` (`Ctrl + Enter`) to think and answer.
- **Built-in Cross-Platform Vision OCR**: Extracts screen text natively via **macOS Vision** (`ocr-darwin`) and **Windows OCR** (`Windows.Media.Ocr`) on demand.
- **Caps Lock LED Signaling (macOS & Windows)**: Pulses MCQ answers directly on your keyboard's Caps Lock LED (`A=1`, `B=2`, `C=3`, `D=4`, `E=5`, `5` long pulses on error) and restores the initial Caps Lock state.
- **Focus-Safe Auto-Write (macOS & Windows)**: Types answers into the active field and **automatically pauses** if the cursor, focused field, mouse click, or active window changes.
- **One-Click In-App Auto-Updater**: Downloads, installs, and relaunches new versions directly inside the app on both macOS and Windows.

---

## Shortcuts (macOS / Windows)

| macOS | Windows | Action |
|---|---|---|
| `Cmd + Enter` | `Ctrl + Enter` | Start session / Capture screen & answer |
| `Cmd + Shift + Enter` | `Ctrl + Shift + Enter` | Queue multi-screen capture |
| `Cmd + Shift + L` | `Ctrl + Shift + L` | Capture MCQ & pulse answer on Caps Lock LED |
| `Cmd + Shift + T` | `Ctrl + Shift + T` | Toggle full-screen Teleprompter |
| `Cmd + Alt + W` | `Ctrl + Alt + W` | Start / Pause / Resume Auto-Write |
| `Cmd + Alt + D` | `Alt + D` | Cancel Auto-Write |
| `Cmd + Shift + M` | `Ctrl + M` | Toggle click-through mode |
| `Cmd + \` | `Ctrl + \` | Show / Hide window |
| `Option + Arrows` | `Ctrl + Arrows` | Move window |
| `Cmd + Shift + E` | `Ctrl + Shift + E` | Emergency Erase (wipe config & quit) |

---

## Quick Start (Source)

```bash
git clone https://github.com/dhairyajangir/honest.git
cd honest
npm install
npm test
npm start
```

### Build `.dmg` Installer

```bash
npm run make
```

### macOS Permissions & Gatekeeper

1. Drag **`honest.app`** into **Applications**.
2. If macOS Gatekeeper warns on an unsigned build, open **System Settings → Privacy & Security** and click **Open Anyway** *(or run `xattr -cr /Applications/honest.app` in Terminal)*.

Grant permissions in **System Settings → Privacy & Security**:
- **Screen & System Audio Recording** — required for screen capture.
- **Accessibility** — required for Caps Lock LED signaling and Auto-Write.

---

## License

See [LICENSE](./LICENSE).
