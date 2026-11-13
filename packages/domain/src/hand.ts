import { rankOf, suitOf, type Card, type Rank } from './cards';

/**
 * Seven-card hand evaluation.
 *
 * Counting arrays rather than maps and objects: the equity simulator calls this
 * thousands of times per answer, and the allocation cost of a map-based
 * evaluator is the difference between a result in one frame and a frozen screen.
 * The algorithm is a single rank/suit count, then one decision per category in
 * descending strength.
 *
 * Category order matters: a hand containing both a flush and a straight is a
 * flush, so the flush check comes first once straight flushes and full houses
 * are out of the way.
 */

export const CATEGORY_NAMES = [
  'high card',
  'pair',
  'two pair',
  'three of a kind',
  'straight',
  'flush',
  'full house',
  'four of a kind',
  'straight flush',
] as const;

export type Category = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface HandValue {
  /** 0 high card … 8 straight flush. */
  readonly category: Category;
  readonly name: string;
  /** Ordered tiebreakers, high to low. Compared lexicographically. */
  readonly tiebreak: readonly number[];
  /** The five cards that make the hand, for highlighting. */
  readonly made: readonly Card[];
}

function straightHigh(rankMask: number): number {
  // Wheel: A-2-3-4-5, where the ace plays low.
  const wheels = rankMask & ((1 << 12) | 0b1111);
  if (wheels === ((1 << 12) | 0b1111)) return 3;
  let run = 0;
  for (let rank = 12; rank >= 0; rank -= 1) {
    if ((rankMask >> rank) & 1) {
      run += 1;
      if (run >= 5) return rank + 4;
    } else {
      run = 0;
    }
  }
  return -1;
}

function cardsOfRank(cards: readonly Card[], rank: number, limit = 1): Card[] {
  const out: Card[] = [];
  for (const card of cards) {
    if (rankOf(card) === rank) {
      out.push(card);
      if (out.length >= limit) break;
    }
  }
  return out;
}

function highestRanks(rankCount: Uint8Array, exclude: readonly number[], count: number): number[] {
  const out: number[] = [];
  for (let rank = 12; rank >= 0 && out.length < count; rank -= 1) {
    if (rankCount[rank]! > 0 && !exclude.includes(rank)) out.push(rank);
  }
  return out;
}

function straightCards(cards: readonly Card[], high: number): Card[] {
  const wanted = high === 3 ? [12, 3, 2, 1, 0] : [high, high - 1, high - 2, high - 3, high - 4];
  const result: Card[] = [];
  for (const rank of wanted) {
    const card = cards.find((candidate) => rankOf(candidate) === rank);
    if (card !== undefined) result.push(card);
  }
  return result;
}

export function evaluate(cards: readonly Card[]): HandValue {
  if (cards.length < 5) throw new Error('evaluate needs at least five cards');

  const rankCount = new Uint8Array(13);
  const suitCount = new Uint8Array(4);
  let rankMask = 0;

  for (const card of cards) {
    const rank = rankOf(card);
    const suit = suitOf(card);
    rankCount[rank] = (rankCount[rank] ?? 0) + 1;
    suitCount[suit] = (suitCount[suit] ?? 0) + 1;
    rankMask |= 1 << rank;
  }

  let flushSuit = -1;
  for (let suit = 0; suit < 4; suit += 1) {
    if ((suitCount[suit] ?? 0) >= 5) flushSuit = suit;
  }

  const flushCards = flushSuit >= 0 ? cards.filter((card) => suitOf(card) === flushSuit) : [];

  if (flushSuit >= 0) {
    const flushMask = flushCards.reduce((mask, card) => mask | (1 << rankOf(card)), 0);
    const straightFlushHigh = straightHigh(flushMask);
    if (straightFlushHigh >= 0) {
      return {
        category: 8,
        name: 'straight flush',
        tiebreak: [straightFlushHigh],
        made: straightCards(flushCards, straightFlushHigh),
      };
    }
  }

  let quad = -1;
  for (let rank = 12; rank >= 0; rank -= 1) {
    if (rankCount[rank] === 4) {
      quad = rank;
      break;
    }
  }
  if (quad >= 0) {
    const [kicker] = highestRanks(rankCount, [quad], 1);
    return {
      category: 7,
      name: 'four of a kind',
      tiebreak: [quad, ...(kicker === undefined ? [] : [kicker])],
      made: [...cardsOfRank(cards, quad, 4), ...(kicker === undefined ? [] : cardsOfRank(cards, kicker, 1))],
    };
  }

  const trips: number[] = [];
  const pairs: number[] = [];
  for (let rank = 12; rank >= 0; rank -= 1) {
    const count = rankCount[rank] ?? 0;
    if (count >= 3) trips.push(rank);
    else if (count === 2) pairs.push(rank);
  }

  if (trips.length > 0) {
    const tripRank = trips[0]!;
    const pairRank = Math.max(trips[1] ?? -1, pairs[0] ?? -1);
    if (pairRank >= 0) {
      return {
        category: 6,
        name: 'full house',
        tiebreak: [tripRank, pairRank],
        made: [...cardsOfRank(cards, tripRank, 3), ...cardsOfRank(cards, pairRank, 2)],
      };
    }
  }

  if (flushSuit >= 0) {
    const best = [...flushCards].sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 5);
    return { category: 5, name: 'flush', tiebreak: best.map(rankOf), made: best };
  }

  const straight = straightHigh(rankMask);
  if (straight >= 0) {
    return { category: 4, name: 'straight', tiebreak: [straight], made: straightCards(cards, straight) };
  }

  if (trips.length === 1) {
    const tripRank = trips[0]!;
    const kickers = highestRanks(rankCount, [tripRank], 2);
    return {
      category: 3,
      name: 'three of a kind',
      tiebreak: [tripRank, ...kickers],
      made: [...cardsOfRank(cards, tripRank, 3), ...kickers.flatMap((rank) => cardsOfRank(cards, rank, 1))],
    };
  }

  if (pairs.length >= 2) {
    const highPair = pairs[0]!;
    const lowPair = pairs[1]!;
    const [kicker] = highestRanks(rankCount, [highPair, lowPair], 1);
    return {
      category: 2,
      name: 'two pair',
      tiebreak: [highPair, lowPair, ...(kicker === undefined ? [] : [kicker])],
      made: [
        ...cardsOfRank(cards, highPair, 2),
        ...cardsOfRank(cards, lowPair, 2),
        ...(kicker === undefined ? [] : cardsOfRank(cards, kicker, 1)),
      ],
    };
  }

  if (pairs.length === 1) {
    const pairRank = pairs[0]!;
    const kickers = highestRanks(rankCount, [pairRank], 3);
    return {
      category: 1,
      name: 'pair',
      tiebreak: [pairRank, ...kickers],
      made: [...cardsOfRank(cards, pairRank, 2), ...kickers.flatMap((rank) => cardsOfRank(cards, rank, 1))],
    };
  }

  const high = highestRanks(rankCount, [], 5);
  return {
    category: 0,
    name: 'high card',
    tiebreak: high,
    made: high.flatMap((rank) => cardsOfRank(cards, rank, 1)),
  };
}

/** Positive when a beats b, negative when b beats a, zero on a chop. */
export function compareHands(a: HandValue, b: HandValue): number {
  if (a.category !== b.category) return a.category - b.category;
  const length = Math.max(a.tiebreak.length, b.tiebreak.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (a.tiebreak[i] ?? 0) - (b.tiebreak[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** How a hand beats another, in plain language. Used by results and lessons. */
export function describeComparison(winner: HandValue, loser: HandValue): string {
  if (winner.category !== loser.category) return `${winner.name} beats ${loser.name}`;
  return `${winner.name} takes it on the kicker`;
}

export function bestOf(hands: readonly (readonly Card[])[]): { index: number; value: HandValue; tie: boolean } {
  let bestIndex = 0;
  let bestValue = evaluate(hands[0] ?? []);
  let tie = false;
  for (let index = 1; index < hands.length; index += 1) {
    const value = evaluate(hands[index] ?? []);
    const diff = compareHands(value, bestValue);
    if (diff > 0) {
      bestValue = value;
      bestIndex = index;
      tie = false;
    } else if (diff === 0) {
      tie = true;
    }
  }
  return { index: bestIndex, value: bestValue, tie };
}

export type { Rank };
