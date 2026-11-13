/**
 * @poker/design — the product's visual contract.
 *
 * Tokens are numbers. Themes are roles. Primitives are the only place those two
 * meet. A screen that imports tokens instead of primitives is a review finding,
 * because it means the design system failed to offer the thing it needed.
 */

export { NEUTRALS, SPACE, RADII, TYPE, MOTION, LAYOUT, MARK_OPACITY, neutral, space, markOpacity } from './tokens';
export type { Appearance, SpaceStep, RadiusKey, TypeVariant, TypeToken } from './tokens';

export { createTheme, lightTheme, darkTheme, themeFor, toneColor, useTheme, serializeTheme } from './theme';
export type { Theme, ThemeOptions, ThemeColors, ColorRole, Tone } from './theme';

export { ThemeProvider, useReducedMotion } from './providers';
export type { AppearancePreference } from './providers';

export { Box, Stack, Inline } from './primitives/Box';
export type { BoxProps, BgTone } from './primitives/Box';

export { Text } from './primitives/Text';
export type { TextProps } from './primitives/Text';

export { Pressable } from './primitives/Pressable';
export type { PressableProps } from 'react-native';

export { Button, IconButton } from './primitives/Button';
export type { ButtonProps, ButtonVariant, ButtonSize, IconButtonProps } from './primitives/Button';

export { Row, Hairline } from './primitives/Row';
export type { RowProps, HairlineProps } from './primitives/Row';

export { Segmented } from './primitives/Segmented';
export type { SegmentedProps, SegmentedOption } from './primitives/Segmented';

export { Stat, Meter, Tag } from './primitives/Data';
export type { StatProps, MeterProps } from './primitives/Data';

export { Glyph } from './primitives/Glyph';
export type { GlyphName, GlyphProps } from './primitives/Glyph';

export { Screen } from './primitives/Screen';
export type { ScreenProps } from './primitives/Screen';
