import { assign, createMachine } from 'xstate';

/**
 * App navigation and bootstrap machine.
 *
 * Hydrates the local store, then gates the app behind onboarding or an
 * explicit degraded screen. Replaces: `isReady` + `isFirstRun` + nullable error,
 * rendered over a half-mounted task list.
 */
export type AppEvent =
  | { type: 'READY' }
  | { type: 'FAILURE' }
  | { type: 'RETRY' }
  | { type: 'ONBOARDING_DONE' }
  | { type: 'NEXT' }
  | { type: 'BACK' }
  | { type: 'FINISH' }
  | { type: 'PERSIST_DONE' }
  | { type: 'PERSIST_FAILURE' };

export const appMachine = createMachine({
  id: 'app',
  types: {} as {
    context: {
      error: string | null;
      hasOnboarded: boolean;
      activeTaskCount: number;
      step: number;
    };
    events: AppEvent;
  },
  initial: 'loading',
  context: {
    error: null as string | null,
    hasOnboarded: false,
    activeTaskCount: 0,
    step: 0,
  },
  states: {
    loading: {
      on: {
        READY: 'ready',
        FAILURE: 'degraded',
      },
    },
    ready: {
      on: {
        // Starting onboarding for a returning user is idempotent.
        ONBOARDING_DONE: 'onboardingActive',
        RETRY: 'loading',
      },
    },
    onboardingActive: {
      entry: assign({
        step: () => 0,
      }),
      on: {
        NEXT: {
          guard: ({ context }) => context.step < 2,
          target: 'onboardingActive',
          actions: assign({
            step: ({ context }) => context.step + 1,
          }),
        },
        BACK: {
          guard: ({ context }) => context.step > 0,
          target: 'onboardingActive',
          actions: assign({
            step: ({ context }) => context.step - 1,
          }),
        },
        FINISH: 'onboardingPersisting',
      },
    },
    onboardingPersisting: {
      on: {
        PERSIST_DONE: 'ready',
        PERSIST_FAILURE: 'degraded',
      },
    },
    degraded: {
      on: {
        RETRY: 'loading',
      },
    },
  },
});
