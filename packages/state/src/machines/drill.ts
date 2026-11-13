import { assign, setup } from 'xstate';
import { createDrill, nextSeed, type Drill, type DrillMode } from '@poker/domain';

/**
 * The drill session.
 *
 * This machine replaces four booleans that used to describe the screen:
 * `isLoading`, `isAnswered`, `isCorrect`, `hasNext`. They could all be true at
 * once; this cannot. The answer is accepted in exactly one state, the reveal is
 * a state rather than a flag, and the summary is reachable only after the last
 * question — so a double tap on an option can never score twice.
 */

export interface DrillInput {
  readonly mode: DrillMode;
  readonly seed?: number;
  readonly total?: number;
}

export interface DrillContext {
  readonly mode: DrillMode;
  readonly seed: number;
  readonly total: number;
  readonly index: number;
  readonly drill: Drill | null;
  readonly selected: number | null;
  readonly correct: number;
  readonly incorrect: number;
  readonly lastCorrect: boolean | null;
}

export type DrillEvent =
  | { type: 'START' }
  | { type: 'ANSWER'; index: number }
  | { type: 'NEXT' }
  | { type: 'RESTART' };

const initialSeed = 0x5eed;

export const drillMachine = setup({
  types: {
    context: {} as DrillContext,
    events: {} as DrillEvent,
    input: {} as DrillInput,
  },
  guards: {
    answerIsValid: ({ context, event }) =>
      event.type === 'ANSWER' &&
      context.drill !== null &&
      event.index >= 0 &&
      event.index < context.drill.options.length,
    isLastQuestion: ({ context }) => context.index >= context.total - 1,
  },
  actions: {
    begin: assign(({ context }) => ({
      drill: createDrill(context.mode, context.seed),
      index: 0,
      selected: null,
      lastCorrect: null,
      correct: 0,
      incorrect: 0,
    })),
    reveal: assign(({ context, event }) => {
      if (event.type !== 'ANSWER' || !context.drill) return {};
      const isCorrect = event.index === context.drill.answerIndex;
      return {
        selected: event.index,
        lastCorrect: isCorrect,
        correct: context.correct + (isCorrect ? 1 : 0),
        incorrect: context.incorrect + (isCorrect ? 0 : 1),
      };
    }),
    advance: assign(({ context }) => {
      const seed = nextSeed(context.seed);
      return {
        seed,
        index: context.index + 1,
        drill: createDrill(context.mode, seed),
        selected: null,
        lastCorrect: null,
      };
    }),
  },
}).createMachine({
  id: 'drill',
  initial: 'idle',
  context: ({ input }) => ({
    mode: input.mode,
    seed: input.seed ?? initialSeed,
    total: input.total ?? 10,
    index: 0,
    drill: null,
    selected: null,
    correct: 0,
    incorrect: 0,
    lastCorrect: null,
  }),
  states: {
    idle: {
      description: 'No question on the table. Nothing is scoreable.',
      on: {
        START: { target: 'asking', actions: 'begin' },
      },
    },

    asking: {
      description: 'A question is on the table and has not been answered.',
      on: {
        ANSWER: { target: 'reveal', guard: 'answerIsValid', actions: 'reveal' },
      },
    },

    reveal: {
      description: 'The answer is locked. The why is visible. Nothing scores again.',
      on: {
        NEXT: [
          { guard: 'isLastQuestion', target: 'summary' },
          { target: 'asking', actions: 'advance', reenter: true },
        ],
      },
    },

    summary: {
      description: 'The last question was answered. Only a restart is valid.',
      on: {
        RESTART: { target: 'asking', actions: 'begin' },
      },
    },
  },
});

export type DrillSnapshot = {
  readonly value: 'idle' | 'asking' | 'reveal' | 'summary';
  readonly context: DrillContext;
};

/** Fraction answered, used by the session header. */
export function drillProgress(context: DrillContext): number {
  return context.total === 0 ? 0 : Math.min(1, context.index / context.total);
}
