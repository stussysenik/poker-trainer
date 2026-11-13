import { assign, createMachine } from 'xstate';

/**
 * Swipeable task row machine.
 *
 * Per-row gesture lifecycle. Tap or swipe arms a resolution, which is committed once and only once.
 * Replaces: `translateX` + `isCompleting` + `isSwiping`, duplicated across row, list and screen.
 */
export type TaskRowEvent =
  | { type: 'TAP' }
  | { type: 'DRAG_START' }
  | { type: 'DRAG_MOVE'; deltaX: number }
  | { type: 'DRAG_END'; deltaX: number }
  | { type: 'RESOLVE' }
  | { type: 'RETRY' }
  | { type: 'RESET' };

export const taskRowMachine = createMachine({
  id: 'taskRow',
  // RESET returns to resting from any state; the row always has an escape hatch.
  on: {
    RESET: '.resting',
  },
  types: {} as {
    context: { translateX: number; isSwiping: boolean };
    events: TaskRowEvent;
  },
  initial: 'resting',
  context: {
    translateX: 0,
    isSwiping: false,
  },
  states: {
    resting: {
      on: {
        TAP: 'committing',
        DRAG_START: 'dragging',
      },
    },
    dragging: {
      on: {
        DRAG_MOVE: {
          target: 'dragging',
          actions: assign({
            translateX: ({ event }) => event.deltaX,
            isSwiping: () => true,
          }),
        },
        // Any release returns the row to rest; only a resolved commit writes.
        DRAG_END: {
          target: 'resting',
          actions: assign({
            translateX: () => 0,
            isSwiping: () => false,
          }),
        },
      },
    },
    committing: {
      on: {
        RESOLVE: 'resolved',
        RETRY: 'resting',
      },
    },
    resolved: {
      on: {
        TAP: 'resting',
      },
    },
  },
});
