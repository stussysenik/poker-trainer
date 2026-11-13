import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { createTheme, ThemeContextProvider, type Theme, type ThemeOptions } from './theme';
import type { Appearance } from './tokens';

/**
 * ThemeProvider resolves appearance once, at the top of the tree.
 *
 * Preference > system > light, and reduced motion is tracked here so every
 * motion decision downstream can ask one hook instead of each component
 * subscribing to the platform separately.
 */

export type AppearancePreference = Appearance | 'system';

export interface ThemeProviderProps {
  children: React.ReactNode;
  preference?: AppearancePreference;
  accent?: string;
  positive?: string;
  negative?: string;
}

export function ThemeProvider({ children, preference = 'system', accent, positive, negative }: ThemeProviderProps) {
  const system = useColorScheme();
  const appearance: Appearance = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const theme = useMemo<Theme>(() => {
    const options: ThemeOptions = { appearance, accent, positive, negative };
    return createTheme(options);
  }, [appearance, accent, positive, negative]);

  return <ThemeContextProvider value={theme}>{children}</ThemeContextProvider>;
}

/** Single source for motion accessibility. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (alive) setReduced(on);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
