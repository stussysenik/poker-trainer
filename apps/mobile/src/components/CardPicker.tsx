import React, { useState } from 'react';
import { View } from 'react-native';
import { Text, useTheme, Pressable } from '@poker/design';
import { RANK_LABELS, SUITS, makeCard, type Card, type Suit } from '@poker/domain';
import { SuitMark } from './PlayingCard';

/**
 * The 52-card picker.
 *
 * It is dense on purpose: a player entering a board should not scroll. Used
 * cards are visible but inert, which teaches the rule instead of hiding it, and
 * the row order is the same order as the card faces everywhere else.
 */

export interface CardPickerProps {
  used: readonly Card[];
  onPick: (card: Card) => void;
  rejected?: Card | null;
}

const SUIT_ORDER: readonly Suit[] = [0, 1, 2, 3];

export function CardPicker({ used, onPick, rejected }: CardPickerProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [width, setWidth] = useState(0);
  const gap = 3;
  const cell = width > 0 ? (width - gap * 12) / 13 : 24;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ gap, alignSelf: 'stretch' }}>
      {SUIT_ORDER.map((suit) => (
        <View key={SUITS[suit]} style={{ flexDirection: 'row', gap }}>
          {RANK_LABELS.map((label, rank) => {
            const card = makeCard(rank, suit);
            const isUsed = used.includes(card);
            const isRejected = rejected === card;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`${label} of ${SUITS[suit] === 's' ? 'spades' : SUITS[suit] === 'h' ? 'hearts' : SUITS[suit] === 'd' ? 'diamonds' : 'clubs'}`}
                accessibilityState={{ disabled: isUsed }}
                disabled={isUsed}
                onPress={() => onPick(card)}
                style={{
                  width: cell,
                  height: cell * 1.34,
                  borderRadius: 3,
                  borderWidth: 1,
                  borderColor: isRejected ? c.focus : isUsed ? c.border : c.borderStrong,
                  backgroundColor: isUsed ? c.surfaceSunken : c.surface,
                  opacity: isUsed ? 0.35 : 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                }}
              >
                <Text style={{ fontSize: Math.max(8, cell * 0.38), fontWeight: '600', color: c.text }} numberOfLines={1}>
                  {label}
                </Text>
                <SuitMark suit={suit} size={Math.max(6, cell * 0.28)} color={c.text} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
