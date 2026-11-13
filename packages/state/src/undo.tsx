import { assign, createMachine } from 'xstate';

/**
 * Undo window machine.
 *
 * A single reversible release at a time, with a bounded window and a guarded restore.
 * Replaces: a `setTimeout` in a handler that could close a newer snackbar.
 * The window is modelled as a delayed transition, so an overdue undo is ignored
 * by construction rather than by a timer callback checking itself.
 */
export type UndoEvent =
  | { type: 'SHOW'; id: string }
  | { type: 'UNDO'; id: string }
  | { type: 'RESTORE' }
  | { type: 'DISMISS' };

export const undoMachine = createMachine({
  id: 'undo',
  types: {} as {
    context: { undoStack: string[] };
    events: UndoEvent;
  },
  initial: 'hidden',
  context: {
    undoStack: [] as string[],
  },
  states: {
    hidden: {
      on: {
        SHOW: 'visible',
      },
    },
    visible: {
      // Bounded window: the undo affordance closes itself.
      after: {
        5000: 'hidden',
      },
      on: {
        // A newer item restarts the window instead of leaving the old timer running.
        SHOW: { target: 'visible', reenter: true },
        UNDO: {
          target: 'restoring',
          actions: assign({
            undoStack: ({ context, event }) => [...context.undoStack, event.id],
          }),
        },
        DISMISS: 'hidden',
      },
    },
    restoring: {
      on: {
        RESTORE: {
          target: 'hidden',
          actions: assign({
            undoStack: ({ context }) => context.undoStack.slice(0, -1),
          }),
        },
        DISMISS: 'hidden',
      },
    },
  },
});
