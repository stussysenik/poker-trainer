import type { AnyStateMachine } from 'xstate';
import { captureMachine } from './capture';
import { appMachine } from './app';
import { insightsMachine } from './insights';
import { onboardingMachine } from './onboarding';
import { quizMachine } from './quiz';
import { taskRowMachine } from './taskRow';
import { tasksMachine } from './tasks';
import { transferMachine } from './transfer';
import { undoMachine } from './undo';

/**
 * Every machine in the product, keyed by a stable id.
 * This registry is the single entry point for the docs generator, the catalog drift test
 * and the in-app inspector — three consumers that would otherwise drift apart.
 */

export const MACHINE_REGISTRY: Record<string, AnyStateMachine> = {
  app: appMachine,
  capture: captureMachine,
  insights: insightsMachine,
  onboarding: onboardingMachine,
  quiz: quizMachine,
  taskRow: taskRowMachine,
  tasks: tasksMachine,
  transfer: transferMachine,
  undo: undoMachine,
};

/** Machine key type. */
export type MachineKey = keyof typeof MACHINE_REGISTRY;

interface MachineNodeConfig {
  on?: Record<string, unknown>;
  states?: Record<string, unknown>;
}

/**
 * Collect all state paths from a machine (for testing/inspector).
 */
export function collectStatePaths(machine: AnyStateMachine): string[] {
  const paths: string[] = [];
  const walk = (states: Record<string, unknown> | undefined, prefix: string): void => {
    if (!states) return;
    for (const [name, config] of Object.entries(states)) {
      const path = prefix ? `${prefix}.${name}` : name;
      paths.push(path);
      walk((config as MachineNodeConfig).states, path);
    }
  };
  walk((machine.config as MachineNodeConfig).states, '');
  return paths.sort();
}

/**
 * Collect all event types from a machine (for testing/inspector).
 */
export function collectEventTypes(machine: AnyStateMachine): string[] {
  const events = new Set<string>();
  const walk = (states: Record<string, unknown> | undefined): void => {
    if (!states) return;
    for (const config of Object.values(states)) {
      const node = config as MachineNodeConfig;
      for (const key of Object.keys(node.on ?? {})) events.add(key);
      walk(node.states);
    }
  };
  const root = machine.config as MachineNodeConfig;
  for (const key of Object.keys(root.on ?? {})) events.add(key);
  walk(root.states);
  return [...events].sort();
}
