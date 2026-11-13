import { assign, setup } from 'xstate';

/**
 * Boot.
 *
 * The gate that used to be `isLoading && !error && hasOnboarded` rendered a
 * flash of the wrong screen on every cold start. Here the app is in exactly one
 * of four states, and the shell never mounts before hydration finishes.
 *
 * The machine owns the state, not the I/O: the provider performs the read and
 * reports back with one of two events, which keeps the machine synchronous,
 * instant to test, and free of a promise that can settle after unmount.
 */

export interface BootContext {
  readonly error: string | null;
  readonly hydratedAt: number | null;
}

export type BootEvent =
  | { type: 'HYDRATED'; firstRun: boolean; at: number }
  | { type: 'HYDRATION_FAILED'; reason: string }
  | { type: 'ONBOARDING_DONE' }
  | { type: 'SKIP_ONBOARDING' }
  | { type: 'RETRY' };

export const bootMachine = setup({
  types: {
    context: {} as BootContext,
    events: {} as BootEvent,
  },
  actions: {
    hydrated: assign(({ event }) =>
      event.type === 'HYDRATED' ? { hydratedAt: event.at, error: null } : {},
    ),
    failed: assign(({ event }) =>
      event.type === 'HYDRATION_FAILED' ? { error: event.reason } : {},
    ),
    clearError: assign({ error: null }),
  },
}).createMachine({
  id: 'boot',
  initial: 'loading',
  context: { error: null, hydratedAt: null },
  states: {
    loading: {
      description: 'Reading local data. No screen that needs data may mount.',
      on: {
        HYDRATED: [
          { guard: ({ event }) => event.type === 'HYDRATED' && event.firstRun, target: 'onboarding', actions: 'hydrated' },
          { target: 'ready', actions: 'hydrated' },
        ],
        HYDRATION_FAILED: { target: 'degraded', actions: 'failed' },
      },
    },

    onboarding: {
      description: 'First run. The trainer is explained before it is shown.',
      on: {
        ONBOARDING_DONE: 'ready',
        SKIP_ONBOARDING: 'ready',
      },
    },

    ready: {
      description: 'Local data is hydrated. Screens may mount.',
    },

    degraded: {
      description: 'Hydration failed. The user gets a retry, not a blank screen.',
      on: {
        RETRY: { target: 'loading', actions: 'clearError' },
      },
    },
  },
});
