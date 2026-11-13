import React, { useState } from 'react';
import { View } from 'react-native';
import { Text, useTheme, Pressable } from '@poker/design';
import { GRID_RANKS, cellLabel, parseRange, type RangeAction } from '@poker/domain';

/**
 * 169 hands on one canvas.
 *
 * Raise is ink, fold is paper. Nothing else is needed: the grid is a heatmap of
 * one decision, and adding a second hue would only make the pattern harder to
 * read at a glance. Cell size is measured, so the same component is correct on a
 * phone and on a laptop.
 */

export interface RangeGridProps {
  notation: string;
  onSelect?: (hand: string) => void;
  inspected?: string | null;
}

export function RangeGrid({ notation, onSelect, inspected }: RangeGridProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [width, setWidth] = useState(0);
  const hands = parseRange(notation);

  const gap = 2;
  const cell = width > 0 ? (width - gap * 12) / 13 : 0;
  const fontSize = Math.max(7, Math.min(11, cell * 0.37));

  const actionFor = (label: string): RangeAction => (hands.has(label) ? 'raise' : 'fold');

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ gap, alignSelf: 'stretch' }}
      accessibilityLabel="starting hand grid"
    >
      {GRID_RANKS.map((_, row) => (
        <View key={`row-${row}`} style={{ flexDirection: 'row', gap }}>
          {GRID_RANKS.map((__, column) => {
            const label = cellLabel(row, column);
            const action = actionFor(label);
            const selected = inspected === label;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${action === 'raise' ? 'in range' : 'fold'}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect?.(label)}
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: action === 'raise' ? c.surfaceInverse : c.canvas,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? c.focus : action === 'raise' ? c.surfaceInverse : c.border,
                }}
              >
                <Text
                  style={{
                    fontSize,
                    fontWeight: action === 'raise' ? '600' : '400',
                    color: action === 'raise' ? c.textInverse : c.textTertiary,
                    letterSpacing: -0.2,
                  }}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
