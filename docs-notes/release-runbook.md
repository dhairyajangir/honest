# HONEST release runbook

Checklist for cutting a release. This file lives in `docs-notes/`, which
`forge.config.js` excludes from the packaged app.

## 1. Version consistency

Bump the version in all of these, and make sure they agree before tagging:

- [ ] `package.json` (`version`)
- [ ] `README.md` (download heading, asset file names and URLs)
- [ ] `CHANGELOG.md` (new section, header range, compare links)
- [ ] `docs/latest.json` (`version`, asset names/URLs, `sha256` — see §4)
- [ ] Site download links and CLI installers for macOS, Windows, and Linux

## 2. Tests and packaging checks

- [ ] `npm test` passes locally.
- [ ] `npm run lint` passes.
- [ ] `node scripts/scan-packaged-secrets.js out` passes after a local
      package build.
- [ ] `node scripts/check-packaged-contents.js out` passes — `site/`,
      `docs-notes/`, `tools/` and `CHANGELOG.md` must not be inside the
      packaged app.

## 3. Signing and notarization secrets

Open-source tag builds (v1.6.0 and later) succeed when signing secrets are
absent. The workflow logs that the build is unsigned. Do **not** require
secrets on every tag, or community rebuilds and forks will fail.

If a signing secret **is** present, the matching password / notarization
set must be complete. A half-configured certificate fails the job.

- [ ] If shipping a signed macOS build, confirm the certificate and
      notarization secrets are set, then verify the DMG is signed,
      notarized, and stapled.
- [ ] If shipping a signed Windows build, confirm the certificate and
      password are set.
- [ ] Linux AppImage builds are unsigned.

## 4. Update manifest hashes

- [ ] After the installers are final, compute SHA-256 for each asset.
- [ ] Put the hashes in `docs/latest.json` next to each asset. The in-app
      updater refuses a manifest asset without a valid `sha256`.

## 5. Publish

- [ ] Push the version tag; the release workflow uploads assets.
- [ ] Public downloads live in `dhairyajangir/honest-releases`.
- [ ] Check the Homebrew tap cask URL points at `honest-releases`.
- [ ] Smoke-test the in-app updater from the previous version on macOS,
      Windows, and Linux.

## 6. Linux / AppImage

Linux is a supported target as of v1.6.2:

- Release matrix includes `ubuntu-latest` and publishes
  `honest-<version>-x64.AppImage`.
- README, site, and `docs/install-linux.sh` document the AppImage and CLI
  installer.
- Capture uses Electron plus Wayland/X11 fallbacks; OCR uses
  `tesseract-ocr`; Auto-Write on X11 uses `xdotool`.
