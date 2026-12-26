# Site source of truth

Decision recorded 2026-12-26 for issue #7.

## Canonical trees

- **Published output:** `docs/`. This is the tree the README, updater
  manifest (`docs/latest.json`), and live site currently match.
- **Build inputs:** `site/`. `tools/site-build.py` rebuilds `docs/` from
  `site/tools/` plus selected files in `site/orig/`.
- **`site/orig/`:** still required by the build for legal-page extraction,
  success-page assets, CSS/JS base files, favicons, and install scripts.
  It is not safe to delete until the build no longer reads it.

## What changed in this pass

- `docs/` remains the published tree. Do not deploy `site/orig/` as-is.
- Site generators and `site/llms.txt` now describe the MIT / BYOK / Linux
  product and send support to GitHub Issues.
- `site/orig/` legal pages were replaced with the current MIT privacy,
  terms, and legal copy so a rebuild cannot revive the old subscription
  EULA.
- `site/orig/latest.json` now matches `docs/latest.json`, including
  SHA-256 hashes.

## Rebuild check

```bash
python3 tools/site-build.py
```

Review the `docs/` diff before committing a rebuild. The live site is
served from the published `docs/` tree.
