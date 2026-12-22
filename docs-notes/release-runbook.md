# HONEST release runbook

Checklist for cutting a release. This file lives in `docs-notes/`, which
`forge.config.js` excludes from the packaged app.

## 1. Version consistency

Bump the version in all of these, and make sure they agree before tagging:

- [ ] `package.json` (`version`)
- [ ] `README.md` (download heading, asset file names and URLs)
- [ ] `CHANGELOG.md` (new section, header range, compare links)
- [ ] `docs/latest.json` (`version`, asset names/URLs, `sha256` — see §4)

## 2. Tests and packaging checks

- [ ] `npm test` passes locally.
- [ ] `node scripts/scan-packaged-secrets.js out` passes after a local
      package build (the release workflow also runs this).
- [ ] `node scripts/check-packaged-contents.js out` passes — `site/`,
      `docs-notes/`, `tools/` and `CHANGELOG.md` must not be inside the
      packaged app. (This step is not in the release workflow yet; see §6.)

## 3. Signing and notarization secrets

The release workflow builds macOS and Windows installers on a version tag
and signs/notarizes **only if the secrets are present** — missing secrets
currently skip signing silently and the workflow still goes green.

- [ ] Confirm the macOS signing certificate and Apple notarization
      secrets are set in the repository before tagging.
- [ ] Confirm the Windows signing certificate secrets are set before
      tagging.
- [ ] After the workflow runs, check its log for "skipping" messages and
      verify the DMG is signed, notarized and stapled before announcing.

## 4. Update manifest hashes

- [ ] After the installers are final, compute SHA-256 for each asset
      (`shasum -a 256 <file>` on macOS, `certutil -hashfile <file> SHA256`
      on Windows).
- [ ] Put the hashes in `docs/latest.json` next to each asset. The
      in-app updater refuses a manifest asset without a valid `sha256`,
      so a missing or stale hash blocks updates — verify the hash matches
      the uploaded file, not a local rebuild.

## 5. Publish

- [ ] Push the version tag; the release workflow uploads assets to a
      GitHub Release.
- [ ] Public downloads live in `dhairyajangir/honest-releases`; make sure
      the README, `docs/latest.json` and site download links point there.
- [ ] Check the Homebrew tap (`dhairyajangir/homebrew-tap`) cask URL
      points at `honest-releases` and the new version/hash.
- [ ] Smoke-test the in-app updater from the previous version.

## 6. Known limitation: workflow edits

Changes to `.github/workflows/*` cannot currently be pushed through the
Muse GitHub connector (the GitHub App integration returns 403 for
workflow files). Until that permission exists, workflow changes — e.g.
making signing failures fail the release, adding the packaged-contents
step, or fixing the Homebrew cask URL in the workflow — must be applied
manually. Tracked in issue #7.
