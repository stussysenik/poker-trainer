/**
 * @poker/state — interaction state, as machines.
 *
 * Screens subscribe; they do not invent booleans. The registry makes every
 * machine discoverable, the catalog documents it, and the agent bridge reports
 * it live — three views of one source of truth.
 */

export { bootMachine } from './machines/boot';
export { drillMachine, drillProgress } from './machines/drill';
export type { DrillContext, DrillEvent, DrillInput } from './machines/drill';
export { lessonMachine, lessonStepCount } from './machines/lesson';
export type { LessonContext, LessonEvent } from './machines/lesson';
export { oddsLabMachine, heroReady, randomBoard } from './machines/oddsLab';
export type { OddsContext, OddsEvent, Cards, Slot, Zone } from './machines/oddsLab';
export { commandMachine } from './machines/command';
export type { CommandContext, CommandEvent } from './machines/command';
export { rangeExplorerMachine, rangeView } from './machines/rangeExplorer';
export type { RangeContext, RangeEvent } from './machines/rangeExplorer';

export { MACHINE_REGISTRY, MACHINE_KEYS, machineById } from './registry';
export type { MachineKey } from './registry';

export { MACHINE_CATALOG, getAgentCatalog, catalogFor, renderCatalogMarkdown } from './catalog';
export type { AgentCatalog, AgentMachineDoc, AgentState, AgentSession } from './agent';
export { getSessionState, subscribeAgentState, publishAgentState, snapshotPath } from './agent';

export { useActor, useAgentPublish, useAgentSession } from './react';
