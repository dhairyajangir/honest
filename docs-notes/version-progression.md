# HONEST Version Progression (`v0.0.2` → `v1.5.11`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': 'transparent', 'xyChart': {'backgroundColor': 'transparent', 'titleColor': '#f5f5f5', 'xAxisLabelColor': '#a1a1aa', 'yAxisLabelColor': '#a1a1aa', 'xAxisTitleColor': '#a1a1aa', 'yAxisTitleColor': '#a1a1aa', 'xAxisTickColor': '#52525b', 'yAxisTickColor': '#52525b', 'xAxisLineColor': '#3f3f46', 'yAxisLineColor': '#3f3f46', 'plotColorPalette': '#f5f5f5, #e5ded1, #71717a'}}}}%%
xychart-beta
  title "HONEST Version Progression (Score / 10)"
  x-axis ["v0.0.2", "v0.0.5", "v0.0.9", "v0.1.0", "v1.5.0", "v1.5.3", "v1.5.6", "v1.5.7", "v1.5.8", "v1.5.9", "v1.5.10", "v1.5.11"]
  y-axis "Score (0-10)" 0 --> 10
  line [4.0, 5.8, 7.0, 8.4, 8.9, 9.2, 9.4, 9.5, 9.6, 9.7, 9.9, 10.0]
  line [5.0, 6.5, 7.5, 8.5, 8.8, 9.0, 9.1, 9.3, 9.6, 9.8, 9.9, 10.0]
  line [3.5, 4.5, 5.5, 6.5, 7.8, 8.5, 8.8, 9.0, 9.2, 9.6, 9.9, 10.0]
```

> Lines (top to bottom at `v1.5.11`): **Responsiveness & Speed**, **Cost Efficiency**, **Security & Reliability**.

## Release Comparison (`v1.5.9` → `v1.5.11`)

| Area | `v1.5.9` | `v1.5.10` | `v1.5.11` (Latest) |
|---|---|---|---|
| **AI Routing & Keys** | Zero embedded keys; BYOK + optional proxy | Same as `v1.5.9` | **Server-bundled DeepSeek only** — zero BYOK, Cloud, or Local AI menus |
| **License & Activation** | Optional license check in Settings/Home | Same as `v1.5.10` | **Mandatory license gate on first launch** (`HONEST-XXXX-XXXX-XXXX`) |
| **Capture & Permissions** | `desktopCapturer` fallback | One-shot `/usr/sbin/screencapture` on macOS | **Screenshot-only everywhere** — removed `SystemAudioDump`, audio entitlements & display-media picker |
| **Default Mode & Updater** | `Job Interview` default, icon-only updater | HTTPS allowlist updater | **`Exam Assistant` default** + visible top-left **`Download Update`** + Settings **App Updates** |
