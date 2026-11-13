import { assign, setup } from 'xstate';

/**
 * Command palette.
 *
 * The keyboard interactions that make a palette feel fast — open, filter, move,
 * run, close — are a state machine with a focus and a selection index, not four
 * `useState` calls racing each other. `executing` exists so a command cannot run
 * twice, and closing always clears the query, so reopening is a fresh palette.
 */

export interface CommandContext {
  readonly query: string;
  readonly index: number;
  readonly executed: string | null;
}

export type CommandEvent =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'CHANGE'; query: string }
  | { type: 'MOVE'; delta: number; count: number }
  | { type: 'RESET_INDEX' }
  | { type: 'RUN'; id: string };

export const commandMachine = setup({
  types: {
    context: {} as CommandContext,
    events: {} as CommandEvent,
  },
  guards: {
    hasQuery: ({ event }) => event.type === 'CHANGE' && event.query.trim().length > 0,
    canMove: ({ context, event }) => event.type === 'MOVE' && event.count > 0,
  },
  actions: {
    type: assign(({ event }) => (event.type === 'CHANGE' ? { query: event.query, index: 0 } : {})),
    move: assign(({ context, event }) => {
      if (event.type !== 'MOVE') return {};
      const count = Math.max(event.count, 1);
      const next = Math.min(Math.max(context.index + event.delta, 0), count - 1);
      return { index: next };
    }),
    clear: assign({ query: '', index: 0 }),
    run: assign(({ event }) => (event.type === 'RUN' ? { executed: event.id } : {})),
  },
}).createMachine({
  id: 'command',
  initial: 'closed',
  context: { query: '', index: 0, executed: null },
  states: {
    closed: {
      description: 'No palette. Nothing is listening for arrow keys.',
      on: { OPEN: { target: 'open', actions: 'clear' } },
    },

    open: {
      description: 'The palette is up. Typing filters, arrows move, escape closes.',
      initial: 'browsing',
      states: {
        browsing: {
          on: {
            CHANGE: { guard: 'hasQuery', target: 'searching', actions: 'type' },
            MOVE: { guard: 'canMove', actions: 'move' },
          },
        },
        searching: {
          on: {
            CHANGE: [
              { guard: 'hasQuery', target: 'searching', actions: 'type' },
              { target: 'browsing', actions: 'clear' },
            ],
            MOVE: { guard: 'canMove', actions: 'move' },
          },
        },
      },
      on: {
        RUN: { target: 'executing', actions: 'run' },
        CLOSE: { target: 'closed', actions: 'clear' },
      },
    },

    executing: {
      description: 'A command was chosen. Input is ignored for one beat while it commits.',
      after: { 180: 'closed' },
      exit: 'clear',
    },
  },
});
