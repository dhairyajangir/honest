# Site source of truth: three trees, one decision needed

Status: **decision pending owner approval.** Nothing in this note
authorizes deleting or regenerating any tree. It records the evidence
so the owner can pick a canonical source; the exact approval steps are
at the end.

## The three trees

### `docs/` — the deployed-looking output

- Contains the full current site surface: `index.html`, `compare.html`,
  `use-cases.html` plus five `use-cases/*.html` pages, `legal.html`,
  `privacy.html`, `terms.html`, `success.html`, `404.html`,
  `style.css`, `script.js`, `ascii-waves.js`, `sitemap.xml`,
  `robots.txt`, `llms.txt`, `install.sh` / `install.ps1`,
  `latest.json` (the updater manifest), `_headers`, `_redirects`, and
  `.well-known/security.txt`.
- This is the tree the README and updater point at
  (`https://beinghonest.here/latest.json`, install scripts), so
  whatever is deployed, `docs/` is what the product currently
  references.

### `site/` — build inputs and overrides, not a full site

- Contains only a partial set: `_headers`, `_redirects`, `extra.css`,
  `llms.txt`, `robots.txt`, `script.new.js`, `security.txt`, plus
  `tools/` (`build.py`, `common.py`, `home.py`, `pages.py`) and the
  nested `orig/` tree. There is no `index.html` at this level, so
  `site/` by itself cannot be deployed as the site.
- Per issue #7, `tools/site-build.py` (repo root) rebuilds `docs/`
  from `site/`, and the `site/` build in turn reads `site/orig/`.
  Verify this against the build scripts before acting on it; the
  file layout is consistent with that description.
- Several files here are byte-size-identical to their `docs/`
  counterparts (`_headers`, `_redirects`, `robots.txt`;
  `script.new.js` matches `docs/script.js`; `security.txt` matches
  `docs/.well-known/security.txt`), which is what an
  inputs-plus-overrides tree feeding a generated `docs/` would look
  like. The exception is `llms.txt`: the `site/` copy is smaller than
  the `docs/` copy and lacks details the `docs/` copy has — the two
  have already drifted.

### `site/orig/` — an older full site

- Contains a complete older site: `index.html`, `legal.html`,
  `license.html`, `privacy.html`, `terms.html`, `success.html`,
  `style.css`, `script.js`, `sitemap.xml`, `robots.txt`,
  `install.sh` / `install.ps1`, `latest.json`, favicons, and
  `assets/`.
- It is visibly older than `docs/`: no compare/use-cases pages, no
  `llms.txt`, a much smaller `robots.txt` and `sitemap.xml`, and a
  smaller `latest.json`. Some assets (favicons, `assets/`) are
  byte-size-identical to `docs/`, consistent with it being the base
  the current build started from.
- It must not be deployed as-is: its `latest.json` and pages predate
  the current release and positioning.

## The complication: an external workspace

`docs-notes/site-overhaul-2026-12-07.md` warns that the live site was
built from an external workspace, that repo `docs/` was stale at that
time, and that deploying from the repo could revert live changes.
Until the owner confirms whether that external workspace is still the
real source — or has been superseded by the in-repo build — no tree
in this repo can be declared canonical on evidence alone. (That note
also contains internal infrastructure identifiers; see the scrub item
in issue #7. No identifier values are reproduced here.)

## Evidence for and against each candidate

| Candidate | For | Against |
| --- | --- | --- |
| `docs/` as canonical (hand-edited) | Matches what README/updater reference; complete current surface; `llms.txt` here is the fuller copy | If it is generated output, hand edits get overwritten on the next build; the overhaul note says it was stale relative to the live site |
| `site/` (+ `tools/site-build.py`) as canonical source, `docs/` generated | Layout fits: build scripts, overrides identical to `docs/` outputs, partial file set; a generated `docs/` explains the duplication | `site/llms.txt` has already drifted from `docs/llms.txt`, so either the build is not being run or `docs/` was hand-edited after generation; build still depends on legacy `site/orig/` |
| `site/orig/` as canonical | Complete standalone site; assets match `docs/` | Clearly an older snapshot: missing current pages, stale manifest/robots/sitemap; deploying it would regress the site |
| External workspace as canonical | The overhaul note explicitly says the live site came from there | Not in the repo: unreviewable, unversioned here, and every repo tree becomes a stale copy; contradicts the in-repo build tooling existing at all |

## Recommendation

Adopt the in-repo pipeline as canonical — **`site/` is the source,
`docs/` is generated output, `site/orig/` is a legacy build input to
be retired once the build no longer reads it** — but only after the
owner confirms the external workspace is superseded and a clean
rebuild reproduces the live site. If the external workspace is still
live, the correct move is to import it into `site/` (or document it
as canonical with a sync process), not to keep three drifting copies.

Whichever source wins, these invariants should hold afterwards:

- Exactly one place is hand-edited; `docs/` is regenerated, never
  hand-edited, if it is output.
- `llms.txt` exists once as source and is copied/generated to every
  location that serves it, so the copies cannot drift.
- `latest.json`, install scripts, and `security.txt` in the deployed
  output are checked against the current release on every site change.
- `site/orig/` is deleted or archived only in a separate,
  owner-approved PR after the build demonstrably no longer needs it.

## Exact owner-approval steps

1. Owner confirms: is the external workspace from the 2026-12-07
   overhaul still the live source, or superseded by the in-repo build?
2. If superseded: run the site build (`tools/site-build.py` /
   `site/tools/`) in a clean checkout and diff the result against
   committed `docs/` and against the live site (at minimum:
   `index.html`, `llms.txt`, `latest.json`, `robots.txt`,
   `.well-known/security.txt`, install scripts). Any diff is either a
   stale source or a hand edit to `docs/` that must be ported back
   into `site/` first.
3. Owner approves the canonical source in issue #7 (recommendation
   above, or the external-workspace alternative).
4. Regenerate `docs/` from the approved source in one PR whose diff is
   reviewed page-by-page; no unrelated site changes in that PR.
5. Only after step 4 merges and the deployed site is verified:
   separate owner-approved PR to delete or archive `site/orig/` and
   remove the build's dependency on it, if any remains.
6. Update this note to record the decision and date, and add the
   regeneration step to the release runbook so site and release
   changes stay in sync.
