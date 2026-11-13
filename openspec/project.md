# Project

## What this is

A poker decision trainer: ten-question drills on equity, pot odds, outs, hand
rank, showdowns and preflop ranges, plus short lessons, a position/action range
explorer and an odds calculator. It recreates the experience of pokertrainer.se
as a cross-platform Expo app built around explicit interaction state.

Local-first: no account, no server, no sync. Every answer is stored on the
device behind a storage port.

## Stack

- Expo SDK 58, React Native 0.88, React 19, expo-router (typed routes)
- XState v5 for interaction state, one machine per surface
- TypeScript strict, no `any`, no `@ts-ignore`
- Vitest for domain rules, machines, catalog drift and the dev runner
- AsyncStorage behind `PokerStore`; a memory adapter exists for tests

## Layout

```
apps/mobile       routes, compositions, composition root
packages/design   tokens → semantic themes → primitives
packages/domain   pure poker rules, drill generation, content, progression
packages/state    machines, registry, catalog, agent bridge
packages/data     persistence port and adapters
scripts           dev runner and its tests
docs              product, architecture, design system, machines, dev runtime
openspec          this directory: capabilities and changes
```

Dependency direction: `apps/mobile → state, data, design, domain`;
`state → domain`; `data → domain`; `domain → nothing`;
`design → react-native, safe-area-context`.

## Conventions

- Numbers, colours and spacing come from tokens. No literal hex or pixel values
  in screens.
- Rules live in the domain and are tested there. Components never re-implement
  them.
- If a surface can be in two states at once, it is a machine, registered and
  documented, and the catalog test fails on drift.
- Copy is lower-case, calm, no exclamation marks. Correctness is signalled with
  a glyph and words, not colour.
- Accessibility is part of the component: role, label, 44pt target, visible
  focus, disabled state that is not colour alone.

## Commands

```
npm ci
npm run dev:app        # Expo Go on 8081, LAN, verified reachable
npm run dev:web        # web on 8081
npm run dev:stop       # release 8081
npm run check          # typecheck + all tests
npm run docs:machines  # regenerate docs/state-machines.md
```

## Non-goals for this version

Accounts, sync, real-money play, hand history import, EAS builds.
