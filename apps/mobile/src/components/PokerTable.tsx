import React from 'react';
import { View } from 'react-native';
import { Text, useTheme } from '@poker/design';
import type { Card } from '@poker/domain';
import { CardRow, type CardSize } from './PlayingCard';

/**
 * The table is a diagram, not a felt-and-neon illustration.
 *
 * In a trainer, the table carries meaning: whose seat, what is on the board, how
 * big the pot is. A hairline stadium with two seats does that with less ink than
 * a rendered poker room, and it stays legible in both appearances.
 */

export interface TableSeat {
  readonly id: string;
  readonly label: string;
  readonly cards?: readonly Card[];
  /** 0..1 around an ellipse, 0 at the top. */
  readonly angle: number;
  readonly value?: string;
  readonly active?: boolean;
}

export interface PokerTableProps {
  readonly board: readonly Card[];
  readonly seats: readonly TableSeat[];
  readonly pot?: number;
  readonly caption?: string;
  readonly cardSize?: CardSize;
  readonly height?: number;
  /** Dims the board, for a question about hole cards only. */
  readonly hideBoard?: boolean;
}

export function PokerTable({ board, seats, pot, caption, cardSize = 'sm', height = 300, hideBoard }: PokerTableProps) {
  const theme = useTheme();
  const c = theme.colors;

  return (
    <View
      accessibilityLabel={caption ? `poker table, ${caption}` : 'poker table'}
      style={{ height, justifyContent: 'center', alignItems: 'center', position: 'relative' }}
    >
      <View
        style={{
          position: 'absolute',
          left: '6%',
          right: '6%',
          top: '12%',
          bottom: '12%',
          borderRadius: 999,
          backgroundColor: c.surfaceSunken,
          borderWidth: 1,
          borderColor: c.border,
        }}
      />

      {seats.map((seat) => {
        const angle = (seat.angle % 360) * (Math.PI / 180);
        const x = 50 + Math.cos(angle) * 37;
        const y = 50 + Math.sin(angle) * 30;
        return (
          <View
            key={seat.id}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: `${y}%`,
              transform: [{ translateX: -34 }, { translateY: -36 }],
              alignItems: 'center',
              gap: 6,
              width: 68,
            }}
          >
            {seat.cards && seat.cards.length > 0 ? (
              <CardRow cards={seat.cards} size={cardSize} highlight={seat.active ? seat.cards : undefined} />
            ) : null}
            <View
              style={{
                minWidth: 44,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: seat.active ? c.surfaceInverse : c.surface,
                borderWidth: 1,
                borderColor: seat.active ? c.surfaceInverse : c.border,
                alignItems: 'center',
              }}
            >
              <Text variant="micro" caps tone={seat.active ? 'inverse' : 'secondary'}>
                {seat.label}
              </Text>
              {seat.value ? (
                <Text variant="micro" tone={seat.active ? 'inverse' : 'tertiary'}>
                  {seat.value}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}

      {pot !== undefined ? (
        <View
          style={{
            position: 'absolute',
            left: '8%',
            top: '10%',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Text variant="micro" caps tone="secondary">
            pot {pot} bb
          </Text>
        </View>
      ) : null}

      <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
        {hideBoard ? null : <CardRow cards={board} size={cardSize} placeholder={board.length === 0 ? 0 : 5} />}
        {caption ? (
          <Text variant="caption" tone="tertiary" align="center">
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
