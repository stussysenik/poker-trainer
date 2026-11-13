import { assign, fromPromise, setup } from 'xstate';
import { monteCarloEquity } from '@poker/domain';
import type { Card, EquityResult } from '@poker/domain';

/**
 * The odds lab.
 *
 * Card entry is the classic unmodelled interaction: a tapped slot, a duplicate
 * card, a calculate button pressed twice, a result left on screen while the
 * board changes underneath it. Each of those is a state here. `calculating`
 * owns the async work, `rejected` owns the duplicate flash, and any edit while a
 * result is visible returns to editing rather than leaving a stale equity on the
 * table.
 */

export type Zone = 'board' | 'hero' | 'villain';
export type Slot = { readonly zone: Zone; readonly index: number };
export type Cards = Readonly<Record<Zone, readonly (Card | null)[]>>;

export interface OddsContext {
  readonly cards: Cards;
  readonly active: Slot;
  readonly mode: 'cards' | 'random';
  readonly result: EquityResult | null;
  readonly rejectedCard: Card | null;
}

export type OddsEvent =
  | { type: 'FOCUS'; slot: Slot }
  | { type: 'PICK'; card: Card }
  | { type: 'CLEAR' }
  | { type: 'CALCULATE' }
  | { type: 'RESET' }
  | { type: 'SET_MODE'; mode: 'cards' | 'random' };

const emptyCards: Cards = {
  board: [null, null, null, null, null],
  hero: [null, null],
  villain: [null, null],
};

function filled(cards: readonly (Card | null)[]): Card[] {
  return cards.filter((card): card is Card => card !== null);
}

function allPlaced(cards: Cards): Card[] {
  return [...filled(cards.board), ...filled(cards.hero), ...filled(cards.villain)];
}

function nextEmpty(cards: Cards, zone: Zone, from: number): Slot {
  const length = zone === 'board' ? 5 : 2;
  for (let offset = 0; offset < length; offset += 1) {
    const index = (from + offset) % length;
    if (cards[zone][index] === null) return { zone, index };
  }
  return { zone, index: from };
}

export interface SimulationRequest {
  readonly hero: Card[];
  readonly villain?: Card[];
  readonly board: Card[];
}

const simulate = fromPromise<EquityResult, SimulationRequest>(async ({ input }) => {
  // Yield a frame so the button's pressed state paints before the sampling
  // blocks the JS thread; 2,400 run-outs is fast but it is not free.
  await new Promise<void>((resolve) => setTimeout(resolve, 16));
  return monteCarloEquity({
    hero: input.hero,
    villain: input.villain,
    board: input.board,
    seed: 11,
    iterations: 2400,
  });
});

/**
 * The cards an equity result describes.
 *
 * "Exact cards" means exactly that: the villain the user entered is measured.
 * "Random hand" is the absence of a villain, which the simulator samples per
 * run-out. Keeping the rule here — not in the screen — is what stops a result
 * from describing a different table than the one on show.
 */
export function simulationRequest(context: OddsContext): SimulationRequest {
  const villain = filled(context.cards.villain);
  return {
    hero: filled(context.cards.hero),
    villain: context.mode === 'cards' && villain.length === 2 ? villain : undefined,
    board: filled(context.cards.board),
  };
}

export const oddsLabMachine = setup({
  types: {
    context: {} as OddsContext,
    events: {} as OddsEvent,
  },
  actors: { simulate },
  guards: {
    heroIsComplete: ({ context }) => filled(context.cards.hero).length === 2,
    cardIsUnused: ({ context, event }) =>
      event.type === 'PICK' && !allPlaced(context.cards).includes(event.card),
  },
  actions: {
    focus: assign(({ event }) => (event.type === 'FOCUS' ? { active: event.slot } : {})),
    place: assign(({ context, event }) => {
      if (event.type !== 'PICK') return {};
      const { zone, index } = context.active;
      const slots = [...context.cards[zone]];
      slots[index] = event.card;
      const cards: Cards = { ...context.cards, [zone]: slots };
      return { cards, active: nextEmpty(cards, zone, index), result: null, rejectedCard: null };
    }),
    reject: assign(({ context, event }) =>
      event.type === 'PICK' ? { rejectedCard: event.card, result: null } : {},
    ),
    /** Leaving a result for the picker: the number no longer describes the table. */
    revise: assign({ result: null }),
    clear: assign({
      cards: emptyCards,
      active: { zone: 'board', index: 0 },
      result: null,
      rejectedCard: null,
    }),
    setMode: assign(({ event }) => (event.type === 'SET_MODE' ? { mode: event.mode, result: null } : {})),
  },

}).createMachine({
  id: 'oddsLab',
  initial: 'editing',
  context: {
    cards: emptyCards,
    active: { zone: 'board', index: 0 },
    mode: 'cards',
    result: null,
    rejectedCard: null,
  },
  states: {
    editing: {
      description: 'Placing cards. Any change invalidates a previous result.',
      on: {
        FOCUS: { actions: 'focus' },
        PICK: [
          { guard: 'cardIsUnused', actions: 'place' },
          { target: '.rejected', actions: 'reject' },
        ],
        CLEAR: { actions: 'clear' },
        RESET: { actions: 'clear' },
        SET_MODE: { actions: 'setMode' },
        CALCULATE: { target: 'calculating', guard: 'heroIsComplete' },
      },
      initial: 'placing',
      states: {
        placing: {},
        rejected: {
          description: 'That card is already on the table. Say so, then return to placing.',
          after: { 900: 'placing' },
          on: { PICK: { target: 'placing', guard: 'cardIsUnused', actions: 'place' } },
        },
      },
    },

    calculating: {
      description: 'Sampling run-outs. Input is locked; the result is not yet real.',
      invoke: {
        src: 'simulate',
        input: ({ context }) => simulationRequest(context),
        onDone: { target: 'result', actions: assign({ result: ({ event }) => event.output }) },
        onError: 'error',
      },
    },

    result: {
      description: 'A measured result for exactly the cards on the table.',
      on: {
        FOCUS: { target: 'editing', actions: ['focus', 'revise'] },
        PICK: [
          { guard: 'cardIsUnused', target: 'editing', actions: 'place' },
          { target: 'editing', actions: 'reject' },
        ],
        CLEAR: { target: 'editing', actions: 'clear' },
        RESET: { target: 'editing', actions: 'clear' },
        SET_MODE: { target: 'editing', actions: 'setMode' },
      },
    },

    error: {
      description: 'The simulation failed. The cards are kept so nothing is retyped.',
      on: {
        CALCULATE: 'calculating',
        RESET: { target: 'editing', actions: 'clear' },
      },
    },
  },
});

export function heroReady(cards: Cards): boolean {
  return filled(cards.hero).length === 2;
}

/** Deterministic board fill for "random flop", excluding the cards in hand. */
export function randomBoard(existing: Cards, seed: number): Cards {
  const used = allPlaced(existing);
  const available: Card[] = Array.from({ length: 52 }, (_, card) => card).filter((card) => !used.includes(card));
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const board: (Card | null)[] = [null, null, null, null, null];
  for (let index = 0; index < 5; index += 1) {
    const pickIndex = Math.floor(next() * available.length);
    board[index] = available[pickIndex] ?? null;
    available.splice(pickIndex, 1);
  }
  return { ...existing, board };
}
