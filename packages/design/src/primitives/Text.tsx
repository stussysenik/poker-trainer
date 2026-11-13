import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { TYPE, type TypeVariant } from '../tokens';
import { toneColor, useTheme, type Tone } from '../theme';

/**
 * Text carries the type ramp. Screens pick a variant; they never set fontSize.
 * Tracking, leading and weight travel together as one decision.
 */

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  tone?: Tone;
  align?: TextStyle['textAlign'];
  /** Uppercase micro-labels. Tracking is already baked into the ramp. */
  caps?: boolean;
  /** Tabular figures for anything that updates, so numbers do not jitter. */
  tabular?: boolean;
  /** Monospace-like numerals for the big readouts. */
  numeric?: boolean;
}

export function Text({
  variant = 'body',
  tone = 'default',
  align,
  caps,
  tabular = true,
  numeric,
  style,
  children,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const token = TYPE[variant];

  return (
    <RNText
      {...rest}
      style={[
        {
          fontSize: token.size,
          lineHeight: token.lineHeight,
          letterSpacing: token.tracking,
          fontWeight: token.weight,
          color: toneColor(theme, tone),
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
          ...(numeric ? { fontFamily: 'ui-monospace' } : null),
        },
        caps ? { textTransform: 'uppercase', letterSpacing: token.tracking + 0.4 } : null,
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
