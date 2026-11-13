import React from 'react';
import { ViewStyle, TouchableOpacity, Text as RNText } from 'react-native';
import { useTheme } from '../theme';
import { RADII, TYPE } from '../tokens';

/**
 * Button primitive - a fully accessible button with token-driven styling.
 * Supports semantic color roles and proper touch targets.
 */
export interface ButtonProps {
  /** Semantic color role: primary, secondary, destructive, muted. */
  variant?: 'primary' | 'secondary' | 'destructive' | 'muted';
  /** Whether the button is disabled. */
  disabled?: boolean;
  /** Callback when pressed. */
  onPress?: () => void;
  /** Button label text. */
  children: React.ReactNode;
  /** Additional style overrides. */
  style?: ViewStyle;
  /** Appearance: 'light' or 'dark'. */
  appearance?: 'light' | 'dark';
  /** Full width (100%). */
  fullWidth?: boolean;
  /** Accessible label. Defaults to the label text when it is a string. */
  accessibilityLabel?: string;
}

/**
 * A button primitive with token-driven styling, proper touch targets,
 * and accessible states (hover/press/focus).
 */
export const Button = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, ButtonProps>(({ variant = 'muted', disabled, onPress, children, style, appearance, fullWidth = false, accessibilityLabel }, ref) => {
  const { colors, layout } = useTheme(appearance);

  // Determine button colors based on variant
  let bgColor: string;
  let textColor: string;
  let borderColor: string;

  switch (variant) {
    case 'primary':
      bgColor = colors.accent;
      textColor = colors.onAccent;
      borderColor = colors.accent;
      break;
    case 'secondary':
      bgColor = colors.surface;
      textColor = colors.text;
      borderColor = colors.border;
      break;
    case 'destructive':
      bgColor = colors.critical;
      textColor = colors.onAccent;
      borderColor = colors.critical;
      break;
    case 'muted':
      bgColor = colors.canvas;
      textColor = colors.textMuted;
      borderColor = colors.border;
      break;
  }

  const buttonStyle: ViewStyle[] = [
    {
      minHeight: layout.controlHeight,
      paddingVertical: 12,
      paddingHorizontal: layout.gutter * 2,
      backgroundColor: bgColor,
      borderColor: borderColor,
      borderWidth: 1,
      borderRadius: RADII.md,
      alignItems: 'center',
      justifyContent: 'center',
      ...(fullWidth && { alignSelf: 'stretch' as const }),
      ...(disabled && { opacity: 0.5 }),
    },
    ...(style ? [style] : []),
  ];

  const textStyle = {
    color: textColor,
    fontWeight: '500' as const,
    fontSize: TYPE.body.fontSize,
    lineHeight: TYPE.body.lineHeight,
  };

  return (
    <TouchableOpacity
      ref={ref}
      onPress={disabled ? undefined : onPress}
      style={buttonStyle}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (typeof children === 'string' ? children : undefined)}
      accessibilityState={disabled ? { disabled: true } : {}}
    >
      <RNText style={textStyle}>{children}</RNText>
    </TouchableOpacity>
  );
});

Button.displayName = 'Button';
