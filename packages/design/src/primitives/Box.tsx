import React from 'react';
import { ViewStyle, View } from 'react-native';
import { useTheme } from '../theme';
import { RADII, space, type RadiusKey } from '../tokens';

/**
 * Box is a layout primitive that uses semantic space and radius tokens.
 * All styling comes from tokens, never arbitrary values.
 */
export interface BoxProps {
  /** Semantic space step. */
  step?: number;
  /** Custom style override. */
  style?: ViewStyle;
  /** Border radius key from the RADII scale. */
  radius?: RadiusKey;
  /** Appearance: 'light' or 'dark'. */
  appearance?: 'light' | 'dark';
  /** Whether to apply focus ring. */
  focusRing?: boolean;
  /** Content inside the box. */
  children?: React.ReactNode;
}

/**
 * A layout primitive that uses token-driven spacing and radii.
 * This is the foundation for all other UI elements.
 */
export const Box = React.forwardRef<React.ComponentRef<typeof View>, BoxProps>(({ step, radius: radiusKey, appearance, style, focusRing = false, children }, ref) => {
  const { colors, layout } = useTheme(appearance);
  const spacing = step !== undefined ? space(step) : layout.gutter;

  return (
    <View
      ref={ref}
      style={[
        {
          padding: spacing,
          backgroundColor: colors.surface,
          ...(radiusKey && { borderRadius: RADII[radiusKey] }),
          ...(focusRing && { borderWidth: 2, borderColor: colors.focus }),
          ...style,
        },
      ]}
    >
      {children}
    </View>
  );
});

Box.displayName = 'Box';