# Poker Trainer

A poker decision trainer for iOS, Android and the web. Ten-question drills on the
maths that decides hands — equity, pot odds, outs, hand ranking, showdowns and
preflop ranges — plus short lessons, a range explorer and an odds calculator.

Recreated from the experience of [pokertrainer.se](https://pokertrainer.se) as a
cross-platform Expo app, with one design language and explicit interaction state.

## The idea

Most training apps are a content library with a scoreboard bolted on. This one is
built the other way round:

- **One design system.** A 12-step neutral ramp, a 4pt spacing grid and one type
  scale. Screens cannot invent values, so the product stays coherent as it grows.
- **Pure rules.** Hand evaluation, equity, pot odds, range parsing and drill
  generation are pure functions with tests. A drill is a value, generated from a
  seed, so any session is reproducible.
- **Explicit interaction state.** Six XState machines replace the flags that
  normally hold a training screen together. A drill cannot score twice; an odds
  result cannot sit under a changed board; a lesson's back button returns the
  step you actually visited.
- **Agent-readable.** Every machine has a documented, drift-tested catalog and a
  live JSON state at `/inspector`.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Runtime | Expo SDK 58 + React Native 0.88 | One codebase, three platforms, native navigation and gestures without a web wrapper |
| Routing | expo-router | File-based routes that work on web and native |
| Language | TypeScript, strict | The type is the contract |
| Styling | Token-based primitives in `@poker/design` | Tachyons' discipline (a small closed vocabulary) expressed as typed RN props |
| State | XState v5 | Explicit machines: testable, inspectable, agent-readable |
| Storage | AsyncStorage behind a `PokerStore` port | Local-first now, sync later without touching a screen |
| Tests | Vitest | Rules and machines tested in milliseconds |
| Motion | React Native `Animated` + token durations | Motion is a response, not decoration |

No UI kit, no icon font, no CSS-in-JS runtime. The entire visual surface is in
`packages/design`, roughly 900 lines including tokens.

## Run it

```bash
npm ci
npm run dev:app    # Expo Go on port 8081 — scan the QR with your phone
npm run dev:web    # the same server, http://localhost:8081
npm run dev:stop   # release 8081
npm run check      # typecheck + tests
```

One runner owns the port. `scripts/dev.mjs` takes 8081 over from a stale server
in this repository, refuses to kill anything else, waits for Metro to answer,
and checks the LAN address a phone would actually use before printing it. Ports,
the device checklist and troubleshooting live in [docs/dev.md](docs/dev.md).

## Structure

```
apps/mobile/        Expo app: routes, product components, composition root
packages/design/    tokens, semantic themes, primitives (Screen, Box, Text, Button, Row…)
packages/domain/    cards, hand evaluation, equity, odds, ranges, drills, progress, content
packages/state/     XState machines, registry, catalog, agent bridge, React glue
packages/data/      persistence port and adapters
scripts/            dev runner and its tests (plain Node)
docs/               product, architecture, design system, machines, dev runtime
openspec/           capability specs and archived changes
```

## What is covered

- **Drills** — equity (Monte Carlo, seeded), pot odds, outs, hand ranking,
  showdown winner, preflop range decisions.
- **Lessons** — 17 short lessons across fundamentals and maths, with a glossary
  and a deep-history stepper.
- **Gameplan** — 13×13 range grid for six positions and four actions, with
  per-hand inspection and combos.
- **Odds lab** — 5-card board, both hands or a random villain, 2,400 sampled
  run-outs, duplicate-card feedback.
- **Progress** — XP, levels, streak, accuracy per track, recent attempts,
  appearance preference, local data reset.
- **Inspector** — live state of every machine plus the static catalog.

## Screens

Captured from the running app at phone width in light and dark appearances:
`screenshots/home.png`, `home-dark.png`, `drill-session.png`, `lesson.png`,
`gameplan.png`, `odds.png`.

## Testing

`npm test` runs the domain suite (hand categories, kickers, wheelless straights,
equity determinism, range notation, drill invariants, streaks) and the machine
suite (double-answer protection, visit-history back, deep-history reference,
duplicate card rejection, palette clamping, boot retry). The catalog test fails
if a machine gains a state or event that its documentation does not mention.

## Deliberate limits

- Local data only. No account, sync or backend; the storage port is the seam
  where that work would start.
- The preflop ranges are hand-authored training baselines, not solver output.
- Equity is sampled, not exhaustively enumerated: ±1–2% at 2,400 run-outs, and
  deterministic for a given seed.
- No visual regression harness. The design system screen is the manual check.

See `docs/product.md`, `docs/architecture.md`, `docs/design-system.md` and
`docs/state-machines.md`.
