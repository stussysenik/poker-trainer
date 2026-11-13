# Tasks

## 1. Tested helpers

- [x] 1.1 Write `scripts/devtools.test.mjs` first: argument parsing, port
      validity, occupancy, ownership, LAN address, `waitFor`.
- [x] 1.2 Implement `scripts/lib/devtools.mjs` until the suite is green.
- [x] 1.3 Fix the probe after the loopback test failed: consult `lsof`, then all
      three bind addresses.

## 2. Runner and stop command

- [x] 2.1 `scripts/dev.mjs`: take the port, refuse strangers, spawn Expo, wait
      for `/status`, verify the LAN address, forward signals.
- [x] 2.2 `scripts/stop.mjs`: release 8081 only for this repository's Metro.
- [x] 2.3 Wire `dev:app`, `dev:web`, `dev:stop`; keep `start`/`web`/`ios`/
      `android` on the same path.

## 3. Device readiness

- [x] 3.1 `npx expo-doctor`: fix the two schema failures and the Metro override.
- [x] 3.2 Fetch the iOS and Android bundles through the dev server, confirming
      the native graph compiles.
- [x] 3.3 Confirm the reachability check reports the LAN address and that the
      manifest advertises LAN bundle URLs.

## 4. Verification

- [x] 4.1 Stale-server takeover: `bun run dev:app` released pid 25489 and bound
      8081.
- [x] 4.2 Foreign-owner refusal: a `python3 -m http.server` on 8081 produced
      exit 1 with pid, command and cwd, and was not signalled.
- [x] 4.3 Alternate port: `bun run dev:web -- --port 8090` served on 8090 and
      `dev:stop --port 8090` released it.
- [x] 4.4 `bun run dev:stop` released 8081 and the port could be bound again.
- [x] 4.5 `npm run check` green, including the 19 runner tests.
