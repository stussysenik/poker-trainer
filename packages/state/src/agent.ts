import type { AnyStateMachine } from 'xstate';

/**
 * Agent experience (AX).
 *
 * Two contracts, both JSON-safe and both drift-tested:
 *
 *  - static: `getAgentCatalog()` describes every machine, its states, its
 *    events and the guarantees it upholds, so an agent can plan before acting;
 *  - live: `getSessionState()` reports what is on screen right now, so an agent
 *    can check before it acts. The inspector screen renders exactly this
 *    payload — no parallel representation to rot.
 */

export const AGENT_SCHEMA_VERSION = 1;

export interface AgentMachineDoc {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly replaced: string;
  readonly states: readonly string[];
  readonly events: readonly string[];
  readonly guarantees: readonly string[];
}

export interface AgentCatalog {
  readonly schemaVersion: number;
  readonly machines: readonly AgentMachineDoc[];
}

export interface AgentState {
  readonly state: string;
  /** Nested state path, e.g. "editing.rejected". Same as `state` when flat. */
  readonly path: string;
  readonly updatedAt: number;
  readonly detail?: Record<string, string | number | boolean | null>;
}

export type AgentSession = {
  readonly schemaVersion: number;
  readonly updatedAt: number;
  readonly machines: Record<string, AgentState>;
};

type Listener = () => void;

const live = new Map<string, AgentState>();
const listeners = new Set<Listener>();
let sessionVersion = 0;

export function publishAgentState(id: string, state: string, detail?: AgentState['detail']): void {
  const previous = live.get(id);
  const next: AgentState = {
    state,
    path: state,
    updatedAt: Date.now(),
    detail,
  };
  if (previous && previous.state === next.state && JSON.stringify(previous.detail) === JSON.stringify(detail)) {
    return;
  }
  live.set(id, next);
  sessionVersion += 1;
  for (const listener of listeners) listener();
}

export function clearAgentState(id: string): void {
  if (live.delete(id)) {
    sessionVersion += 1;
    for (const listener of listeners) listener();
  }
}

/**
 * Cached per version.
 *
 * `useSyncExternalStore` compares snapshots by identity: returning a fresh
 * object on every read makes React believe the store changed on every render,
 * which is an infinite loop rather than a stale view. The cache is the fix, and
 * the version counter is what invalidates it.
 */
let cachedSession: AgentSession | null = null;
let cachedAtVersion = -1;

export function getSessionState(): AgentSession {
  if (cachedSession && cachedAtVersion === sessionVersion) return cachedSession;
  cachedSession = {
    schemaVersion: AGENT_SCHEMA_VERSION,
    updatedAt: Date.now(),
    machines: Object.fromEntries([...live.entries()].sort(([a], [b]) => a.localeCompare(b))),
  };
  cachedAtVersion = sessionVersion;
  return cachedSession;
}

export function subscribeAgentState(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSessionVersion(): number {
  return sessionVersion;
}

/**
 * Flattens a machine's state value into the path form agents read:
 * `"studying.step"`, not `{ studying: 'step' }`. One representation, everywhere.
 */
export function snapshotPath(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => `${key}.${typeof child === 'string' ? child : snapshotPath(child)}`)
      .join('.');
  }
  return 'unknown';
}

/**
 * Walks a machine's config. Used by the catalog drift test and the inspector,
 * so documentation cannot describe states the machine does not have.
 */
export function collectStatePaths(machine: AnyStateMachine): string[] {
  const paths: string[] = [];
  const walk = (states: Record<string, unknown> | undefined, prefix: string) => {
    if (!states) return;
    for (const [name, config] of Object.entries(states)) {
      const node = config as { states?: Record<string, unknown>; type?: string };
      if (node.type === 'history') continue;
      const path = prefix ? `${prefix}.${name}` : name;
      paths.push(path);
      walk(node.states, path);
    }
  };
  walk((machine as unknown as { config: { states?: Record<string, unknown> } }).config.states, '');
  return paths.sort();
}

export function collectEventTypes(machine: AnyStateMachine): string[] {
  const events = new Set<string>();
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const record = node as { on?: Record<string, unknown>; states?: Record<string, unknown>; invoke?: unknown };
    for (const key of Object.keys(record.on ?? {})) events.add(key);
    walk(record.invoke);
    if (record.states) {
      for (const child of Object.values(record.states)) walk(child);
    }
    // `after` transitions are timers, not public events; they are deliberately
    // excluded so the catalog lists only things a caller can send.
  };
  walk((machine as unknown as { config: unknown }).config);
  return [...events].sort();
}
