# HONEST Version Progression (`v0.0.2` → `v1.6.2`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': 'transparent', 'xyChart': {'backgroundColor': 'transparent', 'titleColor': '#f5f5f5', 'xAxisLabelColor': '#a1a1aa', 'yAxisLabelColor': '#a1a1aa', 'xAxisTitleColor': '#a1a1aa', 'yAxisTitleColor': '#a1a1aa', 'xAxisTickColor': '#52525b', 'yAxisTickColor': '#52525b', 'xAxisLineColor': '#3f3f46', 'yAxisLineColor': '#3f3f46', 'plotColorPalette': '#f5f5f5, #e5ded1, #71717a'}}}}%%
xychart-beta
  title "HONEST Version Progression (Score / 10)"
  x-axis ["v0.0.2", "v0.0.5", "v0.1.0", "v1.5.0", "v1.5.6", "v1.5.10", "v1.5.11", "v1.5.14", "v1.6.0", "v1.6.1", "v1.6.2"]
  y-axis "Score (0-10)" 0 --> 10
  line [4.0, 5.8, 8.4, 8.9, 9.4, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
  line [5.0, 6.5, 8.5, 8.8, 9.1, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
  line [3.5, 4.5, 6.5, 7.8, 8.8, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
```

> Lines (top to bottom at `v1.6.2`): **Responsiveness & Speed**, **Cost Efficiency**, **Security & Reliability**.

## Release Comparison (`v1.6.0` → `v1.6.2`)

| Area | `v1.6.0` | `v1.6.1` | `v1.6.2` (Latest) |
|---|---|---|---|
| **Platforms** | macOS + Windows | macOS + Windows | **macOS + Windows + Linux (`x64 AppImage`)** |
| **Capture & OCR** | macOS Vision + Windows OCR | Same | **+ Linux Wayland/X11 capture fallbacks & `tesseract-ocr`** |
| **Customization & AI** | BYOK + Local AI restored | Profile-adaptive UI + Local AI fix | **+ Linux `PATH` `llama-server` / `whisper-server` support** |
| **Updates & Privacy** | Sandbox + `0o600` storage | Zero telemetry, opt-in crash popup | **+ Linux AppImage in-place self-update** |
