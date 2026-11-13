import React from 'react';
import { ViewStyle, View } from 'react-native';
import { useTheme } from '../theme';

/**
 * Hairline primitive - a 1px hairline separator.
 * Uses the hairline token for consistent 1px borders across displays.
 */
export interface HairlineProps {
  /** Appearance: 'light' or 'dark'. */
  appearance?: 'light' | 'dark';
  /** Custom style overrides. */
  style?: ViewStyle;
}

/**
 * A hairline separator that is always 1px regardless of device scale.
 */
export const Hairline = React.forwardRef<View, HairlineProps>(({ appearance, style, }) => {
  const { colors } = useTheme(appearance);

  return (
    <View
      style={[
        {
          height: 1, // hairline
          backgroundColor: colors.border,
        },
        style,
      ]}
    />
  );
});

Hairline.displayName = 'Hairline';