import { assign, setup } from 'xstate';
import { presetFor, summarizeRange, type Position, type Scenario } from '@poker/domain';

/**
 * Range explorer.
 *
 * Position, action and the inspected hand are three inputs that used to be
 * independent state, which meant the grid, the percentages and the seat diagram
 * could disagree for a frame. Here they are one context, and the derived values
 * come from one selector, so the header and the grid can never show different
 * ranges.
 */

export interface RangeContext {
  readonly position: Position;
  readonly scenario: Scenario;
  readonly inspected: string | null;
  /** A range the user has pinned to compare against the preset. */
  readonly pinned: string | null;
}

export type RangeEvent =
  | { type: 'SET_POSITION'; position: Position }
  | { type: 'SET_SCENARIO'; scenario: Scenario }
  | { type: 'INSPECT'; hand: string }
  | { type: 'BLUR' }
  | { type: 'PIN'; hand: string }
  | { type: 'UNPIN' };

export const rangeExplorerMachine = setup({
  types: {
    context: {} as RangeContext,
    events: {} as RangeEvent,
  },
  actions: {
    setPosition: assign(({ event }) => (event.type === 'SET_POSITION' ? { position: event.position, inspected: null } : {})),
    setScenario: assign(({ event }) => (event.type === 'SET_SCENARIO' ? { scenario: event.scenario, inspected: null } : {})),
    inspect: assign(({ event }) => (event.type === 'INSPECT' ? { inspected: event.hand } : {})),
    blur: assign({ inspected: null }),
    pin: assign(({ event }) => (event.type === 'PIN' ? { pinned: event.hand } : {})),
    unpin: assign({ pinned: null }),
  },
}).createMachine({
  id: 'rangeExplorer',
  initial: 'browsing',
  context: {
    position: 'LJ',
    scenario: 'open',
    inspected: null,
    pinned: null,
  },
  states: {
    browsing: {
      description: 'A preset is on screen. Nothing is selected, so the summary owns the header.',
      on: {
        INSPECT: { target: 'inspecting', actions: 'inspect' },
        SET_POSITION: { actions: 'setPosition' },
        SET_SCENARIO: { actions: 'setScenario' },
      },
    },

    inspecting: {
      description: 'One hand class is selected. Its combos and action are shown in place.',
      on: {
        BLUR: { target: 'browsing', actions: 'blur' },
        INSPECT: { target: 'inspecting', actions: 'inspect', reenter: false },
        PIN: { actions: 'pin' },
        UNPIN: { actions: 'unpin' },
        SET_POSITION: { target: 'browsing', actions: ['setPosition', 'blur'] },
        SET_SCENARIO: { target: 'browsing', actions: ['setScenario', 'blur'] },
      },
    },
  },
});

export function rangeView(context: RangeContext) {
  const preset = presetFor(context.position, context.scenario);
  return { preset, summary: summarizeRange(preset.notation) };
}
