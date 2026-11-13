import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Text, useTheme, Pressable } from '@poker/design';
import { Glyph } from '@poker/design';

/**
 * A section is an eyebrow, a rule of space, and content.
 * There is no card shadow anywhere: grouping is a hairline and a gap, which is
 * what makes a black-and-white surface read as calm instead of flat.
 */
export function Section({
  title,
  action,
  onAction,
  children,
  gap = 3,
  style,
}: {
  title?: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
  gap?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  return (
    <View style={[{ gap: 8 }, style]}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 24 }}>
          <Text variant="micro" tone="tertiary" caps>
            {title}
          </Text>
          {action && onAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={action}
              onPress={onAction}
              hitSlop={8}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <Text variant="caption" tone="secondary">
                {action}
              </Text>
              <Glyph name="chevronRight" size={10} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View style={{ gap: theme.space[gap] }}>{children}</View>
    </View>
  );
}

/** A bordered panel. The border is the only elevation in the system. */
export function Panel({
  children,
  tone = 'surface',
  style,
}: {
  children: React.ReactNode;
  tone?: 'surface' | 'sunken' | 'inverse' | 'canvas';
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const backgrounds = {
    surface: theme.colors.surface,
    sunken: theme.colors.surfaceSunken,
    inverse: theme.colors.surfaceInverse,
    canvas: theme.colors.canvas,
  } as const;
  return (
    <View
      style={[
        {
          backgroundColor: backgrounds[tone],
          borderRadius: theme.radii.lg,
          borderWidth: tone === 'inverse' ? 0 : 1,
          borderColor: theme.colors.border,
          padding: theme.space[5],
          gap: theme.space[4],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
