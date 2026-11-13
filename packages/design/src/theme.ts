import { createContext, useContext } from 'react';
import { LAYOUT, MOTION, NEUTRALS, RADII, SPACE, TYPE, type Appearance } from './tokens';

/**
 * A theme is a semantic role map, not a palette dump.
 *
 * Components ask for `text.secondary`; they never ask for "grey 9". Restyling
 * the product — brand accent, warm paper, high contrast — happens here and
 * nowhere else, which is what makes the design system a primitive rather than
 * a convention people remember to follow.
 */

export type ColorRole =
  | 'canvas'
  | 'surface'
  | 'surfaceSunken'
  | 'surfaceInverse'
  | 'text'
  | 'textSecondary'
  | 'textTertiary'
  | 'textInverse'
  | 'border'
  | 'borderStrong'
  | 'focus'
  | 'accent'
  | 'onAccent'
  | 'positive'
  | 'negative';

export type Tone = 'default' | 'secondary' | 'tertiary' | 'inverse' | 'accent' | 'positive' | 'negative';

export interface ThemeColors extends Record<ColorRole, string> {}

export interface Theme {
  readonly appearance: Appearance;
  readonly colors: ThemeColors;
  readonly space: typeof SPACE;
  readonly radii: typeof RADII;
  readonly type: typeof TYPE;
  readonly motion: typeof MOTION;
  readonly layout: typeof LAYOUT;
}

export interface ThemeOptions {
  readonly appearance?: Appearance;
  /** One accent for the whole product. Omit it and the product is pure ink. */
  readonly accent?: string;
  readonly onAccent?: string;
  /** Replace the neutral ramp entirely — a warm paper theme, a terminal theme. */
  readonly neutrals?: readonly string[];
  /** Semantic marks for right/wrong. Default to ink so the base product is monochrome. */
  readonly positive?: string;
  readonly negative?: string;
}

function clampStep(ramp: readonly string[], step: number): string {
  return ramp[Math.min(Math.max(step, 1), ramp.length) - 1] ?? ramp[0] ?? '#000000';
}

function colorsFor(appearance: Appearance, options: ThemeOptions): ThemeColors {
  const ramp = options.neutrals ?? NEUTRALS[appearance];
  const step = (n: number) => clampStep(ramp, n);
  const ink = step(12);
  const paper = step(1);
  const accent = options.accent ?? ink;
  const onAccent = options.onAccent ?? paper;

  if (appearance === 'light') {
    return {
      canvas: paper,
      surface: '#ffffff',
      surfaceSunken: step(3),
      surfaceInverse: ink,
      text: ink,
      textSecondary: step(10),
      textTertiary: step(8),
      textInverse: paper,
      border: step(6),
      borderStrong: step(8),
      focus: ink,
      accent,
      onAccent,
      positive: options.positive ?? ink,
      negative: options.negative ?? ink,
    };
  }

  return {
    canvas: paper,
    surface: step(3),
    surfaceSunken: step(2),
    surfaceInverse: step(12),
    text: ink,
    textSecondary: step(10),
    textTertiary: step(9),
    textInverse: paper,
    border: step(6),
    borderStrong: step(8),
    focus: ink,
    accent,
    onAccent,
    positive: options.positive ?? ink,
    negative: options.negative ?? ink,
  };
}

export function createTheme(options: ThemeOptions = {}): Theme {
  const appearance = options.appearance ?? 'light';
  return {
    appearance,
    colors: colorsFor(appearance, options),
    space: SPACE,
    radii: RADII,
    type: TYPE,
    motion: MOTION,
    layout: LAYOUT,
  };
}

export const lightTheme = createTheme({ appearance: 'light' });
export const darkTheme = createTheme({ appearance: 'dark' });

export function themeFor(scheme: Appearance | null | undefined): Theme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

/** The tone a piece of text should take. Kept aligned with `Text`'s `tone` prop. */
export function toneColor(theme: Theme, tone: Tone = 'default'): string {
  const c = theme.colors;
  switch (tone) {
    case 'secondary':
      return c.textSecondary;
    case 'tertiary':
      return c.textTertiary;
    case 'inverse':
      return c.textInverse;
    case 'accent':
      return c.accent;
    case 'positive':
      return c.positive;
    case 'negative':
      return c.negative;
    default:
      return c.text;
  }
}

const ThemeContext = createContext<Theme>(lightTheme);

export const ThemeContextProvider = ThemeContext.Provider;

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** JSON-safe description of the system. Consumed by the inspector and by agents. */
export function serializeTheme(theme: Theme): Record<string, unknown> {
  return {
    appearance: theme.appearance,
    colors: theme.colors,
    space: theme.space,
    radii: theme.radii,
    type: theme.type,
    motion: theme.motion,
    layout: theme.layout,
  };
}
