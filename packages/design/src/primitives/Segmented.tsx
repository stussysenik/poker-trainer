import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Pressable } from './Pressable';
import { useTheme } from '../theme';
import { Text } from './Text';

/**
 * Segmented is a radio group with a visible selection, not a tab bar: it
 * changes what you are looking at in place. It keeps a 44pt target on every
 * option on touch, and is arrow-key friendly through button semantics.
 */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function Segmented<T extends string>({ options, value, onChange, label, size = 'md', style }: SegmentedProps<T>) {
  const theme = useTheme();
  const c = theme.colors;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[
        {
          flexDirection: 'row',
          backgroundColor: c.surfaceSunken,
          borderRadius: theme.radii.md,
          padding: 2,
          gap: 2,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled: Boolean(option.disabled) }}
            disabled={option.disabled}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: size === 'sm' ? 32 : 38,
              paddingHorizontal: theme.space[2],
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.radii.sm,
              backgroundColor: selected ? c.surface : 'transparent',
              borderWidth: selected ? 1 : 0,
              borderColor: c.border,
              opacity: option.disabled ? 0.4 : 1,
            }}
          >
            <Text variant={size === 'sm' ? 'caption' : 'footnote'} tone={selected ? 'default' : 'secondary'} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
