# Changelog

All notable changes, improvements, and fixes across every **HONEST** release (`v0.0.1` → `v1.6.2`).

### Release Comparison (`v1.6.0` → `v1.6.2`)

| Area | `v1.6.0` (Open Source) | `v1.6.1` | `v1.6.2` (Latest) |
|---|---|---|---|
| **Platforms** | macOS + Windows | macOS + Windows | **macOS + Windows + Linux (`x64 AppImage`)** |
| **Capture & OCR** | macOS Vision + Windows OCR | Same | **+ Linux Wayland/X11 capture fallbacks & `tesseract-ocr`** |
| **Auto-Update** | macOS DMG + Windows Setup | Icon-only + green check | **+ Linux AppImage in-place self-update** |
| **AI & Local AI** | BYOK + Local AI restored | Fixed Local AI + Profile-Adaptive Customization | **+ Linux `PATH` `llama-server` / `whisper-server` support** |

---

## [v1.6.2](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.6.2) — Full Linux Support (`AppImage`), Wayland/X11 Capture, `tesseract` OCR & Updater

- **Official Linux Release (`x64 AppImage`):** Added `ubuntu-latest` to the automated release matrix producing `honest-1.6.2-x64.AppImage`, plus `https://beinghonest.here/install-linux.sh` (installs to `~/.local/bin/honest` with a desktop entry) and Linux download/CLI support across `beinghonest.here`.
- **Linux Screen Capture (X11 & Wayland):** Added `enable-transparent-visuals` on Linux and automatic fallback from Electron `desktopCapturer` to `grim` (Wayland), `gnome-screenshot`, `spectacle`, `scrot`, `maim`, and ImageMagick `import`.
- **Linux Local OCR & Auto-Write:** Added `tesseract-ocr` support in `src/utils/ocr.js`, hardened `xdotool` typing with `--clearmodifiers --` in `src/utils/autoWriter.js`, and added `PATH` resolution for `llama-server` / `whisper-server` on Linux in `src/utils/native-ai-runtime.js`.
- **Linux In-App Auto-Updater:** Added `.AppImage` fallback asset resolution and automatic in-place AppImage replacement & relaunch (`process.env.APPIMAGE`) in `src/utils/updater.js`.

**Compare:** [`v1.6.1...v1.6.2`](https://github.com/dhairyajangir/honest-releases/compare/v1.6.1...v1.6.2)

## [v1.6.1](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.6.1) — Local AI Fix, Profile-Adaptive Customization, Privacy Hardening & UI Polish

- **Local AI Fixed End-to-End:** Restored the `llama-server` / `whisper-server` runtime download URL (`RELEASE_BASE_URL`) with SHA-256 verification, and made vision projectors (`mmproj`) optional with automatic on-device OCR fallback (`ocr.extractTextFromImages`) so both vision and text-only GGUF models work offline.
- **Redesigned Profile-Adaptive AI Customization (100% Local `0o600`):** Matched the Settings 2-column rail & palette in `AICustomizeView`, synced Home **Session Mode** directly with **Active Profile**, and added profile-specific controls + local `.txt`/`.md` document import:
  - **Job / Coding Interview:** Target Role, Experience Level / Coding Constraints, Preferred Coding Language, **My Resume / Background** (`Include in AI` toggle), and **STAR Method** tone.
  - **Exam / Versatile Master:** Subject / Course, Exam Answer Format (`Auto`, `MCQ + 1-Line Reason`, `Strict MCQ`, `Subjective`, `Numerical`), and **Study Notes / Formula Sheet**.
  - **Sales / Meeting / Presentation / Negotiation:** Product / Buyer / Playbook or Topic / Audience / Talking Points.
- **Privacy & Crash Resilience:** Disabled silent remote error telemetry (local `0o600` `errors.log` only), added Chromium `setPermissionRequestHandler` / `setPermissionCheckHandler` lockdown, tightened CSP (`object-src 'none'; frame-src 'none'`), added `8s` `screencapture` timeout, added automatic `render-process-gone` recovery, and added an **opt-in crash report dialog** + **Report Error & Logs** button in HelpView.
- **UI Polish:** Fixed the top-left GitHub icon click handler (`handleExternalLinkClick`), made the top-left update button icon-only with an animated green checkmark when already up to date, added the **App Updates** icon at the bottom of Settings, and removed duplicate App Updates from HelpView.

**Compare:** [`v1.6.0...v1.6.1`](https://github.com/dhairyajangir/honest-releases/compare/v1.6.0...v1.6.1)

## [v1.6.0](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.6.0) — Open-Source Release (MIT), BYOK & All AI Providers Restored

- **Open-Source (MIT License):** Switched repository visibility to public (`dhairyajangir/honest`), restored the **MIT License** in `LICENSE` and `package.json`, and removed all subscription plans, paywall checks, and license key gates (`src/utils/license.js` removed).
- **Bring Your Own Key (BYOK) & All AI Providers Restored:** Restored the full **Cloud / API** and **Local AI** engine switcher on Home, plus **Settings → API Keys** for Google Gemini (with multi-key rotation), Groq, OpenRouter, DeepSeek, xAI, and OpenAI alongside **App Updates**.
- **All Features Unlocked for Everyone:** Auto-Write, Caps Lock LED signaling, session memory, zero-click hover previews, sticky action defaults, one-click `Download Update`, and Apple-notarized macOS builds are all enabled out of the box.

**Compare:** [`v1.5.14...v1.6.0`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.14...v1.6.0)

## [v1.5.14](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.14) — Zero-Click Hover Preview, Sticky Action Defaults & Apple Notarization

- **Hover Preview Without Stealing Focus:** Hovering `Teleprompter`, `Shorter`, `Bullets`, or `Simpler` instantly previews that view inside the overlay without clicking or pulling OS focus away from active tests/editors, then reverts automatically on mouse leave. Hovering `Copy` copies without clicking, and holding hover on `Auto-Write` (`600ms`) types into the already-focused background window.
- **Click Sets Sticky Default:** Clicking any view button (`Teleprompter`, `Shorter`, `Bullets`, `Simpler`) locks it as your default response mode until toggled off.
- **Apple-Notarized & Stapled macOS Build:** `honest-1.5.14-arm64.dmg` is signed inside-out with `Developer ID Application: Dhairya Jangir (9PPPUAUX9V)` (hardened runtime + secure timestamp), notarized by Apple Notary Service, and stapled (`spctl`: `Notarized Developer ID`) so browser downloads open without Gatekeeper blocks. Automated CI notarization added to `forge.config.js` and `.github/workflows/release.yml`.

**Compare:** [`v1.5.13...v1.5.14`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.13...v1.5.14)

## [v1.5.13](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.13) — Full-Screen Silent Capture & Developer ID Signing

- **Full-Screen Capture Only:** Removed interactive cursor selection (`screencapture -i`); `Cmd+Enter` always captures the entire active display via `screencapture -x` cleanly.
- **Persistent macOS Permissions (`TeamIdentifier=9PPPUAUX9V`):** Signed the macOS app bundle with Apple `Developer ID Application` (and added optional `APPLE_CERT_BASE64` support to CI), eliminating ad-hoc `cdhash` mismatches.

**Compare:** [`v1.5.12...v1.5.13`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.12...v1.5.13)

## [v1.5.12](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.12) — Screen Recording Guidance, Interactive Capture Fallback & Website Fixes

- **macOS Screenshot Fallback & Settings Action:** If `kTCCServiceScreenCapture` is not yet granted on a fresh Mac, HONEST falls back cleanly to macOS interactive capture (`screencapture -i`), logs the underlying capture status via `reportError`, and surfaces an inline **Open Screen Recording Settings** button in the Assistant view instead of a generic failure.
- **Website & Docs Sync:** Restored the live ASCII wave background animation, preset typography (`Bricolage Grotesque`, `Instrument Serif`, `Geist`, `Geist Mono`), and closing-credits footer on `beinghonest.here`, with all docs aligned to `v1.5.12`.

**Compare:** [`v1.5.11...v1.5.12`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.11...v1.5.12)

## [v1.5.11](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.11) — Zero-Prompt Screenshot Mode, License-Gated DeepSeek & In-App Updater

- **No Screen/Audio Recording Prompts:** Removed `SystemAudioDump`, microphone/audio entitlements, `getDisplayMedia`, and `setDisplayMediaRequestHandler` completely — HONEST uses strictly on-demand screenshots.
- **DeepSeek Default & Zero BYOK:** Removed Cloud AI, Local AI, and all BYOK / API key settings & terminology; all AI answers route directly through HONEST's server DeepSeek backend.
- **Exam Assistant Default & License Gate:** Set `Exam Assistant` as the default session mode and enforced `HONEST-XXXX-XXXX-XXXX` license activation on startup and session launch.
- **One-Click App Updates:** Added an explicit **`Download Update`** button in the top-left corner and under **Settings → App Updates** & **Help** for in-place updates.

**Compare:** [`v1.5.10...v1.5.11`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.10...v1.5.11)

## [v1.5.10](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.10) — One-Shot Screenshot Capture, Security Hardening & Proprietary License

- **No Screen Recording prompts:** Removed `systemPreferences.getMediaAccessStatus('screen')` checks and `GetDisplayMedia` on macOS; `Cmd+Enter` captures one-shot screenshots directly via `/usr/sbin/screencapture`.
- **Security hardening:** Enabled Electron renderer `sandbox: true`, locked `preload.js` to explicit IPC channel allowlists, restricted `open-external` to `https:` / `http:` / `mailto:`, restricted updater downloads to trusted HTTPS hosts, set `0o600` / `0o700` local credential permissions, hardened Worker input validation & `no-store` headers, and added `docs/_headers` on Cloudflare Pages.
- **Proprietary commercial license:** Replaced MIT/`GPL-3.0` with a Proprietary Commercial Software License (`UNLICENSED`, `private: true`) in `LICENSE`, `package.json`, and `docs/legal.html`.

**Compare:** [`v1.5.9...v1.5.10`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.9...v1.5.10) · **Full (`v1.5.8...v1.5.10`):** [`v1.5.8...v1.5.10`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.8...v1.5.10)

## [v1.5.9](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.9) — Remove Embedded Provider API Keys & Fix Dodo Plan Resolution

- **No provider keys in the app:** Release builds no longer write `HONEST_*_API_KEY` into `src/config/globalKeys.js`. The client does not fall back to a baked-in key.
- **Strict Dodo plan resolution:** Billing Worker maps plans strictly from Dodo `product_id`, tracks `payment_links` in D1, avoids provisioning pending subscriptions, and retries lookup on `success.html`.
- **Proxy metering & release guard:** Worker refunds a use when DeepSeek fails/is unreachable, rejects bodies >512 KB, and CI fails if `app.asar` contains any live-looking API key.

**Compare:** [`v1.5.8...v1.5.9`](https://github.com/dhairyajangir/honest-releases/compare/v1.5.8...v1.5.9)

## [v1.5.8](https://github.com/dhairyajangir/honest-releases/releases/tag/v1.5.8) — Dodo Payments, Public Releases, Windows CLI & `HonestApp` Rebrand

- **Dodo Payments checkout & webhooks:** Migrated billing Worker and `docs/success.html` from Stripe to Dodo Payments (`4% + $0.40` base) with Standard Webhooks HMAC-SHA256 verification.
- **Public release hosting & updater fix:** Created public `dhairyajangir/honest-releases` and `https://beinghonest.here/latest.json` so in-app updates work while source stays private.
- **Windows CLI installer & rebrand:** Added `irm https://beinghonest.here/install.ps1 | iex`, enforced Starter vs. Pro feature gates (`Auto-Write`, `Caps Lock LED`, `Session memory`), and removed all `CheatingDaddy` references (`HonestApp` / `window.honest`).

### Multi-Category Progression (`v1.5.10` → `v0.0.2`)

| Version | Fastness | Cheaper | Responsiveness | Key Milestone |
|---|---|---|---|---|
| `v1.5.10` | `██████████` 10/10 | `██████████` 10/10 | `██████████` 10/10 | One-shot `screencapture` (no Screen Recording prompts), Electron `sandbox: true`, security hardening, Proprietary license |
| `v1.5.9` | `██████████` 10/10 | `██████████` 10/10 | `██████████` 10/10 | Zero bundled provider keys, `app.asar` secret guard, strict Dodo `product_id` plan resolution |
| `v1.5.8` | `██████████` 10/10 | `██████████` 10/10 | `██████████` 10/10 | Dodo Payments migration, `honest-releases` + `latest.json` updater, Windows `install.ps1`, `HonestApp` rebrand |
| `v1.5.7` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Initial paywall, monthly quota Worker/D1, License Key UI, & `beinghonest.here` launch |
| `v1.5.6` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Exam-mode zero-audio gating (`Cmd+Enter` screenshot-only workflow) |
| `v1.5.5` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Post-package `codesign --deep --strict` verification for macOS builds |
| `v1.5.4` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Removed macOS screen-sharing handler + macOS signing config |
| `v1.5.3` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | One-shot on-demand screenshots only (no continuous background screen capture) |
| `v1.5.2` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Circular update ring, top-aligned Teleprompter, opacity hotkeys, custom DMG & animated ASCII hero |
| `v1.5.1` | `██████████` 10/10 | `█████████░` 9/10 | `██████████` 10/10 | Portable Windows `.zip` + CI code-signing support |
| `v1.5.0` | `█████████░` 9/10 | `█████████░` 9/10 | `██████████` 10/10 | Minimalist UI redesign, hover opacity, `contextIsolation` |
| `v0.1.0` | `█████████░` 9/10 | `█████████░` 9/10 | `████████░░` 8/10 | Whisper-turbo / Gemini Flash STT + DeepSeek Exam routing |
| `v0.0.9` | `███████░░░` 7/10 | `████████░░` 8/10 | `███████░░░` 7/10 | Right-to-left Teleprompter + Session Memory |
| `v0.0.5` | `██████░░░░` 6/10 | `███████░░░` 7/10 | `█████░░░░░` 5/10 | Zero-setup global keys + Windows OCR |
| `v0.0.2` | `████░░░░░░` 4/10 | `█████░░░░░` 5/10 | `████░░░░░░` 4/10 | One-click in-app auto-updater |

### Version Progression Chart (`v0.0.2` → `v1.5.10`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': 'transparent', 'xyChart': {'backgroundColor': 'transparent', 'titleColor': '#f5f5f5', 'xAxisLabelColor': '#a1a1aa', 'yAxisLabelColor': '#a1a1aa', 'xAxisTitleColor': '#a1a1aa', 'yAxisTitleColor': '#a1a1aa', 'xAxisTickColor': '#52525b', 'yAxisTickColor': '#52525b', 'xAxisLineColor': '#3f3f46', 'yAxisLineColor': '#3f3f46', 'plotColorPalette': '#f5f5f5, #e5ded1, #71717a'}}}}%%
xychart-beta
  title "HONEST Version Progression (Score / 10)"
  x-axis ["v0.0.2", "v0.0.5", "v0.0.9", "v0.1.0", "v1.5.0", "v1.5.3", "v1.5.6", "v1.5.7", "v1.5.8", "v1.5.9", "v1.5.10"]
  y-axis "Score (0-10)" 0 --> 10
  line [4.0, 5.8, 7.0, 8.4, 8.9, 9.2, 9.4, 9.5, 9.6, 9.7, 9.9]
  line [5.0, 6.5, 7.5, 8.5, 8.8, 9.0, 9.1, 9.3, 9.6, 9.8, 9.9]
  line [3.5, 4.5, 5.5, 6.5, 7.8, 8.5, 8.8, 9.0, 9.2, 9.6, 9.9]
```

> Lines (top to bottom at `v1.5.10`): **Responsiveness & Speed**, **Cost Efficiency**, **Security & Reliability**.

---

## [v1.5.7](https://github.com/dhairyajangir/honest/releases/tag/v1.5.7) — Stripe Paywall, Monthly Quotas & `beinghonest.here` Launch

| Category | `v1.5.6` | `v1.5.7` |
|---|---|---|
| **Fastness** | Local key / BYOK setup required before starting | **License Key unlock + bundled AI proxy** (`api.beinghonest.here`) with zero API keys stored in the client |
| **Cheaper** | Open-source GitHub Pages site | **Cloudflare Pages (`beinghonest.here`) + Workers/D1 billing** with Starter (\$9/mo · 150 req), Pro (\$24/mo · 1,000 req), & Special/Enterprise plans |
| **Responsiveness** | GitHub-hosted site & personal tap links | **Custom domain `beinghonest.here`**, Open Graph preview card, `install.sh` one-liner, and strengthened Privacy/Terms/EULA |
| **Verification** | `85 / 85` tests passing | `88 / 88` tests passing |

---

## [v1.5.6](https://github.com/dhairyajangir/honest/releases/tag/v1.5.6) — Exam-Mode Zero-Audio Gating

| Category | `v1.5.5` | `v1.5.6` |
|---|---|---|
| **Fastness** | `SystemAudioDump` could still start outside interview mode if `liveAudioEnabled` was set | **Exam & non-interview modes skip all audio capture** (`shouldCaptureAudio` gated to `interview` only) |
| **Cheaper** | Same **$0/low-cost** routing | Same **$0/low-cost** routing |
| **Responsiveness** | Exam empty state showed `Listening...` | Shows **`Ready (...) — press Cmd+Enter to capture screenshot & answer`** |
| **Verification** | `85 / 85` tests passing | `85 / 85` tests passing |

---

## [v1.5.4](https://github.com/dhairyajangir/honest/releases/tag/v1.5.4) — Screen-Sharing Removal & macOS App Signature Fix

| Category | `v1.5.3` | `v1.5.4` |
|---|---|---|
| **Fastness** | Same instant `Cmd+Enter` one-shot screenshot pipeline | Same instant one-shot pipeline with **no `setDisplayMediaRequestHandler` on macOS** |
| **Cheaper** | Same **$0/low-cost** routing | Same **$0/low-cost** routing |
| **Responsiveness** | `FusesPlugin` without `osxSign` caused `"honest is damaged"` on other Macs | **Added `osxSign` + `entitlements.plist`** in `forge.config.js` so app bundle signatures remain valid across Macs |
| **Verification** | `85 / 85` tests passing | `85 / 85` tests passing |

---

## [v1.5.3](https://github.com/dhairyajangir/honest/releases/tag/v1.5.3) — One-Shot On-Demand Screenshots Only

| Category | `v1.5.2` | `v1.5.3` |
|---|---|---|
| **Fastness** | Opened a background `getDisplayMedia` screen stream during audio sessions | **Zero background screen capture** — `Cmd+Enter` (`Ctrl+Enter`) takes a single instant native screenshot on demand |
| **Cheaper** | Same **$0/low-cost** DeepSeek, Groq & Gemini routing | Same **$0/low-cost** routing with zero wasted video frame capture |
| **Responsiveness** | Triggered macOS screen-capture indicator on launch / session start | **No continuous screen watching**; `Cmd+Enter` captures & solves on demand, `Cmd+\` (`Ctrl+\`) hides/shows the overlay |
| **Verification** | `85 / 85` tests passing | `85 / 85` tests passing |

---

## [v1.5.2](https://github.com/dhairyajangir/honest/releases/tag/v1.5.2) — Top-Aligned Teleprompter, Circular Update Ring, Opacity Shortcuts & Custom DMG

| Category | `v1.5.1` | `v1.5.2` |
|---|---|---|
| **Fastness** | Manual opacity adjustment via hover slider or Settings | **Global Opacity Shortcuts** (`Cmd+Shift+=` / `Cmd+Shift+-` or `Ctrl+Shift+=` / `Ctrl+Shift+-`) for instant `±10%` adjustment |
| **Cheaper** | Same $0/low-cost DeepSeek, Groq & Gemini routing | Same **$0/low-cost** routing + dependency-free animated ASCII canvas on website |
| **Responsiveness** | Middle-screen Teleprompter + text update percentage + duplicate red button | **Top-aligned Teleprompter** near camera, **SVG circular update progress ring**, single clean update icon, **Retina `@2x` dot-matrix DMG installer**, and **Bricolage Grotesque + Instrument Serif Italic** hero |
| **Verification** | `85 / 85` tests passing | `85 / 85` tests passing |

---

## [v1.5.1](https://github.com/dhairyajangir/honest/releases/tag/v1.5.1) — Portable Windows ZIP & Release Code-Signing Support

| Attribute | `v1.5.0` | `v1.5.1` |
|---|---|---|
| **Windows Distribution** | `Setup.exe` (Squirrel installer) only | `Setup.exe` **+ Portable `honest-win32-x64-1.5.1.zip`** |
| **macOS Distribution** | `honest-1.5.0-arm64.dmg` | `honest-1.5.1-arm64.dmg` |
| **Squirrel Failure Fallback** | None | Extract `.zip` and launch `honest.exe` directly |
| **CI Code Signing** | Unsigned only | Conditional Windows Authenticode signing (`WINDOWS_CERT_BASE64`) |
| **Unit Tests** | `85 / 85` passing | `85 / 85` passing |

---

## [v1.5.0](https://github.com/dhairyajangir/honest/releases/tag/v1.5.0) — Minimal UI Redesign, Electron Security Hardening & Top-Bar Controls

| Attribute | `v0.1.0` | `v1.5.0` |
|---|---|---|
| **Settings Layout** | Single long vertical scroll | **8-tab Sidebar Rail** + aligned sliders & live previews |
| **Home Launchpad** | Stacked `<details>` accordions + icon | **Centered Launchpad** + theme-adaptive `HONEST.` wordmark + segmented engine |
| **API Keys & Caps Lock LED** | Buried on Home | Dedicated **Settings → API Keys** & **Caps Lock LED** tabs |
| **Top-Bar Controls** | Traffic lights + text pills | **Quit / GitHub / Conditional Update** (left) + **Theme/Opacity (`0–100%`) / Auto-size / Hide** (right) |
| **Teleprompter Controls** | Play/Pause + Replay | **Pause-on-hover**, `Space` / `[` / `]` hotkeys, speed pill, follow-up chips |
| **Electron Security** | `nodeIntegration: true`, `contextIsolation: false` | **`contextIsolation: true`**, `nodeIntegration: false`, `src/preload.js` bridge |
| **CI Automation** | Release workflow only | Added `.github/workflows/ci.yml` (`npm test` on PR/push) |

---

## [v0.1.0](https://github.com/dhairyajangir/honest/releases/tag/v0.1.0) — Full-Stage Teleprompter, Real-Time Whisper/Gemini STT & Routing Fixes

| Attribute | `v0.0.9` | `v0.1.0` |
|---|---|---|
| **Teleprompter View** | Top-only strip | **Full-stage, theme-aware Teleprompter** |
| **Teleprompter Settings** | Inline panel controls | **Settings → Teleprompter** + `Cmd+Shift+T` / `Ctrl+Shift+T` |
| **Real-Time STT** | Gemini Live WebSocket only | **Groq `whisper-large-v3-turbo` + Gemini `gemini-flash-latest`** REST VAD |
| **Session Mode Launch** | Deep in settings | **Home Session Mode** selector + `Cmd+Enter` from any tab |
| **Exam Assistant Routing** | Generic fallback | **`shouldPreferDeepSeek()`** defaults Exam to DeepSeek |
| **macOS Audio Capture** | Could fail with `EACCES` | `chmod +x` + `fs.chmodSync` + `.on('error')` guard |
| **Groq Fallbacks** | `qwen/qwen3.6-27b` (`404`) | `llama-3.3-70b-versatile` + local Vision OCR fallback |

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
