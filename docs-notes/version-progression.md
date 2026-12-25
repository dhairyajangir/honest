# HONEST Version Progression (`v0.0.2` → `v1.6.1`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'background': 'transparent', 'xyChart': {'backgroundColor': 'transparent', 'titleColor': '#f5f5f5', 'xAxisLabelColor': '#a1a1aa', 'yAxisLabelColor': '#a1a1aa', 'xAxisTitleColor': '#a1a1aa', 'yAxisTitleColor': '#a1a1aa', 'xAxisTickColor': '#52525b', 'yAxisTickColor': '#52525b', 'xAxisLineColor': '#3f3f46', 'yAxisLineColor': '#3f3f46', 'plotColorPalette': '#f5f5f5, #e5ded1, #71717a'}}}}%%
xychart-beta
  title "HONEST Version Progression (Score / 10)"
  x-axis ["v0.0.2", "v0.0.5", "v0.1.0", "v1.5.0", "v1.5.6", "v1.5.10", "v1.5.11", "v1.5.13", "v1.5.14", "v1.6.0", "v1.6.1"]
  y-axis "Score (0-10)" 0 --> 10
  line [4.0, 5.8, 8.4, 8.9, 9.4, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
  line [5.0, 6.5, 8.5, 8.8, 9.1, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
  line [3.5, 4.5, 6.5, 7.8, 8.8, 9.9, 10.0, 10.0, 10.0, 10.0, 10.0]
```

> Lines (top to bottom at `v1.6.1`): **Responsiveness & Speed**, **Cost Efficiency**, **Security & Reliability**.

## Release Comparison (`v1.5.14` → `v1.6.1`)

| Area | `v1.5.14` | `v1.6.0` | `v1.6.1` (Latest) |
|---|---|---|---|
| **License & Pricing** | Proprietary (License-gated) | **MIT Open Source (Free)** | **MIT Open Source (Free)** |
| **AI Routing & Local AI** | Server DeepSeek only | BYOK + Local AI restored | **Verified Local AI binaries + optional `mmproj` OCR fallback** |
| **Customization** | Basic custom prompt | Same | **Profile-adaptive 2-column UI + Local Resume, Study Notes, Playbooks** |
| **Privacy & Stability** | Sandbox + `0o600` storage | Same | **Zero background telemetry, opt-in crash popup, permission lockdown, self-heal** |
