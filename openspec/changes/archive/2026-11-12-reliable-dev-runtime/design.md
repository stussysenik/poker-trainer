# Design

## Own the port instead of negotiating it

The runner probes the port before spawning Expo and passes `--port` explicitly,
so Expo never reaches its "use another port?" prompt. Probing is a three-way
check:

1. `lsof` for any listener — the only reliable signal, because macOS happily
   lets one process bind `0.0.0.0:8081` while another holds the IPv6 wildcard.
2. A bind attempt on `0.0.0.0`, `127.0.0.1` and `::1`, treating only
   `EADDRINUSE`/`EACCES` as busy, so an OS without IPv6 is not reported as
   occupied.
3. If a listener exists, decide ownership from its working directory *and* its
   command. `isOurs` requires the cwd to be inside the repository and the
   command to look like Expo or Metro, which is also why the runner never kills
   by name pattern: its own shell contains the same words.

## Readiness from the server, reachability from the network

Readiness is `GET /status` returning `packager-status:running`. Reachability is
the same request sent to the LAN address the phone would use. They answer
different questions: the first says Metro is up, the second says the manifest's
asset URLs are reachable, which is what a firewall breaks.

## Plain Node, no dependency

The runner is `node scripts/dev.mjs` so it works under Bun, npm and pnpm
alike, and the helpers are `.mjs` so they can be imported by Vitest without a
build step. `vitest.config.ts` includes `scripts/**/*.test.mjs`.

## Config corrections found by `expo-doctor`

- `android.edgeToEdgeEnabled` and `newArchEnabled` are no longer schema fields
  in SDK 58; both behaviours are the default.
- `resolver.disableHierarchicalLookup = true` was a leftover monorepo workaround.
  Expo 58 resolves workspaces without it, and disabling lookup can stop native
  modules from resolving at runtime, so it is removed while `watchFolders` and
  `nodeModulesPaths` stay.
