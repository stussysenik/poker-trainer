# Tasks

## 1. Domain

- [x] 1.1 Cards, deck and a hand evaluator with counting arrays; flush outranks a
      straight when both exist.
- [x] 1.2 Seeded Monte Carlo equity with a deterministic sampler.
- [x] 1.3 Pot odds, required equity and expected value as pure functions.
- [x] 1.4 169-hand notation with canonical offsuit labels and `+`/`-` expansion.
- [x] 1.5 Six seeded drill generators; options always contain the true answer.
- [x] 1.6 Progression: attempts, XP, level, streak, per-track mastery.

## 2. State

- [x] 2.1 Six machines with guarantees, registered and catalogued.
- [x] 2.2 Catalog drift test comparing documented states and events to the
      implementations.
- [x] 2.3 Live agent bridge with a cached snapshot (`useSyncExternalStore`
      returned a new object per read and looped the inspector).

## 3. Design system

- [x] 3.1 Token ramp, semantic roles, light and dark themes.
- [x] 3.2 Primitives: screen frame, box/stack/inline, text, buttons, rows,
      segmented control, stats, meter, tag, glyph.
- [x] 3.3 Web keyboard activation on one `Pressable` wrapper (controls focused
      but never activated before).

## 4. App

- [x] 4.1 Boot gate, onboarding, provider composition root.
- [x] 4.2 Routes: home, drills, lessons, gameplan, odds, progress, inspector,
      design system.
- [x] 4.3 Command palette (⌘K), table, playing card, range grid, card picker.
- [x] 4.4 Persistence: AsyncStorage adapter, memory adapter, defensive decoders.

## 5. Verification

- [x] 5.1 `npm run check`: typecheck across five workspaces and 58 tests.
- [x] 5.2 Visual pass in light and dark at phone width; keyboard activation;
      odds result (67% for AKs against a random hand).
- [x] 5.3 Pot-odds options no longer clamp the answer to a tidy 80%.
- [x] 5.4 Range grid offsuit labels corrected to `KQo`; parsing tests added.
