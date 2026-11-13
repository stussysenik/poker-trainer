import { deckWithout, seededRng, type Card, type Rng } from './cards';
import { compareHands, evaluate } from './hand';

/**
 * Equity by Monte Carlo, seeded.
 *
 * Exact enumeration over 47·46/2 run-outs is affordable on a server and hostile
 * on a phone mid-drill, so the simulator samples. Seeding matters more than
 * precision here: the same drill must always show the same number, in the app,
 * in a test, and in a bug report six months later.
 */

export interface EquityRequest {
  readonly hero: readonly Card[];
  readonly villain?: readonly Card[] | null;
  readonly board?: readonly Card[];
  /** 1 = hero wins, 0.5 = chop. Villain is a random hand when omitted. */
  readonly iterations?: number;
  readonly seed?: number;
  readonly rng?: Rng;
}

export interface EquityResult {
  /** 0..1 */
  readonly equity: number;
  readonly win: number;
  readonly tie: number;
  readonly loss: number;
  readonly iterations: number;
}

export function monteCarloEquity({
  hero,
  villain,
  board = [],
  iterations = 2400,
  seed = 7,
  rng,
}: EquityRequest): EquityResult {
  if (hero.length !== 2) throw new Error('hero needs two cards');
  if (board.length > 5) throw new Error('board has at most five cards');

  const random = rng ?? seededRng(seed);
  const dead = [...hero, ...(villain ?? []), ...board];
  let win = 0;
  let tie = 0;

  for (let i = 0; i < iterations; i += 1) {
    const deck = deckWithout(dead);
    // Fisher-Yates only as far as we need it: two villain cards plus the run-out.
    const needed = (villain && villain.length === 2 ? 0 : 2) + (5 - board.length);
    const drawn: Card[] = [];
    for (let k = 0; k < needed; k += 1) {
      const index = Math.floor(random() * deck.length);
      const card = deck[index];
      if (card === undefined) break;
      drawn.push(card);
      deck[index] = deck[deck.length - 1] as Card;
      deck.pop();
    }

    const villainHand = villain && villain.length === 2 ? villain : drawn.splice(0, 2);
    const fullBoard = [...board, ...drawn];
    const heroValue = evaluate([...hero, ...fullBoard]);
    const villainValue = evaluate([...villainHand, ...fullBoard]);
    const diff = compareHands(heroValue, villainValue);
    if (diff > 0) win += 1;
    else if (diff === 0) tie += 1;
  }

  const loss = iterations - win - tie;
  return {
    equity: (win + tie / 2) / iterations,
    win,
    tie,
    loss,
    iterations,
  };
}

/**
 * Outs to equity for the next two cards, ignoring redraws.
 * The classic shortcut: 1 - C(47-outs, 2) / C(47, 2). Good to a fraction of a
 * percent for the counts players actually memorise, and honest about its limits.
 */
export function outsToEquity(outs: number, unseen = 47): number {
  if (outs <= 0) return 0;
  if (outs >= unseen) return 1;
  const missBoth = ((unseen - outs) * (unseen - outs - 1)) / (unseen * (unseen - 1));
  return 1 - missBoth;
}
