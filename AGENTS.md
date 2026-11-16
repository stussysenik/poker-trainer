# AGENTS.md
> Governance: project deltas from the global bases (`~/Desktop/opencode-setup/AGENTS.md` for OpenCode, `~/Desktop/claude-md/CLAUDE.md` for Claude Code); this file wins on conflict. This file is a design decision — propose, quote the diff, wait for yes, then edit.


Instructions for anyone — human or agent — changing this repository. Read this
before the first edit; the review checklist at the bottom is the definition of
done.

## What this is

A poker decision trainer: ten-question drills on equity, pot odds, outs, hand
ranking, showdowns and preflop ranges, plus short lessons and a range explorer.
It is a recreation of the *experience* of pokertrainer.se as a cross-platform
Expo app, rebuilt around an explicit design system and explicit interaction state.

It is local-first. There is no account, no server and no sync in this version.
Everything a learner produces is an attempt log on their device.

## Non-negotiables

1. **Interaction state is a machine.** If a screen can be in two states at once
   under your change, model it in `packages/state`. No `isLoading && !error`
   rendering. No boolean that can contradict another. If you add a machine,
   register it, document it in the catalog, and publish it — the catalog test
   fails otherwise.

2. **Rules live in the domain.** Hand evaluation, equity, pot odds, range
   parsing, drill generation and progression are pure functions in
   `packages/domain`, covered by tests. Components never re-implement them. A
   component that computes `potOdds` inline is a review finding.

3. **Numbers come from tokens.** Spacing, type, radii, motion and colour come
   from `@poker/design`. A raw hex value or `padding: 13` in a screen is a
   review finding. `NEUTRALS` and `TYPE` are the only places with literal
   values, and they are tokens by definition.

4. **Persistence is behind the port.** Screens receive progress through
   `useApp()`; storage lives behind `PokerStore` in `@poker/data`. No component
   imports AsyncStorage. No screen branches on storage.

5. **Strict TypeScript.** No `any`, no `@ts-ignore`, no non-null assertion on
   parsed external data. Decode unknown input with a validator, as
   `decodeProgress` does.

6. **Accessibility is part of the component.** Every control has a role and a
   label, a 44pt target, a visible focus state on web, and a disabled state that
   is not signalled by colour alone. Icons are decorative; meaning is in text.

7. **No dead code.** No commented-out blocks, no speculative abstractions, no
   unused exports. If you add a capability to a machine, wire it to a screen in
   the same change or do not add it.

## Repository map

```
apps/mobile/                Expo app (iOS, Android, web)
  src/app/                  expo-router routes — one file per screen
  src/components/           product compositions (table, card, grid, palette)
  src/providers/            composition root: store, boot, theme preference
  src/lib/                  small platform-free helpers
packages/design/            tokens → themes → primitives (the visual contract)
packages/domain/            pure poker rules and content
packages/state/             XState machines, registry, catalog, agent bridge
packages/data/              persistence port + AsyncStorage/key-value adapters
scripts/                    dev runner and its tests (plain Node)
docs/                       product, architecture, design system, machines, dev
openspec/                   capability specs and archived changes
```

Dependency direction is enforced by review:

```
apps/mobile → state, data, design, domain
state       → domain
data        → domain
domain      → nothing
design      → react-native and safe-area-context only
```

No package imports from `apps/mobile`. No package reaches into another package's
internals; import the index.

## Commands

```bash
npm ci                   # once, at the repository root
npm run dev:app          # Expo Go on 8081, LAN, reachability checked
npm run dev:web          # same server, web target
npm run dev:stop         # release 8081
npm run typecheck        # every workspace
npm test                 # Vitest: domain, machines, catalog drift, dev runner
npm run check            # typecheck + tests — the gate
npm run docs:machines    # regenerate docs/state-machines.md from the catalog
```

There is exactly one way to start the dev server: `scripts/dev.mjs`. Do not add
a second `expo start` invocation to a script. The runner frees a stale server
from this repo, refuses to kill anything else, waits for `/status`, and checks
the LAN address a phone would use. Ports, device testing and troubleshooting are
in `docs/dev.md`.

## Recipes

**A new screen.** Create `apps/mobile/src/app/<route>.tsx`. Use `Screen` for the
frame and `Box`/`Text`/`Button`/`Row`/`Panel`/`Section` inside. Compose from
tokens; do not set pixel values. If the screen has more than one mode, add a
machine first.

**A new machine.** `packages/state/src/machines/<id>.ts` with `setup({ types })`.
Register it in `registry.ts`, add an entry to `catalog.ts` (states, events,
guarantees, what it replaced), and publish it from the screen with
`useAgentPublish('<id>', state)`. Run `npm test`: the catalog test compares the
documented states and events with the implementation and fails on drift.

**A new token or role.** Add it to `tokens.ts` or the theme roles in `theme.ts`,
then use it. Never introduce a colour directly in a screen or component.

**A new drill.** Add the pure generator to `drills.ts`, a track entry to
`DRILL_TRACKS`, and — if it has a distinct answer surface — render it in the
drill screen's `Question`. Every drill must produce at least three options and
an `answerIndex` that exists.

**A new lesson.** Add it to `LESSONS` in `content.ts`. It is data: the player
already handles steps, glossary, history and completion.

## Design rules

- Monochrome. The palette is a 12-step neutral ramp with semantic roles on top.
  One accent is the only permitted colour, and it is set once in the theme.
- Separation comes from space, weight and inversion. There are no shadows.
- Borders are hairlines.
- Type is the ramp, not a size. Large figures use `numeral`/`display` with
  tabular figures so live numbers do not jitter.
- Copy is lower-case, calm, and free of exclamation marks. Numbers are written
  the way a player says them ("5 into 15", "25%").
- Motion is a token duration and never required for comprehension. Anything that
  animates must be legible with `prefers-reduced-motion` honoured.

## Agent experience (AX)

Two contracts, both JSON-safe, both tested:

- **Static:** `getAgentCatalog()` returns `{ schemaVersion, machines }` with id,
  title, summary, the flags it replaced, states, events and guarantees.
- **Live:** `useAgentPublish` mirrors the mounted machine's state into
  `getSessionState()`. The in-app `/inspector` renders exactly that payload.

An agent should be able to answer "what screen is this, what state is it in, and
what events are valid" without reading a component.

## Review checklist

- Does any new boolean combination describe an impossible state? Model it.
- Is there a test that fails if the invariant is removed?
- Are all numbers, colours and spacings from tokens?
- Does it work with a keyboard, a mouse and a thumb?
- Are failures recoverable in place (retry, kept draft, kept data) rather than a
  modal or a blank screen?
- Did you run `npm run check`? Did the machine docs regenerate cleanly?
- Did you look at the screen in light and dark at phone width?
- If the change touches tooling or config, does `npm run dev:app` still come up
  clean on 8081, and does `npx expo-doctor` still pass?
