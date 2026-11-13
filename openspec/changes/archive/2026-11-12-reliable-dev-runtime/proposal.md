# Reliable dev runtime for physical testing

## Why

`expo start` is a single command with three silent failure modes: it serves on a
different port when 8081 is busy while the QR code still advertises 8081; it
cannot tell a stale server from a stranger; and it never checks whether the
bundle URL inside the manifest is reachable from the network a phone is on.
All three cost the same afternoon and look identical from the terminal.

Physical testing also surfaced two configuration errors that only matter on a
device: an invalid `app.json` field and a Metro override that disables
hierarchical module lookup in a hoisted workspace.

## What changes

- Add `scripts/dev.mjs`, `scripts/stop.mjs` and the tested helper module
  `scripts/lib/devtools.mjs`.
- Add `dev:app`, `dev:web`, `dev:stop`, and route `start`/`web`/`ios`/`android`
  through the same runner.
- Remove `android.edgeToEdgeEnabled` and `newArchEnabled` from `app.json`, and
  `resolver.disableHierarchicalLookup` from the Metro config.
- Document ports, device checks and troubleshooting in `docs/dev.md`.

## Impact

- Affected specs: `dev-runtime` (new)
- Affected code: `scripts/`, `package.json`, `apps/mobile/app.json`,
  `apps/mobile/metro.config.js`
- Unchanged: every screen and every domain rule
