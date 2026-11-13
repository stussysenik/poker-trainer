import { assign, createMachine } from 'xstate';

/**
 * Today task list read machine.
 *
 * The first read, an explicit empty list, refresh, and retryable read failure for the home screen.
 * Replaces: `tasks = []` + `loaded` + `error`, where a pending read was indistinguishable from completion.
 */
export type TasksEvent =
  | { type: 'LOAD' }
  | { type: 'REFRESH' }
  | { type: 'LOAD_SUCCESS'; payload: unknown[] }
  | { type: 'LOAD_FAILURE'; payload: string }
  | { type: 'REFRESH_SUCCESS' }
  | { type: 'REFRESH_FAILURE'; payload: string }
  | { type: 'ERROR' }
  | { type: 'RETRY' };

export const tasksMachine = createMachine({
  id: 'tasks',
  types: {} as {
    context: {
      tasks: unknown[];
      error: string | null;
      loaded: boolean;
      refreshing: boolean;
    };
    events: TasksEvent;
  },
  initial: 'idle',
  context: {
    tasks: [] as unknown[],
    error: null as string | null,
    loaded: false,
    refreshing: false,
  },
  states: {
    idle: {
      on: {
        LOAD: 'loading',
      },
    },
    loading: {
      entry: assign({
        loaded: () => false,
      }),
      on: {
        LOAD_SUCCESS: {
          target: 'ready',
          actions: assign({
            tasks: ({ event }) => event.payload,
            loaded: () => true,
          }),
        },
        LOAD_FAILURE: {
          target: 'error',
          actions: assign({
            error: ({ event }) => event.payload,
            loaded: () => true,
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
        tasks: () => [],
      }),
      on: {
        LOAD: 'loading',
        REFRESH: 'refreshing',
      },
    },
    refreshing: {
      entry: assign({
        loaded: () => true,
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
      },
    },
  },
});
