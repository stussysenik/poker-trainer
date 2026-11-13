import React, { useState } from 'react';
import { View, type PressableProps } from 'react-native';
import { Pressable } from './Pressable';
import { useTheme } from '../theme';
import { Text } from './Text';
import { Glyph } from './Glyph';

/**
 * Row is the product's single list unit: a label, an optional detail, an
 * optional value, and one affordance. Settings, lessons, tracks and results all
 * use it, which is why the app feels like one object instead of nine screens.
 */

export interface RowProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  detail?: string;
  /** Right-aligned value, e.g. "16.6%" or "3 of 14". */
  value?: string;
  /** Leading content: a numeral, a swatch, a card. */
  leading?: React.ReactNode;
  chevron?: boolean;
  disabled?: boolean;
  /** Renders as the selected item in a group. */
  selected?: boolean;
  size?: 'md' | 'lg';
  last?: boolean;
}

export function Row({
  title,
  detail,
  value,
  leading,
  chevron,
  disabled,
  selected,
  size = 'lg',
  last,
  onPress,
  ...rest
}: RowProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[title, detail, value].filter(Boolean).join(', ')}
      accessibilityState={{ disabled: Boolean(disabled), selected: Boolean(selected) }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[4],
        minHeight: size === 'lg' ? 60 : 48,
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[4],
        backgroundColor: selected || pressed ? c.surfaceSunken : 'transparent',
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.border,
        opacity: disabled ? 0.4 : 1,
        borderWidth: focused ? 1 : 0,
        borderColor: focused ? c.focus : 'transparent',
        borderRadius: focused ? theme.radii.sm : 0,
      })}
      {...rest}
    >
      {leading ? <View style={{ minWidth: 24, alignItems: 'center' }}>{leading}</View> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        {detail ? (
          <Text variant="footnote" tone="secondary">
            {detail}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="footnote" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
      ) : null}
      {chevron ? <Glyph name="chevronRight" size={13} color={c.textTertiary} /> : null}
    </Pressable>
  );
}

export interface HairlineProps {
  /** Inset from the edges, in spacing steps. */
  inset?: number;
  strong?: boolean;
}

export function Hairline({ inset = 0, strong }: HairlineProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        height: 1,
        marginHorizontal: theme.space[inset as 0],
        backgroundColor: strong ? theme.colors.borderStrong : theme.colors.border,
      }}
    />
  );
}
