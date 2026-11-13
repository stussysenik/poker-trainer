# Design system

The system is deliberately small: one neutral ramp, one spacing grid, one type
scale, one accent slot. Everything in the product is a composition of those.

## Principles

1. **Monochrome first, restyleable by design.** The base product uses ink on
   paper. The theme exposes an accent and semantic marks; a brand can supply
   three values and own the product's colour without touching a component.
2. **Mathematical, not artisanal.** Spacing is a 4pt grid with a 2pt half-step.
   Type is a named ramp. Radii stop at 16 except pills. A designer can predict
   the result of a change without opening the app.
3. **Separation by space, weight and inversion.** No shadows. Borders are
   hairlines. A black surface is how the product says "this is the primary thing".
4. **Scandinavian restraint.** Generous margins, few rules, no decoration that
   does not carry information. Every mark on screen is either content or an
   affordance.

## Tokens

| Token | Values |
| --- | --- |
| `NEUTRALS` | 12 steps per appearance, Radix-shaped, anchored on true black for dark |
| `SPACE` | 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 |
| `RADII` | 0, 3, 5, 8, 12, 16, pill |
| `TYPE` | micro 10 → numeral 56, each with size/line-height/tracking/weight |
| `MOTION` | 120 / 180 / 260 / 420ms, three easing curves, 24ms stagger |
| `LAYOUT` | content 480, gutter 20, control 44/52, header 48 |

## Roles

Components ask for roles, never steps:

`canvas · surface · surfaceSunken · surfaceInverse · text · textSecondary ·
textTertiary · textInverse · border · borderStrong · focus · accent · onAccent ·
positive · negative`

`positive` and `negative` default to ink. In a drill, correctness is carried by a
glyph and a word, not by green: colour is the optional layer, never the only one.

## Primitives

- **Screen** — safe areas, header, content axis, optional footer. The only place
  horizontal padding exists.
- **Box** — token-step layout props (`p`, `px`, `gap`, `radius`, `bg`). This is
  the Tachyons idea: a closed vocabulary that composes.
- **Text** — the type ramp. `caps` for micro-labels, `tabular` by default so live
  numbers do not shift.
- **Button / IconButton** — five intents, explicit press/focus/disabled. Disabled
  is a different surface, not a faded one.
- **Row** — the single list unit: title, detail, value, one affordance.
- **Segmented** — radio group with a visible selection, 44pt targets.
- **Meter / Stat / Tag / Hairline** — data furniture.
- **Glyph** — chevrons, arrows, check, close, plus drawn from views. No icon
  font, no icon package; strokes inherit the text colour.

## Product-specific surfaces

- **PlayingCard** — the one always-light surface. Suits are unicode shapes in
  ink, so a colour-blind player reads the same board as everyone else.
- **PokerTable** — a hairline stadium with seats. A diagram, not an illustration.
- **RangeGrid** — 169 cells, raise is ink, fold is paper. Measured once, then
  proportional.

## Type and copy

- Large numerals are the product's voice: level, equity, accuracy. They use
  tabular figures and negative tracking.
- Copy is lower-case, calm and specific. No exclamation marks. "you need 25%" not
  "You need to call 25% of the time!".
- Empty states say what will happen, not that something is missing.

## Accessibility

- Every control has a role, a label and a state.
- 44pt minimum target (`LAYOUT.controlHeight`); icon buttons use `hitSlop`.
- Focus is a real border colour, not a browser default.
- Disabled state includes a non-colour cue (surface change plus copy).
- `useReducedMotion` is available; motion is never the only carrier of meaning.
- Contrast: primary text is #111 on #fcfcfc (light) and #f5f5f5 on #000 (dark);
  tertiary text is used for metadata only, never for the only copy on a control.

## Adding to the system

Add a token, add the role, add the primitive, then use it in at least two places.
One use is a component; two uses is a pattern; three is a system.
