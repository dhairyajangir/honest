# macOS entitlements (`entitlements.plist`)

Why each entitlement is present, what evidence supports it, and what to
verify before removing any of them. Reviewed against the app code and
`forge.config.js` for issue #7. No entitlement was removed in this pass:
the two broadest ones (`debugger`, `network.server`) could not be proven
unneeded without a signed macOS build to test against, and removing an
entitlement that a helper binary relies on fails at runtime, not at
build time.

## How signing applies these today

- `forge.config.js` has no `osxSign`/`osxNotarize` packager config. A
  custom `postPackage` hook re-signs the packaged `.app` on darwin: it
  walks the bundle, signs every Mach-O binary with
  `entitlements.plist` (except `.dylib`/`.so`/`.node` files), then signs
  `.app`/`.xpc` bundles and finally the app itself, and verifies with
  `codesign --verify --deep --strict`.
- With a real signing identity the hook adds `--options runtime`
  (Hardened Runtime) and `--timestamp`. With the ad-hoc identity (`-`,
  the local/dev default) it does not enable the Hardened Runtime, so
  these entitlements are mostly inert in dev builds and only bite in
  signed release builds. Any removal must therefore be tested on a
  signed, notarized build, not a local `npm run package`.
- Because the hook applies the same plist to every executable in the
  bundle — main app, Electron helpers, and the bundled native helpers
  (`caps-led-darwin`, `ocr-darwin` as extra resources; the system-audio
  helper inside the asar) — every helper process currently gets the
  full set below. Splitting into a minimal "inherit" plist for helpers
  is the safer long-term shape, but it changes signing behaviour for
  every binary and needs its own signed-build test pass.
- The app is **not** App-Sandboxed (no
  `com.apple.security.app-sandbox` entitlement). The two
  `network.*` entitlements below are sandbox entitlements; without the
  sandbox they grant nothing today and are kept only so that enabling
  the sandbox later does not silently break networking. They are not
  what allows the app's network traffic under the Hardened Runtime.
- Native binaries downloaded at runtime for local AI (llama/whisper
  servers) live outside the bundle and are not signed by this hook, so
  this plist neither grants nor restricts what they can do.

## Per-entitlement justification

### `com.apple.security.cs.allow-jit`

Required. Electron's V8 engine JIT-compiles JavaScript in the main,
renderer, and helper processes; under the Hardened Runtime that needs
this exception. This is the one entitlement every Electron app ships.
Keep unconditionally.

### `com.apple.security.cs.allow-unsigned-executable-memory`

Kept, with a question mark. Historically part of the standard Electron
entitlement set (V8 and Chromium internals allocating writable +
executable memory without `MAP_JIT`). Current Electron versions may
only need it in the plugin helper, not the main process — but this
repo signs every binary with the same plist, so today it is also what
covers the helpers. Candidate for removal from a future split
main-app plist; do not remove from the shared plist without testing a
signed build (launch, capture, local AI, auto-write) on both arm64
and x86_64.

### `com.apple.security.cs.debugger`

No code in `src/` attaches to another process, reads another process's
memory, or uses task ports: the native helpers are spawned as child
processes (`capsLed.js`, `ocr.js`, system-audio capture in
`gemini.js`) and communicate over stdio/files, and automation goes
through `osascript`. That makes this the strongest removal candidate —
it exists to let the app act as a debugger for other processes, which
nothing here does. It was **not** removed in this pass because the
helper binaries' source could not be fully audited in the same pass
and there is no signed-build test to catch a regression. Removal
checklist: confirm the helper sources use no `task_for_pid`/ptrace,
then ship a signed build without it and exercise LED signaling, OCR,
system-audio capture, and auto-write before release.

### `com.apple.security.cs.disable-library-validation`

Kept. The bundle contains executables and frameworks that are not all
signed by the same team identity in every build flavour (Electron's
prebuilt frameworks, the in-repo helper binaries, ad-hoc dev signing),
and the app spawns helper binaries and downloaded local-AI servers.
Library validation would refuse to load libraries whose Team ID
differs from the main executable's. Removing it is only safe once
every binary in the bundle is signed with the release identity and a
signed build proves it; the current hook re-signs binaries but the
ad-hoc path and third-party frameworks make that assumption fragile
today.

### `com.apple.security.network.client`

Kept (sandbox-inert today, see above). The app makes extensive
outgoing connections from the main process: BYOK provider APIs, the
billing/license API, the cloud WebSocket, error telemetry, update
checks/downloads, and model/binary downloads. If the App Sandbox is
ever enabled, this entitlement is required for all of that. It costs
nothing while unsandboxed and documents intent.

### `com.apple.security.network.server`

Kept (sandbox-inert today), and not obviously removable even under a
sandbox: local-AI mode listens on loopback. `native-ai-runtime.js`
binds a temporary `127.0.0.1` server to find a free port, and the
spawned llama/whisper servers listen on `127.0.0.1` ports that the
main process then calls. The child servers are outside the bundle, but
the main process's own loopback bind is in-process listening, which is
what this entitlement governs under the sandbox. Nothing listens on a
non-loopback interface; if a future sandbox pass wants to drop this,
the port-probe bind needs an alternative first.

## What would change this assessment

- A signed + notarized build tested without `debugger` (and ideally
  with a split inherit plist for helpers) — then delete it here and in
  `entitlements.plist` together.
- Enabling the App Sandbox — then `network.client`/`network.server`
  become load-bearing and this file needs a sandbox section (file
  access, device access, and helper spawning all change).
- Replacing the custom `postPackage` signing hook with
  `@electron/osx-sign` defaults — then per-binary entitlements come
  from upstream defaults and this file should describe only the deltas.
