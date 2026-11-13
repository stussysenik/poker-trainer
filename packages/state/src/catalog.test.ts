import { describe, expect, it } from 'vitest';
import { MACHINE_CATALOG, getAgentCatalog } from './catalog';
import { MACHINE_REGISTRY, collectEventTypes, collectStatePaths } from './registry';

/**
 * Catalog drift test. The catalog is the agent contract; if a machine is
 * added, renamed or re-typed without updating MACHINE_CATALOG, this fails.
 */
describe('state catalog drift', () => {
  it('catalogues exactly the machines in the registry', () => {
    expect([...MACHINE_CATALOG.map((doc) => doc.id)].sort()).toEqual(
      Object.keys(MACHINE_REGISTRY).sort(),
    );
  });

  it('catalog states match registry state paths for every machine', () => {
    for (const [id, machine] of Object.entries(MACHINE_REGISTRY)) {
      const doc = MACHINE_CATALOG.find((entry) => entry.id === id);
      expect(doc, `missing catalog entry for machine "${id}"`).toBeDefined();
      expect([...(doc?.states ?? [])].sort(), `states drift for "${id}"`).toEqual(
        collectStatePaths(machine),
      );
    }
  });

  it('catalog events match registry event types for every machine', () => {
    for (const [id, machine] of Object.entries(MACHINE_REGISTRY)) {
      const doc = MACHINE_CATALOG.find((entry) => entry.id === id);
      expect(doc, `missing catalog entry for machine "${id}"`).toBeDefined();
      expect([...(doc?.events ?? [])].sort(), `events drift for "${id}"`).toEqual(
        collectEventTypes(machine),
      );
    }
  });

  it('getAgentCatalog returns a JSON-safe payload', () => {
    const catalog = getAgentCatalog();
    expect(catalog.schemaVersion).toBe(1);
    expect(catalog.machines.length).toBe(Object.keys(MACHINE_REGISTRY).length);
    expect(() => JSON.stringify(catalog)).not.toThrow();
  });
});
