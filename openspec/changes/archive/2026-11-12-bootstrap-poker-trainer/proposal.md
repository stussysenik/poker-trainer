# Bootstrap the poker trainer

## Why

Recreate the pokertrainer.se experience as a cross-platform app with an explicit
design system and explicit interaction state, so the product can grow without
the screens becoming a pile of booleans.

## What changes

- A monorepo with four libraries (`domain`, `state`, `data`, `design`) and an
  Expo app.
- Six interaction machines — boot, drill, lesson, odds lab, command palette,
  range explorer — registered in a catalog and published to a live agent bridge.
- Six drill tracks, 17 lessons, the 169-hand range explorer, the odds calculator,
  progress and a design-system screen.
- Local-first persistence behind a `PokerStore` port.

## Impact

- Affected specs: `drills`, `lessons`, `ranges`, `odds-lab`, `progress`,
  `design-system`
- Affected code: the whole repository
