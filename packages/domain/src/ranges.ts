/**
 * Starting-hand ranges.
 *
 * These are hand-authored baselines for training — a 6-max opening and 3-bet
 * skeleton, not a solver export. The point of the module is the representation:
 * a range is a set of the 169 canonical hands, expressed in the notation players
 * already read, so the UI, the drills and the tests share one definition.
 */

export const GRID_RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const;
export type GridRank = (typeof GRID_RANKS)[number];

export type RangeAction = 'raise' | 'call' | 'fold';
export type Position = 'LJ' | 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';
export type Scenario = 'open' | 'vsRaise' | 'vs3bet' | 'vs4bet';

export const POSITIONS: readonly Position[] = ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export const SCENARIOS: readonly { value: Scenario; label: string }[] = [
  { value: 'open', label: 'open' },
  { value: 'vsRaise', label: 'vs raise' },
  { value: 'vs3bet', label: 'vs 3-bet' },
  { value: 'vs4bet', label: 'vs 4-bet' },
];

/**
 * The canonical label for a cell in the 13×13 grid.
 *
 * The upper triangle is suited and the lower triangle is offsuit, and the
 * higher rank always comes first in the label — so row Q, column K is "KQo",
 * never "QKo". That ordering is the difference between a grid that matches the
 * notation players write and one that quietly teaches a hand that does not exist.
 */
export function cellLabel(row: number, column: number): string {
  const high = GRID_RANKS[row];
  const low = GRID_RANKS[column];
  if (high === undefined || low === undefined) return '';
  if (high === low) return `${high}${low}`;
  return row < column ? `${high}${low}s` : `${low}${high}o`;
}

export const ALL_HANDS: readonly string[] = GRID_RANKS.flatMap((_, row) =>
  GRID_RANKS.map((__, column) => cellLabel(row, column)),
).filter(Boolean);

/** Combos per hand class out of 1326. */
export function combosFor(label: string): number {
  if (label.length === 2) return 6;
  return label.endsWith('s') ? 4 : 12;
}

export function comboCount(labels: Iterable<string>): number {
  let total = 0;
  for (const label of labels) total += combosFor(label);
  return total;
}

export function percentOf(notation: string): number {
  return comboCount(parseRange(notation)) / 1326;
}

function pairLabels(from: number, to = 0): string[] {
  // 0 = deuce … 12 = ace in the grid's ascending order.
  const out: string[] = [];
  for (let index = from; index >= to; index -= 1) {
    const rank = GRID_RANKS[index];
    if (rank) out.push(`${rank}${rank}`);
  }
  return out;
}

/**
 * "ATs+" reads upward from T to just below the ace; the grid is ordered
 * strongest-first, so that is a descending index walk. A dash range
 * ("A5s-A2s") is the opposite: an explicit span between two endpoints.
 */
function expandPlus(high: string, suitedness: 's' | 'o', startIndex: number): string[] {
  const out: string[] = [];
  const upper = GRID_RANKS.indexOf(high as GridRank);
  for (let index = startIndex; index > upper; index -= 1) {
    const low = GRID_RANKS[index];
    if (low) out.push(`${high}${low}${suitedness}`);
  }
  return out;
}

function expandSpan(high: string, suitedness: 's' | 'o', startIndex: number, endIndex: number): string[] {
  const out: string[] = [];
  const from = Math.min(startIndex, endIndex);
  const to = Math.max(startIndex, endIndex);
  for (let index = from; index <= to; index += 1) {
    const low = GRID_RANKS[index];
    if (low) out.push(`${high}${low}${suitedness}`);
  }
  return out;
}

/**
 * Parses "22+, A2s+, KTo+, A5s-A2s, T9s, KQo". Unknown tokens are ignored
 * rather than throwing: a typo in a training range should not blank a screen.
 */
export function parseRange(notation: string): Set<string> {
  const result = new Set<string>();
  const tokens = notation
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);

  for (const token of tokens) {
    if (token === '*') {
      for (const label of ALL_HANDS) result.add(label);
      continue;
    }

    const pairPlus = /^([AKQJT2-9])\1\+$/.exec(token);
    if (pairPlus) {
      const rank = pairPlus[1] as GridRank;
      const start = GRID_RANKS.indexOf(rank);
      for (const label of pairLabels(start)) result.add(label);
      continue;
    }

    const plus = /^([AKQJT2-9])([AKQJT2-9])([so])\+$/.exec(token);
    if (plus) {
      const [, high, low, suitedness] = plus;
      const start = GRID_RANKS.indexOf(low as GridRank);
      for (const label of expandPlus(high as string, suitedness as 's' | 'o', start)) result.add(label);
      continue;
    }

    const dash = /^([AKQJT2-9][AKQJT2-9][so]?)-([AKQJT2-9][AKQJT2-9][so]?)$/.exec(token);
    if (dash) {
      const [, first, second] = dash;
      if (first && second && first.length === second.length) {
        const suffixed = first.length === 3;
        const suitedness = suffixed ? (first.slice(-1) as 's' | 'o') : 's';
        const high = first[0] as string;
        const fromIndex = GRID_RANKS.indexOf(first[1] as GridRank);
        const toIndex = GRID_RANKS.indexOf(second[1] as GridRank);
        if (first[0] === second[0]) {
          for (const label of expandSpan(high, suitedness, fromIndex, toIndex)) {
            result.add(label);
          }
          continue;
        }
      }
    }

    const exact = /^([AKQJT2-9])([AKQJT2-9])([so])?$/.exec(token);
    if (exact) {
      const [, high, low, suitedness] = exact;
      if (high === low) result.add(`${high}${low}`);
      else if (suitedness) result.add(`${high}${low}${suitedness}`);
      else {
        result.add(`${high}${low}s`);
        result.add(`${high}${low}o`);
      }
    }
  }

  return result;
}

export interface RangePreset {
  readonly position: Position;
  readonly scenario: Scenario;
  readonly label: string;
  readonly notation: string;
}

/**
 * Baseline 6-max ranges. Deliberately conservative and readable: each line is
 * something a coach could defend in a sentence. The gameplan screen renders the
 * same strings the drills grade against, so they can never disagree.
 */
const PRESETS: readonly RangePreset[] = [
  { position: 'LJ', scenario: 'open', label: 'LJ open · 2.5bb', notation: '77+, ATs+, KTs+, QTs+, JTs, T9s, 98s, AJo+, KQo' },
  { position: 'HJ', scenario: 'open', label: 'HJ open · 2.5bb', notation: '55+, A9s+, KTs+, QTs+, JTs, T9s, 98s, 87s, ATo+, KJo+' },
  { position: 'CO', scenario: 'open', label: 'CO open · 2.5bb', notation: '44+, A5s+, A2s, K9s+, Q9s+, J9s+, T8s+, 97s+, 86s+, 75s+, 65s, 54s, ATo+, KJo+, QJo' },
  { position: 'BTN', scenario: 'open', label: 'BTN open · 2.5bb', notation: '22+, A2s+, K5s+, Q6s+, J7s+, T7s+, 96s+, 85s+, 74s+, 63s+, 53s+, 43s, A2o+, K9o+, Q9o+, J9o+, T9o, 98o' },
  { position: 'SB', scenario: 'open', label: 'SB open · 3bb', notation: '22+, A2s+, K4s+, Q6s+, J7s+, T7s+, 96s+, 85s+, 75s+, 64s+, 54s, A2o+, K9o+, Q9o+, J9o+, T9o' },
  { position: 'BB', scenario: 'open', label: 'BB · no open', notation: '' },

  { position: 'LJ', scenario: 'vsRaise', label: 'LJ vs open · 3-bet', notation: 'QQ+, AKs, AKo, A5s' },
  { position: 'HJ', scenario: 'vsRaise', label: 'HJ vs open · 3-bet', notation: 'TT+, AQs+, AKo, A4s, KQs' },
  { position: 'CO', scenario: 'vsRaise', label: 'CO vs open · 3-bet', notation: '99+, AJs+, KQs, AQo+, A3s, KJs' },
  { position: 'BTN', scenario: 'vsRaise', label: 'BTN vs open · 3-bet', notation: '77+, ATs+, KJs+, QJs, JTs, AQo+, A2s, KQo' },
  { position: 'SB', scenario: 'vsRaise', label: 'SB vs open · 3-bet', notation: '88+, A9s+, KTs+, QTs+, JTs, AJo+, KQo, A5s, K9s' },
  { position: 'BB', scenario: 'vsRaise', label: 'BB vs open · call', notation: '22+, A2s+, K5s+, Q6s+, J7s+, T7s+, 96s+, 85s+, 75s+, 64s+, 54s, A2o+, K9o+, Q9o+, J9o+, T9o' },

  { position: 'LJ', scenario: 'vs3bet', label: 'LJ vs 3-bet · 4-bet', notation: 'KK+, AKs, AKo' },
  { position: 'HJ', scenario: 'vs3bet', label: 'HJ vs 3-bet · 4-bet', notation: 'QQ+, AKs, AKo, A5s' },
  { position: 'CO', scenario: 'vs3bet', label: 'CO vs 3-bet · 4-bet', notation: 'JJ+, AQs+, AKo, A4s' },
  { position: 'BTN', scenario: 'vs3bet', label: 'BTN vs 3-bet · 4-bet', notation: 'TT+, AJs+, KQs, AQo+, A3s' },
  { position: 'SB', scenario: 'vs3bet', label: 'SB vs 3-bet · 4-bet', notation: 'TT+, AQs+, AKo, A5s' },
  { position: 'BB', scenario: 'vs3bet', label: 'BB vs 3-bet · call', notation: '99+, ATs+, KJs+, QJs, JTs, AQo+' },

  { position: 'LJ', scenario: 'vs4bet', label: 'LJ vs 4-bet · 5-bet', notation: 'KK+, AKs' },
  { position: 'HJ', scenario: 'vs4bet', label: 'HJ vs 4-bet · 5-bet', notation: 'KK+, AKs, AKo' },
  { position: 'CO', scenario: 'vs4bet', label: 'CO vs 4-bet · 5-bet', notation: 'QQ+, AKs, AKo' },
  { position: 'BTN', scenario: 'vs4bet', label: 'BTN vs 4-bet · 5-bet', notation: 'QQ+, AKs, AKo, A5s' },
  { position: 'SB', scenario: 'vs4bet', label: 'SB vs 4-bet · 5-bet', notation: 'JJ+, AKs, AKo' },
  { position: 'BB', scenario: 'vs4bet', label: 'BB vs 4-bet · 5-bet', notation: 'TT+, AQs+, AKo' },
];

export function presetFor(position: Position, scenario: Scenario): RangePreset {
  return (
    PRESETS.find((preset) => preset.position === position && preset.scenario === scenario) ?? {
      position,
      scenario,
      label: `${position} ${scenario}`,
      notation: '',
    }
  );
}

export function presetAction(preset: RangePreset, label: string): RangeAction {
  return parseRange(preset.notation).has(label) ? 'raise' : 'fold';
}

export interface RangeSummary {
  readonly raise: number;
  readonly call: number;
  readonly fold: number;
  readonly combos: number;
}

export function summarizeRange(notation: string): RangeSummary {
  const hands = parseRange(notation);
  const combos = comboCount(hands);
  const raise = combos / 1326;
  return { raise, call: 0, fold: 1 - raise, combos };
}
