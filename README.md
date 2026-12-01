<p align="center">
  <img src="docs/assets/logo.svg" alt="HONEST." width="460" />
</p>



> **H**aving **O**utside **N**eural **E**xpertise **S**eems **T**otally-fair — A minimal, borderless AI assistant for macOS and Windows.

**Website:** https://dhairyajangir.github.io/honest/

## Download (`v0.0.1`)

- **macOS (Apple Silicon):** [HONEST-0.0.1-arm64.dmg](https://github.com/dhairyajangir/honest/releases/download/v0.0.1/HONEST-0.0.1-arm64.dmg)
- **Windows (x64 Installer):** [honest-0.0.1.Setup.exe](https://github.com/dhairyajangir/honest/releases/download/v0.0.1/honest-0.0.1.Setup.exe)
- **All Releases:** https://github.com/dhairyajangir/honest/releases

## Features

- **Borderless Stealth Overlay**: Clean, low-contrast floating window hidden from the Dock, `Cmd+Tab`, Mission Control, and screen sharing.
- **Multi-Provider Support (BYOK + Local AI)**:
  - **DeepSeek** (`deepseek-flash` default, `deepseek-chat`, `deepseek-reasoner`) with masked key storage and optional local macOS Vision OCR fallback.
  - **Gemini**, **Groq**, **OpenRouter**, **xAI**, and offline **Local AI** (`llama.cpp` + `whisper.cpp`).
- **macOS Caps Lock LED Signaling**: Pulses MCQ answers directly on your keyboard's Caps Lock LED (`A=1`, `B=2`, `C=3`, `D=4`, `5` long pulses on failure) and restores the initial Caps Lock state.
- **Focus-Safe Auto-Write**: Types answers into the active field and **automatically pauses** if the cursor, focused field, mouse click, or active window changes — never typing into the wrong place until you resume.

---

## Shortcuts (macOS / Windows)

| macOS | Windows | Action |
|---|---|---|
| `Cmd + Enter` | `Ctrl + Enter` | Start session / Capture screen & answer |
| `Cmd + Shift + Enter` | `Ctrl + Shift + Enter` | Queue multi-screen capture |
| `Cmd + Shift + L` | `Ctrl + Shift + L` | Capture MCQ & pulse answer on Caps Lock LED |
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

Because **HONEST** is free, open-source, and not notarized with a paid Apple Developer ID certificate, macOS Gatekeeper will show *"Apple could not verify HONEST"* on first launch:

1. Drag **HONEST.app** into **Applications** and try opening it once (click **Done**).
2. Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to `"HONEST" was blocked`.
   *(Or run `xattr -dr com.apple.quarantine /Applications/HONEST.app` in Terminal.)*

Grant permissions in **System Settings → Privacy & Security** when prompted:
- **Screen Recording** — required for screen capture.
- **Accessibility** — required for Caps Lock LED signaling and Auto-Write.

---

## License

See [LICENSE](./LICENSE).
