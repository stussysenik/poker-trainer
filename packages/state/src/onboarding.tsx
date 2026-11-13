import { assign, createMachine } from 'xstate';

/**
 * First-run walkthrough machine.
 *
 * Three named steps with a visited stack so back always lands on a screen already seen.
 * Replaces: `stepIndex` decremented by one, which desynchronises from what was actually visited.
 */
export type OnboardingEvent =
  | { type: 'NEXT' }
  | { type: 'BACK' }
  | { type: 'FINISH' };

export const onboardingMachine = createMachine({
  id: 'onboarding',
  types: {} as {
    context: { step: number; visited: string[] };
    events: OnboardingEvent;
  },
  initial: 'welcome',
  context: {
    step: 0,
    visited: [] as string[],
  },
  states: {
    welcome: {
      on: {
        NEXT: [
          {
            guard: ({ context }) => context.step < 2,
            target: 'welcome',
            actions: assign({
              step: ({ context }) => context.step + 1,
              visited: ({ context }) => [...context.visited, `step-${context.step}`],
            }),
          },
          // Out of steps: move on to the limit screen instead of dead-ending.
          { target: 'limit' },
        ],
      },
    },
    limit: {
      on: {
        NEXT: 'firstTask',
        BACK: 'welcome',
      },
    },
    firstTask: {
      on: {
        NEXT: 'done',
        BACK: 'limit',
      },
    },
    done: {
      on: {
        FINISH: 'done',
      },
    },
  },
});
