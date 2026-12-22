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

## 7. Linux / AppImage: current state and options (decision pending)

Linux is **not** currently a documented, supported target. Do not add
Linux download or support claims to the README or site until the owner
picks one of the options below and the corresponding checks pass.

### Current state (as of v1.5.14 / issue #7)

- An AppImage maker is configured: `forge.config.js` includes
  `@reforged/maker-appimage` restricted to the `linux` platform, the
  package is in `devDependencies`, and the packager config sets a Linux
  `executableName`. So a Linux build is *configurable*, not necessarily
  *tested or shipped*.
- The maker metadata is stale: its description still says "for macOS",
  while `package.json` describes the app as for macOS and Windows.
- The README documents only macOS (Apple Silicon, signed/notarized) and
  Windows (x64) downloads, installers, shortcuts, and permissions.
  Per issue #7, Linux is also absent from the release matrix; verify
  against the release workflow before relying on this (workflow files
  are owner-edited, see §6).
- Platform features are macOS/Windows-shaped: OCR uses macOS Vision and
  Windows OCR, the macOS helper binaries are only bundled on macOS, and
  Caps Lock LED signaling / Auto-Write are documented for macOS and
  Windows. There is no documented Linux equivalent or fallback, no
  Linux install/update path in the README, and no Linux support
  commitment in pricing.
- Risks of shipping as-is: untested capture/overlay behaviour across
  Linux display servers and desktop environments, missing OCR, no
  auto-update story, and support expectations the current plans do not
  cover.

### Options

**A. Supported target.** Add Linux to the release matrix (owner/manual
workflow edit), build and smoke-test the AppImage on at least one
current distro/display-server combination per release, decide the OCR
and LED/Auto-Write behaviour (implement, degrade gracefully, or
document as unavailable), provide an update path, fix the maker
description, and only then document Linux downloads/support in the
README and site. Highest ongoing cost: a third platform in every
release and support queue.

**B. Experimental / best-effort.** Keep the maker, publish AppImage
artifacts only when explicitly built and smoke-tested, label them
experimental with no support or update promise, and keep them out of
the headline README downloads. Requires an explicit owner decision on
where such artifacts live so they are not mistaken for supported
releases.

**C. Remove as vestigial.** In a separate owner-approved PR, remove the
AppImage maker, its devDependency, and the Linux-only packager setting,
so the codebase matches the documented macOS/Windows product. Re-adding
later is a small, deliberate change if demand appears.

### Recommendation

Default to **B or C** until there is evidence of Linux demand and a
tested build: an untested maker in the config is not a supported
platform, and silently shipping it would create support and
positioning debt. If the owner chooses A, treat the first Linux release
as a feature launch (test matrix, docs, update path, support wording),
not a checkbox in the existing release.

### Decision checklist for the owner

- [ ] Is there actual Linux user demand, and from which distros?
- [ ] Who tests the AppImage each release, and on what setup?
- [ ] What happens on Linux for OCR, Caps Lock LED, and Auto-Write?
- [ ] How do Linux users get updates and support, under which plan?
- [ ] Record the chosen option (A/B/C) in issue #7 and update this
      section; only then change README/site platform claims.
