/**
 * Tokens are the only place raw numbers live.
 *
 * Every value is a step on a scale, never a bespoke number chosen per screen.
 * That is the whole trick behind a black-and-white product that reads as
 * deliberate rather than merely colourless: one ramp, one rhythm, no exceptions.
 */

/** 12-step neutral ramp, Radix-shaped. Light runs ink-on-paper, dark paper-on-ink. */
export const NEUTRALS = {
  light: [
    '#fcfcfc', // 1 canvas
    '#f9f9f9', // 2
    '#f0f0f0', // 3 sunken
    '#e8e8e8', // 4
    '#e0e0e0', // 5 border
    '#d9d9d9', // 6 border strong
    '#cecece', // 7
    '#b4b4b4', // 8 tertiary text
    '#8b8b8b', // 9
    '#6f6f6f', // 10 secondary text
    '#3d3d3d', // 11
    '#111111', // 12 primary text
  ],
  dark: [
    '#000000', // 1 canvas
    '#0b0b0b', // 2
    '#141414', // 3 sunken
    '#1b1b1b', // 4
    '#262626', // 5 border
    '#333333', // 6 border strong
    '#414141', // 7
    '#5c5c5c', // 8 tertiary text
    '#7d7d7d', // 9
    '#a0a0a0', // 10 secondary text
    '#c9c9c9', // 11
    '#f5f5f5', // 12 primary text
  ],
} as const;

export type Appearance = 'light' | 'dark';

/** Returns a ramp step (1-12). Out-of-range input clamps to the ramp ends. */
export function neutral(step: number, appearance: Appearance = 'light'): string {
  const ramp = NEUTRALS[appearance];
  const index = Math.min(Math.max(Math.round(step), 1), 12) - 1;
  return ramp[index] ?? ramp[0];
}

/**
 * Spacing is a 4pt grid with a 2pt half-step.
 * 0 → 0, 1 → 2, 2 → 4, 3 → 8, 4 → 12, 5 → 16, 6 → 20, 7 → 24,
 * 8 → 32, 9 → 40, 10 → 48, 11 → 64, 12 → 80, 13 → 96
 */
export const SPACE = [0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96] as const;
export type SpaceStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export function space(step: SpaceStep): number {
  return SPACE[step] ?? 0;
}

/** Radii. Nothing is fully rounded except pills and avatars, which say so explicitly. */
export const RADII = {
  none: 0,
  xs: 3,
  sm: 5,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;
export type RadiusKey = keyof typeof RADII;

export interface TypeToken {
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: '400' | '500' | '600';
}

/**
 * A restrained ramp, tuned for a phone held in one hand: comfortable measure,
 * negative tracking on the large sizes, generous leading on body copy.
 */
export const TYPE = {
  micro: { size: 10, lineHeight: 13, tracking: 0.6, weight: '500' },
  caption: { size: 12, lineHeight: 16, tracking: 0.1, weight: '400' },
  footnote: { size: 13, lineHeight: 18, tracking: 0.05, weight: '400' },
  body: { size: 15, lineHeight: 22, tracking: 0.05, weight: '400' },
  bodyStrong: { size: 15, lineHeight: 22, tracking: 0.05, weight: '600' },
  title: { size: 17, lineHeight: 24, tracking: -0.1, weight: '600' },
  headline: { size: 20, lineHeight: 26, tracking: -0.3, weight: '600' },
  title2: { size: 24, lineHeight: 30, tracking: -0.5, weight: '600' },
  title1: { size: 30, lineHeight: 36, tracking: -0.7, weight: '600' },
  display: { size: 40, lineHeight: 44, tracking: -1.2, weight: '600' },
  numeral: { size: 56, lineHeight: 56, tracking: -2.2, weight: '500' },
} as const satisfies Record<string, TypeToken>;

export type TypeVariant = keyof typeof TYPE;

/** Motion. Durations are short enough to read as response, not as animation. */
export const MOTION = {
  duration: {
    instant: 0,
    fast: 120,
    base: 180,
    slow: 260,
    deliberate: 420,
  },
  easing: {
    standard: [0.2, 0, 0, 1],
    enter: [0.05, 0.7, 0.1, 1],
    exit: [0.3, 0, 0.8, 0.15],
  },
  stagger: 24,
} as const;

/** Layout constants. One content width keeps every screen on the same axis. */
export const LAYOUT = {
  contentMaxWidth: 480,
  gutter: 20,
  headerHeight: 48,
  controlHeight: 44,
  controlHeightLarge: 52,
  iconSize: 18,
  hairline: 1,
  cardAspect: 1.4,
} as const;

/** Opacity ladder for data marks, so a heatmap reads without introducing colour. */
export const MARK_OPACITY = [0.06, 0.16, 0.32, 0.55, 0.82, 1] as const;

export function markOpacity(level: number): number {
  const index = Math.min(Math.max(Math.floor(level), 0), MARK_OPACITY.length - 1);
  return MARK_OPACITY[index] ?? 0;
}
