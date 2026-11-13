import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';
import type { SpaceStep } from '../tokens';

/** A stat block: micro label, one number, optional caption. Used across home and results. */
export interface StatProps {
  label: string;
  value: string;
  detail?: string;
  align?: 'start' | 'end';
  size?: 'md' | 'lg' | 'xl';
}

export function Stat({ label, value, detail, align = 'start', size = 'lg' }: StatProps) {
  const variant = size === 'xl' ? 'display' : size === 'lg' ? 'title2' : 'title';
  return (
    <View style={{ alignItems: align === 'end' ? 'flex-end' : 'flex-start', gap: 2 }}>
      <Text variant="micro" tone="tertiary" caps>
        {label}
      </Text>
      <Text variant={variant} tabular>
        {value}
      </Text>
      {detail ? (
        <Text variant="caption" tone="tertiary">
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

/** A thin measure. Width is the only thing that moves, so it animates cheaply. */
export interface MeterProps {
  /** 0..1 */
  value: number;
  label: string;
  detail?: string;
  height?: number;
  gap?: SpaceStep;
}

export function Meter({ value, label, detail, height = 4 }: MeterProps) {
  const theme = useTheme();
  const clamped = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ gap: theme.space[2] }}
    >
      {(label || detail) && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="caption" tone="secondary">
            {label}
          </Text>
          {detail ? (
            <Text variant="caption" tone="tertiary">
              {detail}
            </Text>
          ) : null}
        </View>
      )}
      <View style={{ height, backgroundColor: theme.colors.surfaceSunken, borderRadius: height }}>
        <View
          style={{
            width: `${clamped * 100}%`,
            height,
            borderRadius: height,
            backgroundColor: theme.colors.text,
          }}
        />
      </View>
    </View>
  );
}

/** A small label. Monochrome by default; semantic tones are opt-in. */
export function Tag({ children, tone = 'neutral' }: { children: string; tone?: 'neutral' | 'inverse' | 'outline' }) {
  const theme = useTheme();
  const c = theme.colors;
  const bg = tone === 'inverse' ? c.surfaceInverse : tone === 'outline' ? 'transparent' : c.surfaceSunken;
  const fg = tone === 'inverse' ? c.textInverse : c.textSecondary;
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: bg,
        borderWidth: tone === 'outline' ? 1 : 0,
        borderColor: c.border,
        paddingHorizontal: theme.space[2],
        paddingVertical: 3,
        borderRadius: theme.radii.pill,
      }}
    >
      <Text variant="micro" caps style={{ color: fg }}>
        {children}
      </Text>
    </View>
  );
}
