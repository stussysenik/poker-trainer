# Product

## Problem

Poker players learn the maths badly: a video explains pot odds once, then the
player faces a real decision with no way to check whether the instinct is right.
The gap is deliberate practice with immediate, specific feedback — and a record
that shows which part of the maths is weak.

## Who it is for

A recreational player who plays once or twice a week and will spend two minutes
in a queue, not forty minutes in a course. They know the rules and the hand
rankings; they do not trust their mental arithmetic under pressure.

## Success metrics

| Metric | Target | How it is measured |
| --- | --- | --- |
| Session completion | ≥ 70% of started sessions finish 10 questions | `drill` reaches `summary` |
| Accuracy improvement | +10 points on a track within 5 sessions | attempt log per track |
| Return rate | ≥ 30% of learners return within 7 days | streak days |
| Time to first question | < 10s from cold start | onboarding + boot gate |

These are product metrics, not analytics in this build: the attempt log carries
everything except the return rate.

## Scope

**In:** six drill tracks, 17 lessons with a glossary, range explorer for six
positions and four actions, odds calculator with a random or exact villain, local
progress with levels, streak and per-track accuracy, light and dark themes,
keyboard-driven command palette on web, an inspector for agent-readable state.

**Out (deliberately):** accounts and sync, social or leaderboards, hand history
import, solver integration, card visuals with real suits' colours, tour/paywall.
Each of these is a product, not a screen; the seams for them are named in
`docs/architecture.md`.

## The session

1. Home suggests the weakest track, or equity for a new learner.
2. Ten questions, one at a time. Answering locks the question, shows the reason,
   then advances.
3. The summary shows accuracy, correct and missed, XP earned.
4. The attempt log updates the home screen, streak and per-track mastery.

A session must never: score the same question twice, allow an answer in a reveal
state, or show a summary before the last question. Those are machine guarantees,
not implementation details.

### The session surface

The drill is the product, so it is the one screen that never scrolls. Progress
sits at the top, the question is asked in one line, the evidence (a table, a
hand, a price) sits under it, and the answer controls are in the footer where a
thumb already is. When an answer lands, the verdict takes the place of the
options — the correct option by name, the reason, and one next action — so the
screen is never in two states at once, in the machine or in the layout. On the
web, `1`–`4` answer and `enter` advances; every control also works with a mouse
and a screen reader.

## Interaction specification

| Scenario | Machine | Expected behaviour |
| --- | --- | --- |
| Double-tap an option | `drill` | Second `ANSWER` ignored; one attempt recorded |
| Tap next before answering | `drill` | No transition; button is not rendered in `asking` |
| Back through a lesson after skipping | `lesson` | Returns the previously visited step, not index −1 |
| Open the glossary mid-lesson | `lesson` | Closing resumes the exact step (deep history) |
| Tap a card already on the table | `oddsLab` | Rejected state for 900ms; the card is not placed twice |
| Edit the board with a result visible | `oddsLab` | Result is cleared; no stale equity |
| Run a command, then press enter again | `command` | Ignored in `executing`; closes after 180ms |
| Change position with a cell selected | `rangeExplorer` | Selection clears; header and grid always agree |
| Local storage fails at launch | `boot` | Degraded screen with retry; no data screen mounts |

## UX acceptance criteria

- Every drill shows the price of the decision in the same units a player uses
  (bb, %, combos), never mixed.
- Feedback appears within one frame of the answer and states the correct option
  and the reasoning.
- A miss is recoverable: you can read why and continue without losing the session.
- All primary controls are reachable with a thumb; secondary actions are not
  competing for the same weight.
- The product is legible in direct light (light theme) and in the dark (dark
  theme) with the same hierarchy.
- Nothing important depends on colour.

## DX acceptance criteria

- A new screen is one file, composed from primitives, with no local style system.
- A new drill is one pure function plus one track entry.
- A new machine is registered and documented in the same commit; CI fails if the
  docs drift.
- `npm run check` is the whole gate and takes seconds.

## AX acceptance criteria

- `getAgentCatalog()` describes states, events, and guarantees in JSON.
- `getSessionState()` reports the live state of every mounted machine.
- Both are rendered by `/inspector`; there is no second representation to rot.
- Every machine action has a stable name an agent can send.
