/**
 * Cards are integers. 0..51, rank-major, suit-minor.
 *
 * A number is not a micro-optimisation for its own sake: it makes the deck a
 * dense array the equity simulator can sample without allocating, and it makes
 * "is this card already on the board" a Set membership test. Every conversion
 * back to a human string happens at the edge, in the UI.
 */

export type Suit = 0 | 1 | 2 | 3;
/** 0 = 2 … 12 = ace. */
export type Rank = number;
/** 0..51 */
export type Card = number;

export const SUITS = ['s', 'h', 'd', 'c'] as const;
export const RANK_LABELS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;
export const SUIT_LABELS: Record<Suit, string> = { 0: '♠', 1: '♥', 2: '♦', 3: '♣' };
export const SUIT_NAMES: Record<Suit, string> = { 0: 'spades', 1: 'hearts', 2: 'diamonds', 3: 'clubs' };

export function makeCard(rank: Rank, suit: Suit): Card {
  return rank * 4 + suit;
}

export function rankOf(card: Card): Rank {
  return Math.floor(card / 4);
}

export function suitOf(card: Card): Suit {
  return (card % 4) as Suit;
}

export function rankLabel(card: Card): string {
  return RANK_LABELS[rankOf(card)] ?? '?';
}

export function cardLabel(card: Card): string {
  return `${rankLabel(card)}${SUIT_LABELS[suitOf(card)]}`;
}

/** Human sentence for a card, used by screen readers and the drill table. */
export function cardDescription(card: Card): string {
  const rank = RANK_LABELS[rankOf(card)];
  return `${rankName(rankOf(card))} of ${SUIT_NAMES[suitOf(card)]}`;
}

export function rankName(rank: Rank): string {
  switch (rank) {
    case 12:
      return 'ace';
    case 11:
      return 'king';
    case 10:
      return 'queen';
    case 9:
      return 'jack';
    case 8:
      return 'ten';
    default:
      return RANK_LABELS[rank] ?? '?';
  }
}

export function parseCard(text: string): Card {
  const rankChar = text.slice(0, -1).toUpperCase();
  const suitChar = text.slice(-1).toLowerCase();
  const rank = RANK_LABELS.indexOf(rankChar as (typeof RANK_LABELS)[number]);
  const suit = SUITS.indexOf(suitChar as (typeof SUITS)[number]);
  if (rank < 0 || suit < 0) throw new Error(`Not a card: ${text}`);
  return makeCard(rank, suit as Suit);
}

export function parseCards(text: string): Card[] {
  return text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(parseCard);
}

export function formatCards(cards: readonly Card[]): string {
  return cards.map(cardLabel).join(' ');
}

export const FULL_DECK: readonly Card[] = Array.from({ length: 52 }, (_, index) => index);

/** Deterministic PRNG. A seeded drill is reproducible in a test and in a bug report. */
export type Rng = () => number;

export function seededRng(seed: number): Rng {
  let state = seed >>> 0 || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(items: readonly T[], rng: Rng): T {
  const index = Math.floor(rng() * items.length);
  return items[Math.min(index, items.length - 1)] as T;
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = copy[i] as T;
    const b = copy[j] as T;
    copy[i] = b;
    copy[j] = a;
  }
  return copy;
}

export function deckWithout(used: readonly Card[]): Card[] {
  const blocked = new Set(used);
  return FULL_DECK.filter((card) => !blocked.has(card));
}

export function isSuited(a: Card, b: Card): boolean {
  return suitOf(a) === suitOf(b);
}

/** Standard 169-cell starting hand label: AA, AKs, AKo, 72o. */
export function startingHandLabel(a: Card, b: Card): string {
  const [high, low] = rankOf(a) >= rankOf(b) ? [a, b] : [b, a];
  const highLabel = RANK_LABELS[rankOf(high)];
  const lowLabel = RANK_LABELS[rankOf(low)];
  if (rankOf(high) === rankOf(low)) return `${highLabel}${lowLabel}`;
  return `${highLabel}${lowLabel}${isSuited(a, b) ? 's' : 'o'}`;
}
