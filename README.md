<p align="center">
  <img src="docs/assets/logo.png" alt="HONEST." width="420" />
</p>

# HONEST (`v0.0.1`)

> **H**aving **O**utside **N**eural **E**xpertise **S**eems **T**otally-fair — A minimal, borderless AI assistant for macOS.

## Features

- **Borderless Stealth Overlay**: Clean, low-contrast floating window hidden from the Dock, `Cmd+Tab`, Mission Control, and screen sharing.
- **Multi-Provider Support (BYOK + Local AI)**:
  - **DeepSeek** (`deepseek-flash` default, `deepseek-chat`, `deepseek-reasoner`) with masked key storage and optional local macOS Vision OCR fallback.
  - **Gemini**, **Groq**, **OpenRouter**, **xAI**, and offline **Local AI** (`llama.cpp` + `whisper.cpp`).
- **macOS Caps Lock LED Signaling**: Pulses MCQ answers directly on your keyboard's Caps Lock LED (`A=1`, `B=2`, `C=3`, `D=4`, `5` long pulses on failure) and restores the initial Caps Lock state.
- **Focus-Safe Auto-Write**: Types answers into the active field and **automatically pauses** if the cursor, focused field, mouse click, or active window changes — never typing into the wrong place until you resume.

---

## macOS Shortcuts

| Shortcut | Action |
|---|---|
| `Cmd + Enter` | Start session / Capture screen & answer |
| `Cmd + Shift + Enter` | Queue multi-screen capture |
| `Cmd + Shift + L` | Capture MCQ & pulse answer on Caps Lock LED |
| `Cmd + Alt + W` | Start / Pause / Resume Auto-Write |
| `Cmd + Alt + D` | Cancel Auto-Write |
| `Cmd + Shift + M` | Toggle click-through mode |
| `Cmd + \` | Show / Hide window |
| `Option + Arrows` | Move window |
| `Cmd + Shift + E` | Emergency Erase (wipe config & quit) |

---

## Quick Start (macOS)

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

### macOS Permissions

Grant permissions in **System Settings → Privacy & Security** when prompted:
- **Screen Recording** — required for screen capture.
- **Accessibility** — required for Caps Lock LED signaling and Auto-Write.

---

## License

See [LICENSE](./LICENSE).
