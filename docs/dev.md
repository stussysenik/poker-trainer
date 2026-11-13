# Running the app

One command starts everything, from any shell, with nothing else running first.

```bash
npm ci               # once
npm run dev:app      # Expo Go server on 8081 — scan the QR with your phone
npm run dev:web      # same server, web target, opened at http://localhost:8081
npm run dev:stop     # stop the server this repo started, release 8081
```

npm is the package manager of record (`package-lock.json`). The script is plain
Node, so it runs the same under npm, pnpm or Bun.

## What the runner guarantees

`scripts/dev.mjs` exists because `expo start` fails in three ways that all look
the same from the terminal:

| Failure | What you would see without the runner |
| --- | --- |
| Port 8081 held by a server from a previous session | Expo quietly serves on 8082 while the QR code still points at 8081 |
| Port held by an unrelated process | Expo offers an interactive prompt, or a second server answers |
| Phone cannot reach the bundle | A spinner in Expo Go and no explanation |

So before it hands over, the runner:

1. **Takes the port deliberately.** If 8081 is held by a Metro server whose
   working directory is inside this repository, it stops it (SIGTERM, then
   SIGKILL after 5s) and says which pid it released. It never kills by name
   pattern, because a pattern like `expo start` also matches the shell running
   the command.
2. **Refuses to fight a stranger.** If the port belongs to anything else, it
   prints the pid, command and working directory, then exits 1. Your call:
   stop it, or pick another port.
3. **Waits for a real answer.** It polls `http://127.0.0.1:<port>/status` until
   Metro reports `packager-status:running`, or fails with the log above.
4. **Checks the address your phone will use.** It resolves the LAN IPv4 address
   and fetches `/status` from that address too. A green line here means the
   bundle URL inside the manifest is reachable from the network; a warning here
   is the firewall, not the app.
5. **Releases the port on the way out.** Ctrl-C stops the child and frees 8081;
   `npm run dev:stop` does the same from another shell.

Flags: `--port <n>`, `--tunnel`, `--localhost`, `--clear`, `--no-takeover`,
`--help`. Unknown flags are errors rather than silent no-ops.

## Ports

| Port | Owner | Notes |
| --- | --- | --- |
| 8081 | Metro (this repo) | Web, manifest and JS bundles all use it |

Nothing else is required. There is no server, database or container to start.

## Physical device checklist

1. Phone and computer on the same Wi-Fi (guest networks and VPNs usually break
   this; see `--tunnel` below).
2. Expo Go installed. The app runs on SDK 58 — Expo Go only supports the SDK it
   ships with, so update Expo Go from the store before blaming the app.
3. `npm run dev:app`, then scan the QR code with the camera (iOS) or from inside
   Expo Go (Android).
4. The first bundle takes a few seconds. After that, Fast Refresh pushes edits
   from `apps/mobile` and `packages/*` without a reload.
5. If the phone cannot load the bundle but the terminal said the device address
   was reachable, allow `node` through the macOS firewall (System Settings →
   Network → Firewall), or use `npm run dev:app -- --tunnel`.
6. `npm run dev:app -- --localhost` is for simulators only; a physical phone
   cannot reach loopback.

Native bundles are part of the normal check: `curl` the `platform=ios` and
`platform=android` bundle URLs (they are served by the same Metro instance) to
confirm the native graph compiles, not just web.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| "port 8081 is held by a process this repo does not own" | Another app, a container, or a second checkout | Read the printed pid/command, stop it, or run with `--port 8082` |
| Expo serves on 8082 | Something grabbed 8081 after the check | `npm run dev:stop`, then start again |
| Phone shows "There was a problem loading the project" | Different network, VPN, or firewall | Check the device-address line; try `--tunnel` |
| Fast Refresh stopped after moving files | Metro's file watcher lost the workspace root | Restart with `--clear` |
| Simulator opens the wrong project | Another Metro instance | `npm run dev:stop` then `npm run dev:app` |

## What is not set up yet

There is no EAS build profile and no signed native binary: this is Expo Go and
web. Adding `eas.json` is the step that turns "ready to test on a phone" into
"installable by someone who does not have a dev server".
