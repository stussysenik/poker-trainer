import {
  deckWithout,
  makeCard,
  pick,
  seededRng,
  shuffle,
  suitOf,
  type Card,
  type Rng,
} from './cards';
import { monteCarloEquity } from './equity';
import { CATEGORY_NAMES, bestOf, evaluate } from './hand';
import { nearestStep, potOdds } from './odds';
import { POSITIONS, parseRange, presetFor, type Position } from './ranges';

/**
 * Drill generation.
 *
 * A drill is a value, not a component: question, table, options and the
 * reasoning behind the answer. It is generated from a seed so a session can be
 * replayed, shared in a bug report, and asserted in a test.
 */

export type DrillMode = 'equity' | 'potOdds' | 'outs' | 'handRank' | 'bestHand' | 'preflop';

export interface DrillTrack {
  readonly id: DrillMode;
  readonly title: string;
  readonly summary: string;
  /** What the track trains, in one word for the row. */
  readonly skill: string;
}

export const DRILL_TRACKS: readonly DrillTrack[] = [
  { id: 'equity', title: 'equity', summary: 'guess your share of the pot', skill: 'math' },
  { id: 'potOdds', title: 'pot odds', summary: 'is the price worth the call', skill: 'math' },
  { id: 'outs', title: 'outs', summary: 'count the cards that help you', skill: 'math' },
  { id: 'handRank', title: 'hand rank', summary: 'name the hand you have made', skill: 'reading' },
  { id: 'bestHand', title: 'best hand', summary: 'pick the winner at showdown', skill: 'reading' },
  { id: 'preflop', title: 'preflop', summary: 'open, call or fold from a range', skill: 'ranges' },
];

export interface DrillAnswer {
  readonly id: string;
  readonly label: string;
}

export interface DrillTable {
  readonly hero: readonly Card[];
  readonly villain?: readonly Card[];
  /** Showdown drills compare more than two hands; seats left to right. */
  readonly hands?: readonly (readonly Card[])[];
  /** Seat labels. "villain", or left/middle/right for showdown drills. */
  readonly labels: readonly string[];
  readonly board: readonly Card[];
  readonly pot?: number;
  readonly bet?: number;
  readonly heroStack?: number;
  readonly villainStack?: number;
}

export interface Drill {
  readonly id: string;
  readonly mode: DrillMode;
  readonly seed: number;
  readonly prompt: string;
  readonly table: DrillTable;
  readonly options: readonly DrillAnswer[];
  readonly answerIndex: number;
  /** One sentence you can say out loud. */
  readonly explanation: string;
  /** Worked numbers, shown after the answer. */
  readonly detail?: string;
}

function shuffleWithAnswer(options: string[], answer: string, rng: Rng): { options: DrillAnswer[]; answerIndex: number } {
  // The answer must survive both de-duplication and the four-option cap, or the
  // drill would be unanswerable. Putting it first guarantees that.
  const unique = [answer, ...options.filter((option) => option !== answer)].slice(0, 4);
  const shuffled = shuffle(unique, rng);
  return {
    options: shuffled.map((label, index) => ({ id: `${index}-${label}`, label })),
    answerIndex: shuffled.indexOf(answer),
  };
}

function percentAnswer(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Four whole-percent options with the true answer first.
 *
 * The answer is never massaged into a friendlier number: a drill that clamps the
 * truth to make the options tidy teaches the wrong number. Distractors are the
 * nearest round values that still fall inside the legal range.
 */
function percentOptions(answer: number, step: number, rng: Rng): { options: DrillAnswer[]; answerIndex: number } {
  const answerPct = Math.round(answer * 100);
  const values: number[] = [answerPct];
  for (let offset = 1; values.length < 5 && offset <= 6; offset += 1) {
    for (const candidate of [answerPct - offset * step, answerPct + offset * step]) {
      if (candidate > 0 && candidate < 100 && !values.includes(candidate)) values.push(candidate);
      if (values.length >= 5) break;
    }
  }
  return shuffleWithAnswer(values.map((value) => `${value}%`), `${answerPct}%`, rng);
}

function equityDrill(seed: number, rng: Rng): Drill {
  const deck = shuffle(deckWithout([]), rng);
  const hero = [deck[0]!, deck[1]!];
  const villain = [deck[2]!, deck[3]!];
  const street = rng() > 0.45 ? 5 : rng() > 0.5 ? 4 : 3;
  const board = deck.slice(4, 4 + street);
  const result = monteCarloEquity({ hero, villain, board, iterations: 3200, seed });
  const answer = Math.min(1, Math.max(0, nearestStep(result.equity, 0.1)));
  const shuffled = percentOptions(answer, 10, rng);
  return {
    id: `equity-${seed}`,
    mode: 'equity',
    seed,
    prompt: 'what is your equity?',
    table: { hero, villain, labels: ['hero', 'villain'], board, pot: 36 },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation:
      result.equity >= 0.5
        ? 'you are ahead here, so the pot is yours more often than not.'
        : 'you are behind, so calling needs a price that reflects it.',
    detail:
      board.length === 5
        ? `river · exact showdown · ${percentAnswer(result.equity)} equity`
        : `${result.iterations.toLocaleString()} run-outs · ${percentAnswer(result.equity)} equity`,
  };
}

function potOddsDrill(seed: number, rng: Rng): Drill {
  const pot = pick([6, 8, 10, 12, 16, 20, 24, 30], rng);
  const fraction = pick([0.33, 0.5, 0.66, 0.75, 1], rng);
  const bet = Math.max(1, Math.round(pot * fraction));
  const odds = potOdds({ pot, bet });
  const answer = Math.min(1, Math.max(0, nearestStep(odds.requiredEquity, 0.05)));
  const shuffled = percentOptions(answer, 5, rng);
  return {
    id: `pot-${seed}`,
    mode: 'potOdds',
    seed,
    prompt: 'what price are you getting?',
    table: {
      hero: [],
      labels: ['hero', 'villain'],
      board: [],
      pot,
      bet,
    },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation: 'you need to win this often for the call to break even.',
    detail: `risk ${odds.risk} to win ${odds.reward} · ${odds.ratio} · need ${percentAnswer(odds.requiredEquity)}`,
  };
}

interface OutsScenario {
  readonly hero: string[];
  readonly board: string[];
  readonly outs: number;
  readonly note: string;
}

const OUTS_SCENARIOS: readonly OutsScenario[] = [
  { hero: ['Ah', 'Kh'], board: ['Qh', '7h', '2c'], outs: 9, note: 'any {suit} makes the flush' },
  { hero: ['9s', '8s'], board: ['7d', '6c', '2h'], outs: 8, note: 'any five or ten completes the straight' },
  { hero: ['Ad', 'Kc'], board: ['Qd', 'Jh', '2s'], outs: 4, note: 'only a ten fills the gutshot' },
  { hero: ['Ah', '5h'], board: ['Kh', '8h', '2h'], outs: 12, note: 'nine {suit} plus three aces for the pair' },
  { hero: ['Qs', 'Jd'], board: ['Th', '9c', '2s'], outs: 8, note: 'four eights and four kings' },
  { hero: ['7h', '6h'], board: ['5c', '4d', 'Ah'], outs: 15, note: 'eight straight cards plus nine {suit}' },
  { hero: ['Ac', 'Kd'], board: ['Qh', '7s', '2c'], outs: 6, note: 'three aces and three kings' },
  { hero: ['Js', 'Ts'], board: ['9d', '8d', '2h'], outs: 6, note: 'four sevens and two tens' },
];

const RANK_5 = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;
const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

function rotation(rng: Rng): number {
  return Math.floor(rng() * 4);
}

function outsDrill(seed: number, rng: Rng): Drill {
  const scenario = pick(OUTS_SCENARIOS, rng);
  const shift = rotation(rng);
  const suitShift = (suitChar: string) => {
    const order = ['s', 'h', 'd', 'c'];
    const index = order.indexOf(suitChar);
    return order[(index + shift + 4) % 4] as string;
  };
  const mapCard = (text: string) => `${text[0]}${suitShift(text[1] ?? 's')}`;
  const hero = scenario.hero.map((text) => parseLoose(mapCard(text)));
  const board = scenario.board.map((text) => parseLoose(mapCard(text)));
  // The suits rotate so a scenario cannot be memorised by colour alone; the
  // explanation has to name the suit that was actually dealt.
  const suitName = SUIT_NAMES[suitOf(hero[0]!)];
  const answer = String(scenario.outs);
  const candidates = [scenario.outs, scenario.outs + 2, scenario.outs - 1, scenario.outs + 4, scenario.outs - 2]
    .filter((value) => value > 0 && value < 20)
    .slice(0, 4)
    .map(String);
  const shuffled = shuffleWithAnswer(candidates, answer, rng);
  return {
    id: `outs-${seed}`,
    mode: 'outs',
    seed,
    prompt: 'how many outs do you have?',
    table: { hero, labels: ['hero', 'villain'], board },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation: scenario.note.replace('{suit}', suitName),
    detail: `${scenario.outs} outs ≈ ${Math.round((scenario.outs / 46) * 100)}% by the river, one card to come`,
  };
}

function parseLoose(text: string): Card {
  const rank = RANK_5.indexOf((text[0] ?? 'A') as (typeof RANK_5)[number]);
  const suit = ['s', 'h', 'd', 'c'].indexOf(text[1] ?? 's');
  return makeCard(rank < 0 ? 12 : rank, (suit < 0 ? 0 : suit) as 0 | 1 | 2 | 3);
}

function handRankDrill(seed: number, rng: Rng): Drill {
  const deck = shuffle(deckWithout([]), rng);
  const cards = deck.slice(0, 7);
  const value = evaluate(cards);
  const answer = value.name;
  const others = CATEGORY_NAMES.filter((name) => name !== answer);
  const candidates = [answer, ...shuffle(others, rng).slice(0, 3)];
  const shuffled = shuffleWithAnswer(candidates, answer, rng);
  return {
    id: `rank-${seed}`,
    mode: 'handRank',
    seed,
    prompt: 'what have you made?',
    table: { hero: [], labels: [], board: cards },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation: `${answer} is the best five-card hand in these seven.`,
    detail: value.tiebreak.length > 1 ? 'tiebreak: ' + value.tiebreak.join(' · ') : undefined,
  };
}

interface Showdown {
  readonly board: readonly Card[];
  readonly hands: readonly [readonly Card[], readonly Card[], readonly Card[]];
  readonly result: ReturnType<typeof bestOf>;
}

function dealShowdown(rng: Rng): Showdown {
  const deck = shuffle(deckWithout([]), rng);
  const board = deck.slice(0, 5);
  const hands = [
    [deck[5]!, deck[6]!],
    [deck[7]!, deck[8]!],
    [deck[9]!, deck[10]!],
  ] as const;
  return { board, hands, result: bestOf(hands.map((hand) => [...hand, ...board])) };
}

function bestHandDrill(seed: number, rng: Rng): Drill {
  // A board that plays for two hands turns "who wins" into a question with no
  // correct option. Deal again until exactly one seat wins; the loop is bounded
  // so a pathological board can never hang a session.
  let showdown = dealShowdown(rng);
  for (let attempt = 0; attempt < 16 && showdown.result.tie; attempt += 1) {
    showdown = dealShowdown(rng);
  }
  const { board, hands, result } = showdown;
  const [left, middle, right] = hands;
  const answer = (['left', 'middle', 'right'] as const)[result.index] ?? 'left';
  const options = ['left is best', 'middle is best', 'right is best'];
  const shuffled = shuffleWithAnswer(options, `${answer} is best`, rng);
  return {
    id: `best-${seed}`,
    mode: 'bestHand',
    seed,
    prompt: 'who wins at showdown?',
    table: { hero: left, villain: right, hands: [left, middle, right], labels: ['left', 'middle', 'right'], board },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation: `${answer} makes ${result.value.name}.`,
    detail: result.tie ? 'two hands chop this board' : `winning hand: ${result.value.name}`,
  };
}

function preflopDrill(seed: number, rng: Rng): Drill {
  const deck = shuffle(deckWithout([]), rng);
  const hero: [Card, Card] = [deck[0]!, deck[1]!];
  const position = pick(POSITIONS, rng) as Position;
  const preset = presetFor(position, rng() > 0.6 ? 'vsRaise' : 'open');
  const label = startingLabel(hero[0], hero[1]);
  const opens = preset.notation.length > 0 && parseRange(preset.notation).has(label);
  const answer = opens ? (preset.scenario === 'open' ? 'raise' : 'call') : 'fold';
  const shuffled = shuffleWithAnswer(['raise', 'call', 'fold'], answer, rng);
  return {
    id: `preflop-${seed}`,
    mode: 'preflop',
    seed,
    prompt: `you are ${position}. ${preset.scenario === 'open' ? 'it folds to you.' : 'an early player opens.'}`,
    table: { hero, labels: ['hero'], board: [], pot: 3, bet: preset.scenario === 'open' ? 0 : 2.5 },
    options: shuffled.options,
    answerIndex: shuffled.answerIndex,
    explanation: opens
      ? `${label} is in the ${position} ${preset.scenario === 'open' ? 'opening' : 'continue'} range.`
      : `${label} is outside the ${position} ${preset.scenario === 'open' ? 'opening' : 'continue'} range.`,
    detail: `${position} · ${preset.label}`,
  };
}

function startingLabel(a: Card, b: Card): string {
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
  const rankA = Math.floor(a / 4);
  const rankB = Math.floor(b / 4);
  const high = Math.max(rankA, rankB);
  const low = Math.min(rankA, rankB);
  const highLabel = ranks[high] ?? 'A';
  const lowLabel = ranks[low] ?? 'K';
  if (high === low) return `${highLabel}${lowLabel}`;
  const suited = a % 4 === b % 4;
  return `${highLabel}${lowLabel}${suited ? 's' : 'o'}`;
}

export function createDrill(mode: DrillMode, seed: number): Drill {
  const rng = seededRng(seed);
  switch (mode) {
    case 'equity':
      return equityDrill(seed, rng);
    case 'potOdds':
      return potOddsDrill(seed, rng);
    case 'outs':
      return outsDrill(seed, rng);
    case 'handRank':
      return handRankDrill(seed, rng);
    case 'bestHand':
      return bestHandDrill(seed, rng);
    case 'preflop':
      return preflopDrill(seed, rng);
    default:
      return equityDrill(seed, rng);
  }
}

/** The next seed for a track. Deterministic, so a session is a sequence, not luck. */
export function nextSeed(previous: number): number {
  return (Math.imul(previous, 1664525) + 1013904223) >>> 0;
}

export function modeTitle(mode: DrillMode): string {
  return DRILL_TRACKS.find((track) => track.id === mode)?.title ?? mode;
}
