import { assign, createMachine } from 'xstate';

/**
 * Quiz exercise machine.
 *
 * One question at a time: closed, answering, submitting, then feedback.
 * Exactly one state at a time. The submission auto-resolves after a short
 * delay so the screen shows progress instead of hanging on an in-flight write.
 */
export type QuizEvent =
  | { type: 'OPEN' }
  | { type: 'SUBMIT' }
  | { type: 'NEXT' };

export const quizMachine = createMachine({
  id: 'quiz',
  types: {} as {
    context: { step: number; xp: number };
    events: QuizEvent;
  },
  initial: 'idle',
  context: {
    step: 1,
    xp: 0,
  },
  states: {
    idle: {
      on: {
        OPEN: 'composing',
      },
    },
    composing: {
      on: {
        SUBMIT: 'saving',
      },
    },
    saving: {
      after: {
        800: {
          target: 'closed',
          actions: assign({
            xp: ({ context }) => context.xp + 10,
          }),
        },
      },
    },
    closed: {
      on: {
        NEXT: {
          target: 'composing',
          actions: assign({
            step: ({ context }) => context.step + 1,
          }),
        },
      },
    },
  },
});
