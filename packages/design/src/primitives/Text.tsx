import React from 'react';
import { TextStyle, Text as RNText } from 'react-native';
import { useTheme, type ColorRole } from '../theme';
import { TYPE } from '../tokens';

/**
 * Text primitive - uses token-driven typography.
 * All text sizes come from the TYPE scale.
 */
export interface TextProps {
  /** Type variant key (micro, caption, body, title, heading, etc.). */
  variant?: keyof typeof TYPE;
  /** Custom font size override. */
  fontSize?: number;
  /** Custom line height override. */
  lineHeight?: number;
  /** Letter spacing override. */
  letterSpacing?: number;
  /** Font weight. */
  weight?: '300' | '400' | '500' | '600';
  /** Semantic color role. */
  color?: ColorRole;
  /** Custom style override. */
  style?: TextStyle;
  /** Appearance: 'light' or 'dark'. */
  appearance?: 'light' | 'dark';
  /** Text content. */
  children?: React.ReactNode;
}

/**
 * A text primitive that uses token-driven typography.
 * Components should always ask for semantic roles, never raw colors.
 */
export const Text = React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>(({ variant, fontSize, lineHeight, letterSpacing, weight, color, appearance, style, children }, ref) => {
  const { colors } = useTheme(appearance);
  const typeScale = variant ? TYPE[variant] : TYPE.body;

  const computedFontSize = fontSize ?? typeScale.fontSize;
  const computedLineHeight = lineHeight ?? typeScale.lineHeight;
  const computedLetterSpacing = letterSpacing !== undefined ? letterSpacing : typeScale.letterSpacing;
  const computedWeight = weight ?? typeScale.weight;

  const colorValue = color !== undefined ? colors[color] : colors.text;

  return (
    <RNText
      ref={ref}
      style={[
        {
          fontSize: computedFontSize,
          lineHeight: computedLineHeight,
          letterSpacing: computedLetterSpacing,
          fontWeight: computedWeight,
          color: colorValue,
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
});

Text.displayName = 'Text';