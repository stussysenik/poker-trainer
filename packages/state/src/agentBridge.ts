import { useEffect } from 'react';

/**
 * Minimal agent bridge for the inspector and dev tools.
 *
 * Screens publish a small JSON-safe snapshot per machine; tooling reads it
 * with `getAgentSessions()`. Publishing is a side effect and therefore
 * happens in an effect, never during render.
 */
export interface AgentSnapshot {
  /** Current machine state as a plain value (string, or a nested object). */
  state: unknown;
  /** Epoch milliseconds of the publication. */
  updatedAt: number;
  /** Optional structured detail, e.g. step counters for the inspector. */
  detail?: unknown;
  [key: string]: unknown;
}

const published = new Map<string, AgentSnapshot>();

/** Publish a snapshot for a machine id. JSON-safe by contract. */
export interface AgentPublishInput {
  /** Current machine state as a plain JSON-safe value. */
  state: unknown;
  /** Optional structured detail for the inspector. */
  detail?: unknown;
  /** Epoch milliseconds; defaults to now when omitted. */
  updatedAt?: number;
  [key: string]: unknown;
}

export function publishAgentState(id: string, snapshot: AgentPublishInput): void {
  published.set(id, { ...snapshot, updatedAt: snapshot.updatedAt ?? Date.now() });
}

/** Read every published snapshot. Safe to serialize to JSON. */
export function getAgentSessions(): Record<string, AgentSnapshot> {
  return Object.fromEntries(published);
}

/** Drop all published snapshots. Useful between tests and sessions. */
export function clearAgentSessions(): void {
  published.clear();
}

/**
 * Publish a machine snapshot for the inspector. Re-publishes after every
 * render so the bridge never holds a stale state value.
 */
export function useAgentPublish(id: string, snapshot: AgentPublishInput): void {
  useEffect(() => {
    publishAgentState(id, snapshot);
  });
}
