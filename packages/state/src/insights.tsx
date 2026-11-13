import { assign, createMachine } from 'xstate';

/**
 * History and insights read machine.
 *
 * Loading, ready, empty, refreshing and retryable error states for the history screen.
 * Replaces: `data && !loading && !error` rendering with an empty array as a stand-in for empty.
 */
export type InsightsEvent =
  | { type: 'LOAD' }
  | { type: 'REFRESH' }
  | { type: 'LOAD_SUCCESS'; payload: unknown[] }
  | { type: 'LOAD_FAILURE'; payload: string }
  | { type: 'REFRESH_SUCCESS'; payload?: unknown[] }
  | { type: 'REFRESH_FAILURE'; payload: string }
  | { type: 'ERROR' }
  | { type: 'RETRY' }
  | { type: 'DISMISS' };

export const insightsMachine = createMachine({
  id: 'insights',
  types: {} as {
    context: { data: unknown[]; error: string | null; refreshing: boolean };
    events: InsightsEvent;
  },
  initial: 'idle',
  context: {
    data: [] as unknown[],
    error: null as string | null,
    refreshing: false,
  },
  states: {
    idle: {
      on: {
        LOAD: 'loading',
        REFRESH: 'refreshing',
      },
    },
    loading: {
      entry: assign({
        refreshing: () => true,
      }),
      on: {
        LOAD_SUCCESS: {
          target: 'ready',
          actions: assign({
            data: ({ event }) => event.payload,
            refreshing: () => false,
          }),
        },
        LOAD_FAILURE: {
          target: 'error',
          actions: assign({
            error: ({ event }) => event.payload,
            refreshing: () => false,
          }),
        },
      },
    },
    ready: {
      on: {
        REFRESH: 'refreshing',
        ERROR: 'error',
      },
    },
    empty: {
      entry: assign({
        data: () => [],
      }),
      on: {
        LOAD: 'loading',
        REFRESH: 'refreshing',
      },
    },
    refreshing: {
      entry: assign({
        refreshing: () => true,
      }),
      on: {
        REFRESH_SUCCESS: {
          target: 'ready',
          actions: assign({
            refreshing: () => false,
          }),
        },
        REFRESH_FAILURE: {
          target: 'error',
          actions: assign({
            refreshing: () => false,
            error: ({ event }) => event.payload,
          }),
        },
      },
    },
    error: {
      on: {
        RETRY: 'loading',
        DISMISS: 'empty',
      },
    },
  },
});
