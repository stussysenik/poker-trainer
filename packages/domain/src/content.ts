/**
 * Lesson content.
 *
 * Copy is written to be spoken: one idea per step, no exclamation marks, no
 * jargon before it is defined. A lesson is data so the player is one machine for
 * seventeen lessons rather than seventeen screens.
 */

export type LessonTopic = 'fundamentals' | 'math';

export interface LessonPanelRow {
  readonly label: string;
  readonly value: string;
}

export interface LessonPanel {
  /** The heading above the row group. */
  readonly title?: string;
  /** A single large figure, e.g. the pot. */
  readonly figure?: LessonPanelRow;
  readonly rows: readonly LessonPanelRow[];
  /** Cards to show on a felt strip, e.g. "Ah Kh Qh 7h 2c". */
  readonly cards?: readonly string[];
  readonly note?: string;
}

export interface LessonStep {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly panel?: LessonPanel;
}

export interface Lesson {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly topic: LessonTopic;
  readonly minutes: number;
  readonly steps: readonly LessonStep[];
  /** The drill that this lesson unlocks. */
  readonly drill?: 'equity' | 'potOdds' | 'outs' | 'handRank' | 'bestHand' | 'preflop';
}

function step(id: string, title: string, body: string, panel?: LessonPanel): LessonStep {
  return { id, title, body, panel };
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'intro-to-holdem',
    title: 'intro to hold\u2019em',
    summary: 'play a hand from start to finish',
    topic: 'fundamentals',
    minutes: 4,
    steps: [
      step(
        'deal',
        'two cards each, five shared',
        'everyone gets two private cards. five cards are dealt face up in the middle for everyone to use. make the best five-card hand from any of the seven.',
        { title: 'the deal', rows: [{ label: 'your hand', value: '2 cards' }, { label: 'the board', value: '5 cards' }, { label: 'you play', value: 'the best 5 of 7' }], cards: ['Ah', 'Kh', 'Qh', '7h', '2c'] },
      ),
      step(
        'streets',
        'four rounds of betting',
        'preflop, flop, turn, river. three cards on the flop, then one at a time. betting happens after each street, and the pot grows with every call.',
        { title: 'streets', rows: [{ label: 'preflop', value: '0 board cards' }, { label: 'flop', value: '3' }, { label: 'turn', value: '4' }, { label: 'river', value: '5' }] },
      ),
      step(
        'showdown',
        'the best hand takes the pot',
        'if more than one player is still in after the river, hands are compared. the highest hand wins the whole pot. equal hands split it.',
        { title: 'showdown', rows: [{ label: 'you', value: 'A-high flush' }, { label: 'villain', value: 'two pair' }, { label: 'pot goes to', value: 'you' }] },
      ),
    ],
    drill: 'handRank',
  },
  {
    id: 'hand-rankings',
    title: 'hand rankings',
    summary: 'learn which hands beat which',
    topic: 'fundamentals',
    minutes: 3,
    steps: [
      step(
        'order',
        'nine hands, strongest first',
        'straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card. when two players share a category, the kicker decides.',
        { title: 'strongest to weakest', rows: [{ label: '1', value: 'straight flush' }, { label: '2', value: 'four of a kind' }, { label: '3', value: 'full house' }, { label: '4', value: 'flush' }, { label: '5', value: 'straight' }, { label: '6', value: 'three of a kind' }, { label: '7', value: 'two pair' }, { label: '8', value: 'pair' }, { label: '9', value: 'high card' }] },
      ),
      step(
        'kickers',
        'the fifth card matters',
        'you hold A-K on a K-9-4 board. villain holds K-Q. both have a pair of kings, but your ace plays, so you win.',
        { title: 'kicker', rows: [{ label: 'you', value: 'K K A 9 4' }, { label: 'villain', value: 'K K Q 9 4' }], cards: ['Ks', '9d', '4c'], note: 'kings with an ace kicker' },
      ),
    ],
    drill: 'handRank',
  },
  {
    id: 'positions',
    title: 'positions',
    summary: 'seats and why position matters',
    topic: 'fundamentals',
    minutes: 3,
    steps: [
      step(
        'order',
        'acting last is an advantage',
        'the button acts last after the flop. acting last means you see what everyone does before you decide, which is why the button plays the most hands.',
        { title: '6-max order', rows: [{ label: 'early', value: 'LJ · HJ' }, { label: 'middle', value: 'CO' }, { label: 'late', value: 'BTN' }, { label: 'blinds', value: 'SB · BB' }] },
      ),
      step(
        'blinds',
        'the forced bets',
        'the small blind posts half a big blind, the big blind posts a full one. they act first after the flop, so they are out of position for the rest of the hand.',
        { title: 'blinds', rows: [{ label: 'small blind', value: '0.5 bb' }, { label: 'big blind', value: '1 bb' }, { label: 'button', value: 'acts last' }] },
      ),
    ],
    drill: 'preflop',
  },
  {
    id: 'pot-and-stack',
    title: 'pot and stack',
    summary: 'what everyone is playing for',
    topic: 'fundamentals',
    minutes: 3,
    steps: [
      step(
        'units',
        'think in big blinds',
        'a big blind is the unit. if you have 100 bb and the pot is 6 bb, you have 94 bb behind. thinking in bb keeps the maths the same at every stake.',
        { figure: { label: 'stack', value: '100 bb' }, title: 'at the table', rows: [{ label: 'pot', value: '6 bb' }, { label: 'to call', value: '2 bb' }, { label: 'behind', value: '98 bb' }] },
      ),
      step(
        'spr',
        'stack-to-pot ratio',
        'divide the effective stack by the pot. a low ratio means the hand is nearly all-in already; a high one means there is room to play.',
        { title: 'spr', rows: [{ label: 'stack', value: '90 bb' }, { label: 'pot', value: '30 bb' }, { label: 'spr', value: '3' }] },
      ),
    ],
  },
  {
    id: 'actions',
    title: 'actions',
    summary: 'fold, check, call, bet and raise',
    topic: 'fundamentals',
    minutes: 2,
    steps: [
      step(
        'vocabulary',
        'five things you can do',
        'fold gives up the hand. check passes the action with no bet. call matches the current bet. bet starts the betting. raise increases it.',
        { title: 'actions', rows: [{ label: 'fold', value: 'give up' }, { label: 'check', value: 'no bet' }, { label: 'call', value: 'match' }, { label: 'bet', value: 'start' }, { label: 'raise', value: 'increase' }] },
      ),
    ],
  },
  {
    id: 'starting-hands',
    title: 'starting hands',
    summary: 'which hands are strong and which are weak',
    topic: 'fundamentals',
    minutes: 5,
    steps: [
      step(
        'categories',
        'pairs, suited, connected',
        'a pair is two of the same rank. suited cards can make a flush. connected cards can make a straight. a hand with all three is premium.',
        { title: 'hand quality', rows: [{ label: 'AA', value: 'best' }, { label: 'AKs', value: 'premium' }, { label: '76s', value: 'playable' }, { label: '72o', value: 'fold' }], cards: ['As', 'Ah', 'Ks', 'Qs', '7h', '6h', '7c', '2d'] },
      ),
      step(
        'position',
        'the same hand changes value',
        'K-9 suited is a fold from early position and a raise on the button. position changes how often you realise your equity, so it changes what you play.',
        { title: 'K9s by seat', rows: [{ label: 'LJ', value: 'fold' }, { label: 'CO', value: 'raise' }, { label: 'BTN', value: 'raise' }] },
      ),
    ],
    drill: 'preflop',
  },
  {
    id: 'bankroll',
    title: 'bankroll management',
    summary: 'play within your limits',
    topic: 'fundamentals',
    minutes: 2,
    steps: [
      step(
        'buffer',
        'variance is not a rumour',
        'even a winning player can lose for thousands of hands. keep at least 30 buy-ins for cash games so a normal downswing does not end your game.',
        { title: 'cash game', rows: [{ label: 'buy-in', value: '100 bb' }, { label: 'recommended', value: '30 buy-ins' }, { label: 'minimum', value: '20 buy-ins' }] },
      ),
    ],
  },
  {
    id: 'pot-odds',
    title: 'pot odds',
    summary: 'learn when a call is worth it',
    topic: 'math',
    minutes: 5,
    steps: [
      step(
        'price',
        'a call is a purchase',
        'you are buying a share of the pot. the price is your call, divided by your call plus what is already out there.',
        { figure: { label: 'pot', value: '10 bb' }, title: 'villain bets 5 bb', rows: [{ label: 'villain', value: '5 bb' }, { label: 'you call', value: '5 bb' }, { label: 'risk', value: '5 bb' }, { label: 'reward', value: '15 bb' }, { label: 'need', value: '25%' }] },
      ),
      step(
        'formula',
        'risk over risk plus reward',
        '5 to win 15 means you need 5 ÷ 20, or 25%. any time your hand wins more often than that, calling makes money.',
        { title: 'the formula', rows: [{ label: 'risk', value: 'your call' }, { label: 'reward', value: 'pot + their bet' }, { label: 'need', value: 'risk ÷ (risk + reward)' }] },
      ),
      step(
        'habit',
        'compare, then act',
        'estimate your equity, compare it to the price, and only call when you are above it. the drill is the habit.',
        { title: 'decision', rows: [{ label: 'equity', value: '32%' }, { label: 'price', value: '25%' }, { label: 'call', value: 'profitable' }] },
      ),
    ],
    drill: 'potOdds',
  },
  {
    id: 'equity',
    title: 'equity',
    summary: 'learn your share of the pot',
    topic: 'math',
    minutes: 4,
    steps: [
      step(
        'share',
        'equity is a percentage of the pot',
        'equity is how often your hand wins if all remaining cards are dealt. 25% equity means you expect to win one time in four.',
        { figure: { label: 'pot', value: '20 bb' }, title: 'even hands', rows: [{ label: 'hero equity', value: '50%' }, { label: 'villain equity', value: '50%' }, { label: 'pot share', value: '10 bb' }] },
      ),
      step(
        'ahead-behind',
        'it changes street by street',
        'a flush draw can be behind now and ahead by the river. equity is a snapshot of the run-outs left, not a verdict on the hand.',
        { title: 'drawing', rows: [{ label: 'flop', value: '35%' }, { label: 'turn, blank', value: '18%' }, { label: 'river, hit', value: '100%' }] },
      ),
    ],
    drill: 'equity',
  },
  {
    id: 'outs',
    title: 'outs',
    summary: 'count the cards that can help',
    topic: 'math',
    minutes: 4,
    steps: [
      step(
        'counting',
        'an out is a card that improves you to a winner',
        'a flush draw has nine outs: thirteen of a suit, minus the two in your hand and the two on the board.',
        { title: 'flush draw', rows: [{ label: 'suit total', value: '13' }, { label: 'your hand', value: '2' }, { label: 'the board', value: '2' }, { label: 'outs', value: '9' }], cards: ['Ah', 'Kh', 'Qh', '7h', '2c'] },
      ),
      step(
        'shortcut',
        'four and two',
        'with two cards to come, multiply outs by four. with one card left, multiply by two. nine outs is roughly 36% on the flop and 18% on the turn.',
        { title: 'estimate', rows: [{ label: '9 outs · flop', value: '≈36%' }, { label: '9 outs · turn', value: '≈18%' }, { label: 'exact · flop', value: '35%' }] },
      ),
    ],
    drill: 'outs',
  },
  {
    id: 'call-or-fold',
    title: 'call or fold',
    summary: 'compare chance to pot odds',
    topic: 'math',
    minutes: 3,
    steps: [
      step(
        'comparison',
        'two numbers, one decision',
        'equity above the price: call. equity below it: fold. everything else in poker is an argument about those two numbers.',
        { title: 'example', rows: [{ label: 'price', value: '25%' }, { label: 'your equity', value: '32%' }, { label: 'decision', value: 'call' }] },
      ),
    ],
    drill: 'potOdds',
  },
  {
    id: 'implied-odds',
    title: 'implied odds',
    summary: 'learn when future money matters',
    topic: 'math',
    minutes: 3,
    steps: [
      step(
        'future',
        'the pot can grow after you call',
        'with a disguised draw you can win more than the current pot when you hit. that future money can justify a call the raw price says is thin.',
        { title: 'drawing to a straight', rows: [{ label: 'price', value: '28%' }, { label: 'equity now', value: '17%' }, { label: 'needed later', value: '11% of a stack' }] },
      ),
      step(
        'limits',
        'not a licence to call anything',
        'implied odds need a real chance of being paid, a hand that is actually disguised, and a villain with chips behind. otherwise it is just a story.',
        { title: 'checklist', rows: [{ label: 'chips behind', value: 'required' }, { label: 'disguise', value: 'required' }, { label: 'reverse implied', value: 'careful' }] },
      ),
    ],
  },
  {
    id: 'bluff-math',
    title: 'bluff math',
    summary: 'learn when a bluff makes money',
    topic: 'math',
    minutes: 3,
    steps: [
      step(
        'break-even',
        'how often it must work',
        'betting 10 into 20 risks 10 to win 20. it needs to work 10 ÷ 30, or 33%, to break even. the smaller the bet, the less often it must work.',
        { title: 'bluff 10 into 20', rows: [{ label: 'risk', value: '10' }, { label: 'reward', value: '20' }, { label: 'break-even', value: '33%' }] },
      ),
    ],
  },
  {
    id: 'expected-value',
    title: 'expected value',
    summary: 'learn if a decision makes money',
    topic: 'math',
    minutes: 4,
    steps: [
      step(
        'average',
        'ev is the average result of a decision',
        'multiply each outcome by its chance and add them up. calling a 25% draw for 5 into 20 returns 0.25 × 25 − 0.75 × 5, or +2.5.',
        { title: 'call ev', rows: [{ label: 'win', value: '25% · +20' }, { label: 'lose', value: '75% · −5' }, { label: 'ev', value: '+2.5' }] },
      ),
      step(
        'long-run',
        'one hand is noise',
        'a positive expectation still loses this hand a quarter of the time. ev is about the next thousand decisions, not this one.',
        { title: 'variance', rows: [{ label: 'edge', value: 'small' }, { label: 'hands to see it', value: 'many' }, { label: 'result tonight', value: 'unknown' }] },
      ),
    ],
  },
  {
    id: 'combos-and-blockers',
    title: 'combos & blockers',
    summary: 'count combinations and blocked hands',
    topic: 'math',
    minutes: 4,
    steps: [
      step(
        'counting',
        '169 shapes, 1326 combinations',
        'a pair has six combinations, suited hands four, offsuit twelve. that is why one labelled cell in a range grid is not one hand.',
        { title: 'combos', rows: [{ label: 'pair', value: '6' }, { label: 'suited', value: '4' }, { label: 'offsuit', value: '12' }, { label: 'total', value: '1326' }] },
      ),
      step(
        'blockers',
        'the cards you hold remove theirs',
        'holding the ace of hearts means the nut flush is less likely for them. blockers change the combos in their range, which changes your decision.',
        { title: 'blocking', rows: [{ label: 'A♥ in your hand', value: 'nut flush blocked' }, { label: 'their flush combos', value: 'fewer' }] },
      ),
    ],
  },
  {
    id: 'mtt-math',
    title: 'mtt math',
    summary: 'learn big blinds, antes, spr and icm',
    topic: 'math',
    minutes: 4,
    steps: [
      step(
        'depth',
        'tournaments are measured in big blinds',
        'a 30 bb stack plays differently from 100 bb: fewer streets, more shoving, less postflop play. antes add dead money, so stealing is cheaper.',
        { title: 'depth', rows: [{ label: 'deep', value: '60 bb+' }, { label: 'medium', value: '25–40 bb' }, { label: 'short', value: 'under 15 bb' }] },
      ),
      step(
        'icm',
        'chips are not cash',
        'near a pay jump, losing chips costs more than winning them gains. that pushes good players toward folding marginal spots on the bubble.',
        { title: 'bubble', rows: [{ label: 'chip ev', value: 'call' }, { label: 'icm ev', value: 'fold' }] },
      ),
    ],
  },
  {
    id: 'probabilities',
    title: 'probabilities',
    summary: 'learn the benchmark odds you see often',
    topic: 'math',
    minutes: 3,
    steps: [
      step(
        'benchmarks',
        'six numbers worth knowing',
        'a pocket pair flops a set about 12% of the time. an unpaired hand flops a pair about 29%. a flush draw completes by the river about 35%.',
        { title: 'benchmarks', rows: [{ label: 'pair → set', value: '12%' }, { label: 'unpaired → pair', value: '29%' }, { label: 'flush draw · 2 cards', value: '35%' }, { label: 'gutshot · 2 cards', value: '17%' }] },
      ),
    ],
  },
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}

export function lessonsByTopic(topic: LessonTopic): readonly Lesson[] {
  return LESSONS.filter((lesson) => lesson.topic === topic);
}

/** 1-based position in the full curriculum, shown in the player header. */
export function lessonPosition(id: string): number {
  return LESSONS.findIndex((lesson) => lesson.id === id) + 1;
}
