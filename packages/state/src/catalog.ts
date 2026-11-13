/**
 * Static, JSON-safe description of every machine in the product.
 * The catalog is the agent contract: `states` and `events` are drift-tested
 * against the implementations in `registry.ts`, so it cannot rot silently.
 */
export interface MachineDoc {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly replaced: string;
  readonly states: readonly string[];
  readonly events: readonly string[];
  readonly guarantees: readonly string[];
}

export const MACHINE_CATALOG: readonly MachineDoc[] = [
  {
    id: 'app',
    title: 'Boot and first-run gate',
    summary:
      'Hydrates the local store, then gates the app behind onboarding or an explicit degraded screen.',
    replaced: '`isReady` + `isFirstRun` + nullable error, rendered over a half-mounted task list.',
    states: ['degraded', 'loading', 'onboardingActive', 'onboardingPersisting', 'ready'],
    events: [
      'BACK',
      'FAILURE',
      'FINISH',
      'NEXT',
      'ONBOARDING_DONE',
      'PERSIST_DONE',
      'PERSIST_FAILURE',
      'READY',
      'RETRY',
    ],
    guarantees: [
      'The app never renders past boot before hydration finishes.',
      'A failed bootstrap has a retry, not a white screen.',
      'Onboarding completion is persisted before the gate opens.',
    ],
  },
  {
    id: 'capture',
    title: 'Task capture and capacity gate',
    summary:
      'The add-task composer: closed, blocked by capacity, composing, saving, or failed. Exactly one at a time.',
    replaced: '`isComposerOpen`, `isSaving`, `error`, `isFull` four booleans with invalid combinations.',
    states: ['atCapacity', 'closed', 'composing', 'error', 'saving'],
    events: ['CHANGE', 'CLOSE', 'FAILURE', 'OPEN', 'RETRY', 'SUBMIT', 'SUCCESS'],
    guarantees: [
      'A second submit while saving cannot create a second task.',
      'Opening the composer at capacity lands in the capacity state, never a silently disabled button.',
      'A failed save keeps the draft so nothing typed is lost.',
      'Input longer than the limit is refused at the guard, not after the write.',
    ],
  },
  {
    id: 'insights',
    title: 'History and insights read',
    summary:
      'Loading, ready, empty, refreshing and retryable error states for the history screen.',
    replaced: '`data && !loading && !error` rendering with an empty array as a stand-in for empty.',
    states: ['empty', 'error', 'idle', 'loading', 'ready', 'refreshing'],
    events: [
      'DISMISS',
      'ERROR',
      'LOAD',
      'LOAD_FAILURE',
      'LOAD_SUCCESS',
      'REFRESH',
      'REFRESH_FAILURE',
      'REFRESH_SUCCESS',
      'RETRY',
    ],
    guarantees: [
      'Refreshing never blanks a populated history screen.',
      'A zero-history account is an explicit empty state, not a spinner that never ends.',
      'A failed refresh keeps the last good data and surfaces the error.',
    ],
  },
  {
    id: 'onboarding',
    title: 'First-run walkthrough',
    summary:
      'Three named steps (welcome, limit, first task) with a visited stack so back always lands on a screen already seen.',
    replaced: '`stepIndex` decremented by one, which desynchronises from what was actually visited.',
    states: ['done', 'firstTask', 'limit', 'welcome'],
    events: ['BACK', 'FINISH', 'NEXT'],
    guarantees: [
      'Back never fabricates a step the user has not seen.',
      'Finishing the walkthrough is idempotent.',
      'Running out of steps routes to the limit screen, never a dead end.',
    ],
  },
  {
    id: 'quiz',
    title: 'Quiz exercise',
    summary:
      'Interactive poker exercise with question, submit, and feedback flow. One question at a time.',
    replaced: '`isQuestionOpen`, `isAnswering`, `isFeedback`, `isComplete` four booleans with invalid combinations.',
    states: ['closed', 'composing', 'idle', 'saving'],
    events: ['NEXT', 'OPEN', 'SUBMIT'],
    guarantees: [
      'A submission auto-resolves; the screen can never hang on an in-flight write.',
      'Advancing is only possible after feedback completes.',
      'XP is awarded exactly once per answered question.',
    ],
  },
  {
    id: 'taskRow',
    title: 'Swipeable task row',
    summary:
      'Per-row gesture lifecycle. Tap or swipe arms a resolution, which is committed once and only once.',
    replaced: '`translateX` + `isCompleting` + `isSwiping`, duplicated across row, list and screen.',
    states: ['committing', 'dragging', 'resolved', 'resting'],
    events: ['DRAG_END', 'DRAG_MOVE', 'DRAG_START', 'RESET', 'RESOLVE', 'RETRY', 'TAP'],
    guarantees: [
      'Gesture events are ignored while a write is in flight.',
      'Any release returns the row to resting without writing.',
      'A tap and a flick cannot both resolve the same task.',
      'RESET always returns the row to resting, from any state.',
    ],
  },
  {
    id: 'tasks',
    title: 'Today task list read',
    summary:
      'The first read, an explicit empty list, refresh, and retryable read failure for the home screen.',
    replaced: '`tasks = []` + `loaded` + `error`, where a pending read was indistinguishable from completion.',
    states: ['empty', 'error', 'idle', 'loading', 'ready', 'refreshing'],
    events: [
      'ERROR',
      'LOAD',
      'LOAD_FAILURE',
      'LOAD_SUCCESS',
      'REFRESH',
      'REFRESH_FAILURE',
      'REFRESH_SUCCESS',
      'RETRY',
    ],
    guarantees: [
      'A pending read is never mistaken for a completed one.',
      'Refreshing keeps the last good rows on screen instead of blanking the list.',
      'A failed refresh surfaces the error without discarding local data.',
      'A first read that fails has a retry path, not a permanent empty screen.',
    ],
  },
  {
    id: 'transfer',
    title: 'Export and import',
    summary:
      'Read-only export, and a destructive import that must be inspected and confirmed.',
    replaced: '`isImporting` with the file parse and the database write in the same try block.',
    states: [
      'applying',
      'confirming',
      'error',
      'exported',
      'exporting',
      'idle',
      'imported',
      'inspecting',
    ],
    events: [
      'APPLY',
      'APPLY_DONE',
      'APPLY_FAILURE',
      'CANCEL',
      'CONFIRM',
      'EXPORT',
      'EXPORT_DONE',
      'IMPORT',
      'RESET',
      'RETRY',
    ],
    guarantees: [
      'An import can never write before its preview is confirmed.',
      'Cancelling at any step returns to idle with nothing applied.',
      'A failed apply surfaces the error and keeps the retry path.',
    ],
  },
  {
    id: 'undo',
    title: 'Undo window',
    summary:
      'A single reversible release at a time, with a bounded window and a guarded restore.',
    replaced: 'A setTimeout in a handler that could close a newer snackbar.',
    states: ['hidden', 'restoring', 'visible'],
    events: ['DISMISS', 'RESTORE', 'SHOW', 'UNDO'],
    guarantees: [
      'Undo after the five second window is ignored by construction.',
      'Showing a second item restarts the window instead of leaving a stale timer.',
      'Undo cannot fire twice while a restore is running.',
    ],
  },
];

/** JSON-safe agent view of the catalog. */
export function getAgentCatalog(): { schemaVersion: 1; machines: readonly MachineDoc[] } {
  return { schemaVersion: 1, machines: MACHINE_CATALOG };
}
