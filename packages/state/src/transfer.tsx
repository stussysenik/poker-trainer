import { assign, createMachine } from 'xstate';

/**
 * Export and import machine.
 *
 * Read-only export, and a destructive import that must be inspected and confirmed.
 * Replaces: `isImporting` with the file parse and the database write in the same try block.
 */
export type TransferEvent =
  | { type: 'EXPORT' }
  | { type: 'EXPORT_DONE' }
  | { type: 'IMPORT'; payload?: { taskCount?: number } }
  | { type: 'CONFIRM' }
  | { type: 'APPLY' }
  | { type: 'APPLY_DONE' }
  | { type: 'APPLY_FAILURE'; payload: string }
  | { type: 'CANCEL' }
  | { type: 'RESET' }
  | { type: 'RETRY' };

export const transferMachine = createMachine({
  id: 'transfer',
  types: {} as {
    context: {
      error: string | null;
      preview: { taskCount: number } | null;
    };
    events: TransferEvent;
  },
  initial: 'idle',
  context: {
    error: null as string | null,
    preview: null as { taskCount: number } | null,
  },
  states: {
    idle: {
      on: {
        EXPORT: 'exporting',
        IMPORT: 'inspecting',
      },
    },
    exporting: {
      on: {
        EXPORT_DONE: 'exported',
      },
    },
    exported: {
      on: {
        CANCEL: 'idle',
      },
    },
    inspecting: {
      entry: assign({
        preview: ({ event }) =>
          event.type === 'IMPORT'
            ? { taskCount: event.payload?.taskCount ?? 0 }
            : null,
      }),
      on: {
        CONFIRM: 'confirming',
        CANCEL: 'idle',
      },
    },
    confirming: {
      on: {
        APPLY: 'applying',
        CANCEL: 'idle',
      },
    },
    applying: {
      entry: assign({
        error: () => null,
      }),
      on: {
        APPLY_DONE: 'imported',
        APPLY_FAILURE: {
          target: 'error',
          actions: assign({
            error: ({ event }) => event.payload,
          }),
        },
      },
    },
    imported: {
      on: {
        CANCEL: 'idle',
      },
    },
    error: {
      on: {
        RESET: 'idle',
        RETRY: 'inspecting',
      },
    },
  },
});
