import React from 'react';
import { View } from 'react-native';
import { Text, useTheme, type TypeVariant } from '@poker/design';
import { RANK_LABELS, rankOf, suitOf, type Card, type Suit } from '@poker/domain';

/**
 * A card is the one always-light surface in the product.
 *
 * Real cards are paper; inverting them in dark mode would be a clever idea that
 * makes them harder to read. Suits are read by shape rather than colour, which
 * is how colour-blind players already read a board — so a monochrome palette
 * costs nothing in clarity.
 */

const PAPER = '#ffffff';
const INK = '#111111';

const SUIT_GLYPHS: Record<Suit, string> = { 0: '\u2660', 1: '\u2665', 2: '\u2666', 3: '\u2663' };
const SUIT_NAMES: Record<Suit, string> = { 0: 'spades', 1: 'hearts', 2: 'diamonds', 3: 'clubs' };

export function SuitMark({ suit, size = 12, color = INK }: { suit: Suit; size?: number; color?: string }) {
  return (
    <Text
      style={{
        fontSize: size * 1.2,
        lineHeight: size * 1.3,
        color,
        textAlign: 'center',
      }}
    >
      {SUIT_GLYPHS[suit]}
    </Text>
  );
}

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZES: Record<CardSize, { w: number; h: number; radius: number; rank: TypeVariant; suit: number }> = {
  xs: { w: 24, h: 32, radius: 3, rank: 'micro', suit: 8 },
  sm: { w: 32, h: 44, radius: 3, rank: 'footnote', suit: 10 },
  md: { w: 48, h: 66, radius: 5, rank: 'title', suit: 15 },
  lg: { w: 64, h: 88, radius: 6, rank: 'title1', suit: 19 },
};

export interface PlayingCardProps {
  card: Card;
  size?: CardSize;
  muted?: boolean;
  highlight?: boolean;
}

export function PlayingCard({ card, size = 'md', muted, highlight }: PlayingCardProps) {
  const theme = useTheme();
  const spec = SIZES[size];
  const rank = RANK_LABELS[rankOf(card)] ?? '?';
  const suit = suitOf(card);

  return (
    <View
      accessible
      accessibilityLabel={`${rank} of ${SUIT_NAMES[suit]}`}
      style={{
        width: spec.w,
        height: spec.h,
        borderRadius: spec.radius,
        backgroundColor: muted ? theme.colors.surfaceSunken : PAPER,
        borderWidth: 1,
        borderColor: highlight ? INK : 'rgba(0,0,0,0.16)',
        opacity: muted ? 0.45 : 1,
        paddingVertical: spec.h * 0.06,
        paddingHorizontal: spec.w * 0.09,
        justifyContent: 'space-between',
      }}
    >
      <Text
        style={{
          fontSize: spec.h * 0.26,
          lineHeight: spec.h * 0.3,
          fontWeight: '600',
          letterSpacing: -0.4,
          color: INK,
        }}
      >
        {rank}
      </Text>
      <View style={{ alignSelf: 'flex-end' }}>
        <SuitMark suit={suit} size={spec.suit} />
      </View>
    </View>
  );
}

export function EmptyCard({ size = 'md', label = 'empty' }: { size?: CardSize; label?: string }) {
  const theme = useTheme();
  const spec = SIZES[size];
  return (
    <View
      accessibilityLabel={label}
      style={{
        width: spec.w,
        height: spec.h,
        borderRadius: spec.radius,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.colors.border,
      }}
    />
  );
}

export function CardRow({
  cards,
  size = 'md',
  placeholder = 0,
  highlight,
}: {
  cards: readonly (Card | null)[];
  size?: CardSize;
  placeholder?: number;
  highlight?: readonly Card[];
}) {
  const count = Math.max(cards.length, placeholder);
  return (
    <View style={{ flexDirection: 'row', gap: size === 'lg' ? 8 : 5 }}>
      {Array.from({ length: count }, (_, index) => {
        const card = cards[index] ?? null;
        if (card === null) return <EmptyCard key={`empty-${index}`} size={size} />;
        return (
          <PlayingCard
            key={`card-${card}`}
            card={card}
            size={size}
            highlight={highlight?.includes(card)}
          />
        );
      })}
    </View>
  );
}
