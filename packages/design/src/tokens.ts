/**
 * Tokens are the only place numbers live. Components pick from these scales,
 * never from arbitrary values — that is what keeps a black-and-white product
 * looking intentional instead of merely colourless.
 *
 * The spacing scale is a 4pt grid with a 2pt half-step; type sizes follow a
 * near-modular ramp rather than ad-hoc pixel values.
 */

/** 12-step neutral ramp, Radix-shaped but anchored on true black for dark. */
export const NEUTRALS = {
  light: [
    '#fcfcfc',
    '#f8f8f8',
    '#f1f1f1',
    '#e9e9e9',
    '#e1e1e1',
    '#d9d9d9',
    '#cecece',
    '#bbbbbb',
    '#8d8d8d',
    '#838383',
    '#646464',
    '#1c1c1c',
  ],
  dark: [
    '#000000',
    '#0a0a0a',
    '#111111',
    '#171717',
    '#1f1f1f',
    '#272727',
    '#363636',
    '#4d4d4d',
    '#6a6a6a',
    '#8f8f8f',
    '#b4b4b4',
    '#f2f2f2',
  ],
} as const;

/** Opacity ramp for data marks, so a heatmap reads without introducing colour. */
export const MARK_OPACITY = [0.1, 0.28, 0.5, 0.72, 1] as const;

/** Returns points for a step; useful for imperative math (gestures, layout). */
export function neutral(step: number, appearance: 'light' | 'dark' = 'light'): string {
  return NEUTRALS[appearance][step - 1] ?? NEUTRALS[appearance][0];
}

/** Opacity for a count, clamped to the ramp length. */
export function markOpacity(count: number): number {
  return MARK_OPACITY[Math.min(Math.max(count, 0), MARK_OPACITY.length - 1)] ?? 0;
}

/**
 * Spacing scale is a 4pt grid with a 2pt half-step.
 * Steps 0-11 correspond to 0px, 2px, 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px, 96px, 128px
 */
export const SPACING_STEPS = [0, 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128] as const;
export type SpaceStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** Returns spacing for a step; useful for imperative math. */
export function space(step: number): number {
  return SPACING_STEPS[step] ?? 0;
}

/** Radii scale - Radix-like, no shadows. */
export const RADII = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 20,
  full: 999,
} as const;
export type RadiusKey = keyof typeof RADII;

/** Typography token. */
export interface TypeToken {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
  readonly weight: '300' | '400' | '500' | '600';
}

/** Type scale following a near-modular ramp. */
export const TYPE = {
  micro: { fontSize: 10, lineHeight: 13, letterSpacing: 0.5, weight: '400' },
  caption: { fontSize: 11, lineHeight: 14, letterSpacing: 0.5, weight: '400' },
  small: { fontSize: 12, lineHeight: 16, letterSpacing: 0.3, weight: '400' },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0.2, weight: '500' },
  body: { fontSize: 14, lineHeight: 20, letterSpacing: 0.1, weight: '400' },
  title: { fontSize: 17, lineHeight: 24, letterSpacing: -0.2, weight: '500' },
  heading: { fontSize: 22, lineHeight: 28, letterSpacing: -0.4, weight: '500' },
  statement: { fontSize: 26, lineHeight: 32, letterSpacing: -0.6, weight: '400' },
  numeral: { fontSize: 48, lineHeight: 52, letterSpacing: -2.0, weight: '500' },
  oversized: { fontSize: 64, lineHeight: 68, letterSpacing: -3.0, weight: '300' },
} as const;

/** A type variant for programmatic access. */
export type TypeVariant = keyof typeof TYPE;

/** Motion durations and easing curves - deterministic, accessible. */
export const MOTION = {
  duration: {
    instant: 0,
    fast: 120,
    base: 200,
    slow: 320,
    deliberate: 520,
  },
  easing: {
    standard: [0.2, 0, 0, 1],
    emphasized: [0.2, 0.8, 0.2, 1],
    exit: [0.4, 0, 1, 1],
  },
  spring: {
    rest: { damping: 26, stiffness: 280, mass: 0.9 },
    commit: { damping: 30, stiffness: 220, mass: 1 },
  },
} as const;

/** Layout constants adapted for poker UI. */
export const LAYOUT = {
  /** Maximum width for poker content before calm breaks down. */
  contentMaxWidth: 420,
  gutter: 16,
  headerHeight: 56,
  sectionHeaderHeight: 44,
  buttonHeight: 48,
  inputHeight: 44,
  /** The minimum touch target: 44pt square. */
  controlHeight: 44,
  iconSize: 20,
  iconSmall: 16,
  /** Card and chip dimensions visual guidelines. */
  cardHeight: 68,
  cardWidth: 96,
  chipSize: 32,
  chipStackHeight: 40,
} as const;