import { assign, setup } from 'xstate';
import { LESSONS, lessonById, type Lesson } from '@poker/domain';

/**
 * The lesson player.
 *
 * Two things here are easy to get wrong with booleans and correct with a
 * machine: "back" must return to the last step you actually saw (a history of
 * visits, not index minus one), and the reference sheet must return you to
 * exactly the step you opened it from. The `reference` state is a deep history
 * state's reason to exist: closing it resumes the step, never restarts it.
 */

export interface LessonInput {
  readonly lessonId: string;
  readonly lesson?: Lesson;
}

export interface LessonContext {
  readonly lesson: Lesson;
  readonly index: number;
  /** Step indices in the order they were visited. Back pops one. */
  readonly visited: readonly number[];
  readonly completed: boolean;
}

export type LessonEvent =
  | { type: 'START' }
  | { type: 'NEXT' }
  | { type: 'BACK' }
  | { type: 'OPEN_REFERENCE' }
  | { type: 'CLOSE_REFERENCE' }
  | { type: 'RESTART' }
  | { type: 'CLOSE' };

export const lessonMachine = setup({
  types: {
    context: {} as LessonContext,
    events: {} as LessonEvent,
    input: {} as LessonInput,
  },
  guards: {
    atLastStep: ({ context }) => context.index >= context.lesson.steps.length - 1,
    canGoBack: ({ context }) => context.visited.length > 1,
  },
  actions: {
    advance: assign(({ context }) => {
      const next = Math.min(context.index + 1, context.lesson.steps.length - 1);
      return { index: next, visited: [...context.visited, next] };
    }),
    back: assign(({ context }) => {
      const visited = context.visited.slice(0, -1);
      return { index: visited[visited.length - 1] ?? 0, visited };
    }),
    restart: assign({ index: 0, visited: [0] }),
  },
}).createMachine({
  id: 'lesson',
  initial: 'closed',
  context: ({ input }) => ({
    lesson: input.lesson ?? lessonById(input.lessonId) ?? (LESSONS[0] as Lesson),
    index: 0,
    visited: [0],
    completed: false,
  }),
  states: {
    closed: {
      description: 'The player is not on screen.',
      on: { START: 'studying' },
    },

    studying: {
      description: 'A step is open. Next and back move within the visit history.',
      initial: 'step',
      states: {
        /** Deep history target: returns to the exact step we left, including substate. */
        hist: { type: 'history', history: 'deep' },

        step: {
          on: {
            NEXT: [
              { guard: 'atLastStep', target: '#lesson.complete' },
              { target: 'step', actions: 'advance' },
            ],
            BACK: { target: 'step', guard: 'canGoBack', actions: 'back' },
            OPEN_REFERENCE: 'reference',
          },
        },

        reference: {
          description: 'The glossary sheet is up. The lesson has not moved.',
          on: { CLOSE_REFERENCE: 'hist' },
        },
      },
    },

    complete: {
      description: 'The last step was read. Restart or leave.',
      on: {
        RESTART: { target: 'studying.step', actions: 'restart' },
        CLOSE: 'closed',
      },
    },
  },
});

export function lessonStepCount(lesson: Lesson): number {
  return lesson.steps.length;
}
