import React, { useState } from 'react';
import { ActivityIndicator, type PressableProps, type ViewStyle } from 'react-native';
import { Pressable } from './Pressable';
import { LAYOUT, RADII } from '../tokens';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Glyph } from './Glyph';

/**
 * Button: one component, five intents, every interaction state accounted for.
 * Press, hover and focus are all derived from the same pressed/focused pair, so
 * web and native behave identically instead of one being an afterthought.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  /** Optional leading glyph name rendered before the label. */
  icon?: 'check' | 'close' | 'plus' | 'arrowRight';
  loading?: boolean;
  full?: boolean;
  /** Trailing detail, e.g. a keyboard hint or a count. */
  meta?: string;
  style?: ViewStyle;
}

export function Button({
  variant = 'primary',
  size = 'lg',
  label,
  icon,
  loading,
  full,
  meta,
  disabled,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const isDisabled = Boolean(disabled) || Boolean(loading);

  const base: ViewStyle = {
    minHeight: size === 'lg' ? LAYOUT.controlHeightLarge : LAYOUT.controlHeight,
    paddingHorizontal: theme.space[5],
    borderRadius: RADII.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[2],
    alignSelf: full ? 'stretch' : 'flex-start',
    opacity: 1,
    borderWidth: variant === 'ghost' || isDisabled ? 1 : 0,
  };

  const intent: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.surfaceInverse, fg: c.textInverse },
    secondary: { bg: c.surface, fg: c.text, border: c.border },
    ghost: { bg: 'transparent', fg: c.text, border: c.border },
    quiet: { bg: pressed ? c.surfaceSunken : 'transparent', fg: c.textSecondary },
  };

  // A disabled control is not a faded version of the live one: it is a
  // different surface, with text that still passes contrast. Opacity alone
  // would leave white-on-grey.
  const colors = isDisabled
    ? { bg: c.surfaceSunken, fg: c.textTertiary, border: c.border }
    : intent[variant];
  const disabledText = isDisabled;
  const labelTone = variant === 'primary' ? 'inverse' : variant === 'quiet' ? 'secondary' : 'default';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      disabled={isDisabled}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        base,
        { backgroundColor: colors.bg, borderColor: colors.border ?? 'transparent' },
        focused ? { borderColor: c.focus, borderWidth: 1 } : null,
        variant === 'primary' && pressed ? { opacity: 0.82 } : null,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={disabledText ? c.textTertiary : variant === 'primary' ? c.textInverse : c.text} />
      ) : (
        <>
          {icon ? (
            <Glyph
              name={icon}
              size={14}
              color={disabledText ? c.textTertiary : variant === 'primary' ? c.textInverse : c.text}
            />
          ) : null}
          <Text
            variant={size === 'lg' ? 'bodyStrong' : 'footnote'}
            tone={disabledText ? 'tertiary' : labelTone}
            style={{ fontWeight: '600' }}
          >
            {label}
          </Text>
          {meta ? (
            <Text variant="caption" tone={disabledText ? 'tertiary' : variant === 'primary' ? 'inverse' : 'tertiary'}>
              {meta}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  glyph: 'chevronLeft' | 'arrowLeft' | 'close' | 'plus' | 'arrowRight';
  label: string;
  tone?: 'default' | 'inverse';
  style?: ViewStyle;
}

/** A 44pt minimum target around a 16pt glyph, with a visible focus ring. */
export function IconButton({ glyph, label, tone = 'default', style, disabled, ...rest }: IconButtonProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hitSlop={6}
      style={({ pressed }) => [
        {
          width: LAYOUT.controlHeight,
          height: LAYOUT.controlHeight,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: RADII.md,
          opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
          borderWidth: focused ? 1 : 0,
          borderColor: theme.colors.focus,
        },
        style,
      ]}
      {...rest}
    >
      <Glyph
        name={glyph}
        size={17}
        color={tone === 'inverse' ? theme.colors.textInverse : theme.colors.text}
      />
    </Pressable>
  );
}
