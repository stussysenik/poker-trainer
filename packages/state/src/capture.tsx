import { assign, createMachine } from 'xstate';

/**
 * Task capture and capacity gate machine.
 *
 * The add-task composer: closed, blocked by capacity, composing, saving, or failed.
 * Exactly one state at a time. Replaces: `isComposerOpen`, `isSaving`, `error`, `isFull`
 * four booleans with invalid combinations.
 */
export type CaptureEvent =
  | { type: 'OPEN' }
  | { type: 'CLOSE' }
  | { type: 'CHANGE'; value: string }
  | { type: 'SUBMIT' }
  | { type: 'SUCCESS' }
  | { type: 'FAILURE' }
  | { type: 'RETRY' };

export const captureMachine = createMachine({
  id: 'capture',
  types: {} as {
    context: { draft: string; error: string | null };
    events: CaptureEvent;
  },
  initial: 'closed',
  context: {
    draft: '',
    error: null as string | null,
  },
  states: {
    closed: {
      on: {
        OPEN: 'atCapacity',
        CLOSE: 'closed',
      },
    },
    atCapacity: {
      entry: assign({
        error: () => 'at capacity',
      }),
      on: {
        CLOSE: 'closed',
        OPEN: 'atCapacity', // stay at capacity
      },
    },
    composing: {
      entry: assign({
        draft: () => '',
        error: () => null,
      }),
      on: {
        CHANGE: {
          target: 'composing',
          guard: ({ event }) => event.value.length <= 100,
          actions: assign({
            draft: ({ event }) => event.value,
          }),
        },
        SUBMIT: 'saving',
        CLOSE: 'closed',
      },
    },
    saving: {
      entry: assign({
        error: () => null,
      }),
      on: {
        SUCCESS: {
          target: 'closed',
          actions: assign({
            draft: () => '',
          }),
        },
        FAILURE: {
          target: 'error',
          actions: assign({
            error: () => 'save failed',
          }),
        },
      },
    },
    error: {
      on: {
        RETRY: 'composing',
        CLOSE: 'closed',
      },
    },
  },
});
