/// <reference types="node" />
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectEventTypes, collectStatePaths } from './agent';
import { MACHINE_CATALOG, renderCatalogMarkdown } from './catalog';
import { MACHINE_REGISTRY } from './registry';

/**
 * The catalog is documentation that cannot lie.
 *
 * If a machine gains a state and nobody documents it, this test fails. If a
 * state is documented that the machine does not have, it fails too. That is the
 * whole reason the docs are worth reading.
 */

describe('machine catalog', () => {
  it('documents every registered machine exactly once', () => {
    const registered = Object.keys(MACHINE_REGISTRY).sort();
    const documented = MACHINE_CATALOG.map((machine) => machine.id).sort();
    expect(documented).toEqual(registered);
  });

  for (const machine of MACHINE_CATALOG) {
    describe(machine.id, () => {
      const implementation = MACHINE_REGISTRY[machine.id as keyof typeof MACHINE_REGISTRY];

      it('lists exactly the states the machine has', () => {
        expect([...machine.states].sort()).toEqual(collectStatePaths(implementation));
      });

      it('lists exactly the events the machine accepts', () => {
        expect([...machine.events].sort()).toEqual(collectEventTypes(implementation));
      });

      it('explains what it replaced and what it guarantees', () => {
        expect(machine.summary.length).toBeGreaterThan(20);
        expect(machine.replaced.length).toBeGreaterThan(10);
        expect(machine.guarantees.length).toBeGreaterThanOrEqual(2);
      });
    });
  }

  it('writes docs/state-machines.md when asked', () => {
    if (process.env.UPDATE_DOCS !== '1') return;
    const target = join(process.cwd(), 'docs', 'state-machines.md');
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, renderCatalogMarkdown(), 'utf8');
    expect(true).toBe(true);
  });
});
