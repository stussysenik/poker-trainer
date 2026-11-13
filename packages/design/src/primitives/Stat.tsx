import React from 'react';
import { View, Text as RNText, ViewStyle, TextStyle } from 'react-native';
import { useTheme, type ColorRole } from '../theme';
import { TYPE } from '../tokens';

/**
 * Stat primitive - displays a statistic number with a label.
 * Used for poker-relevant stats like win rate, ROI, hands played, etc.
 */
export interface StatProps {
  /** The numeric stat value. */
  value: string | number;
  /** The label/description below the value. */
  label: string;
  /** The color role for the value. */
  valueColor?: ColorRole;
  /** The color role for the label. */
  labelColor?: ColorRole;
  /** Appearance: 'light' or 'dark'. */
  appearance?: 'light' | 'dark';
  /** Custom style overrides. */
  style?: ViewStyle;
}

/**
 * A stat display primitive for poker statistics.
 */
export const Stat = React.forwardRef<View, StatProps>(({ value, label, valueColor, labelColor, appearance, style, }) => {
  const { colors } = useTheme(appearance);

  const valueColorValue = valueColor !== undefined ? colors[valueColor] : colors.text;
  const labelColorValue = labelColor !== undefined ? colors[labelColor] : colors.textMuted;

  return (
    <View style={style}>
      <RNText
        style={[
          {
            fontSize: TYPE.oversized.fontSize,
            lineHeight: TYPE.oversized.lineHeight,
            fontWeight: TYPE.oversized.weight,
            color: valueColorValue,
            marginBottom: 8,
          },
        ]}
      >
        {typeof value === 'number' ? value.toLocaleString() : value}
      </RNText>
      <RNText
        style={[
          {
            fontSize: TYPE.caption.fontSize,
            lineHeight: TYPE.caption.lineHeight,
            fontWeight: TYPE.caption.weight,
            color: labelColorValue,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          },
        ]}
      >
        {label}
      </RNText>
    </View>
  );
});

Stat.displayName = 'Stat';