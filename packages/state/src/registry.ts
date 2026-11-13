import type { AnyStateMachine } from 'xstate';
import { bootMachine } from './machines/boot';
import { commandMachine } from './machines/command';
import { drillMachine } from './machines/drill';
import { lessonMachine } from './machines/lesson';
import { oddsLabMachine } from './machines/oddsLab';
import { rangeExplorerMachine } from './machines/rangeExplorer';

/**
 * Every machine in the product, keyed by a stable id.
 *
 * One registry feeds three consumers — the catalog drift test, the generated
 * docs, and the in-app inspector — which is why they cannot drift apart.
 * Adding a machine without documenting it fails `npm test`.
 */
export const MACHINE_REGISTRY = {
  boot: bootMachine,
  drill: drillMachine,
  lesson: lessonMachine,
  oddsLab: oddsLabMachine,
  command: commandMachine,
  rangeExplorer: rangeExplorerMachine,
} as const satisfies Record<string, AnyStateMachine>;

export type MachineKey = keyof typeof MACHINE_REGISTRY;
export const MACHINE_KEYS = Object.keys(MACHINE_REGISTRY).sort() as MachineKey[];

export function machineById(id: string): AnyStateMachine | undefined {
  return (MACHINE_REGISTRY as Record<string, AnyStateMachine>)[id];
}
