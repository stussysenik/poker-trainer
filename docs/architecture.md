# Architecture

## Shape

A TypeScript monorepo with one app and four libraries. The split is not
theoretical: each package exists because something is easier to test or easier to
change at that boundary.

```
apps/mobile ──┬── @poker/state ──┐
              ├── @poker/data ───┤
              ├── @poker/design  │
              └── @poker/domain ─┴─ (nothing)
```

`@poker/domain` is the floor: no React, no storage, no clock, no randomness
except a seeded generator passed in by the caller. That is why the entire rule
set — including a Monte Carlo simulator — is tested in under 300ms.

## Why a monorepo

- **The design system is a product, not a folder.** It has its own package, its
  own public surface and its own rendering screen. It can be reused by a future
  marketing site or a tablet build without copying components.
- **The state layer is testable without a renderer.** Machines are plain objects;
  the machine suite sends events and asserts snapshots in milliseconds.
- **The boundary is visible in the import.** `@poker/domain` importing React
  would be a review finding you can see at a glance.

## State

Interaction state is modelled as XState v5 machines. The five implicit machines
in the reference experience, plus boot, are:

| Machine | Replaces |
| --- | --- |
| `boot` | `isLoading` + `hasOnboarded` + `error` |
| `drill` | `isAnswered` + `isCorrect` + `selected` + `hasNext` |
| `lesson` | a bare `step` index with no visit history |
| `oddsLab` | card arrays plus `isCalculating` plus a result that is not tied to the cards |
| `command` | `isOpen` + `query` + `selectedIndex` across three components |
| `rangeExplorer` | position/action/inspected state that could disagree with the derived grid |

Machines hold interaction state. They do not hold server state, because there is
no server: the attempt log is local, written through the persistence port and
read back as a snapshot.

### Conventions

- `setup({ types })` for every machine — context and events are types, not `any`.
- Actions are named after what happened (`reveal`, `advance`, `clear`), guards
  after the question they answer (`isLastQuestion`, `heroIsComplete`).
- Every guarantee in `catalog.ts` has a test in `machines.test.ts`.
- Machine documentation is generated from the catalog and drift-tested against
  the implementation (`npm run docs:machines`).

## Data

`@poker/data` exposes `PokerStore`:

```ts
hydrate(): Promise<Snapshot>
saveProgress(progress: Progress): Promise<void>
saveSettings(settings: Settings): Promise<void>
reset(): Promise<Snapshot>
```

Two adapters ship: key-value (AsyncStorage in the app) and memory (tests, and the
fallback when storage is unavailable). Decoding is defensive: a corrupt attempt
is dropped, not fatal. That decision is tested implicitly through
`decodeProgress`'s shape and documented here so it is not "cleaned up" later.

The seam for a future backend is this interface. A remote adapter would hydrate
from the API, queue writes, and reconcile on reconnect; no screen would change.

## Rendering and layout

- `Screen` owns safe areas, the content axis and the header. Screens do not set
  horizontal padding.
- `useBreakpoint` has exactly one decision: a single column below 900pt, two
  columns above it. There is no grid system, because there is no grid to solve.
- Sheets and the palette are `Modal`s with a single dismiss affordance and a
  visible close action, never swipe-only.

## Performance notes

- Equity is sampled at 2,400 run-outs with a seeded PRNG, calculated in an actor
  so the pressed state of the button paints first. Typical cost on a laptop is
  ~10–20ms; on a phone it is ~40ms, which is why it is asynchronous.
- The range grid renders 169 `Pressable`s with no measurement pass beyond one
  `onLayout`; cell size derives from the measured width.
- Cards are plain views; no images, no fonts, no icon package. First paint on web
  is a single JS bundle.

## Trade-offs made on purpose

- **No TanStack Query / no server state cache.** There is nothing to cache. Adding
  it would be architecture for a backend that does not exist yet.
- **No Reanimated.** The product has one meaningful transition (the palette) and
  a handful of press states. `Animated` plus token durations covers it, with one
  fewer native dependency and no worklet boundary.
- **No component library.** The product's identity is its surfaces; a kit would
  be restyled anyway. The primitives are ~900 lines and fully owned.
- **Seeded randomness over "true" randomness.** Reproducibility beats novelty in
  a trainer: a shared seed is a shared bug report.

## Failure behaviour

| Failure | Behaviour |
| --- | --- |
| Local storage unreadable | `boot.degraded` with a retry; no half-mounted screens |
| Corrupt progress JSON | Decoded defensively, bad attempts dropped |
| Equity simulation fails | `oddsLab.error`; cards retained, retry available |
| Duplicate card tapped | `oddsLab.editing.rejected` for 900ms; the card is not placed |
| Lesson reference closed | Returns to the exact step via deep history |
| Palette command run twice | `executing` state ignores input until it closes |
