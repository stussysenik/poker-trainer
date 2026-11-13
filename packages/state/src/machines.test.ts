import { describe, expect, it } from 'vitest';
import { captureMachine } from './capture';
import { MACHINE_REGISTRY, collectEventTypes, collectStatePaths } from './registry';

describe('machine registry', () => {
  it('registers every shipped machine', () => {
    expect(Object.keys(MACHINE_REGISTRY).sort()).toEqual(
      [
        'app',
        'capture',
        'insights',
        'onboarding',
        'quiz',
        'taskRow',
        'tasks',
        'transfer',
        'undo',
      ].sort(),
    );
  });

  it('collectStatePaths flattens nested states', () => {
    expect(collectStatePaths(captureMachine)).toEqual([
      'atCapacity',
      'closed',
      'composing',
      'error',
      'saving',
    ]);
  });

  it('collectEventTypes collects every event key', () => {
    expect(collectEventTypes(captureMachine)).toEqual(
      ['CHANGE', 'CLOSE', 'FAILURE', 'OPEN', 'RETRY', 'SUBMIT', 'SUCCESS'].sort(),
    );
  });

  it('collectEventTypes includes root-level events', () => {
    const taskRow = MACHINE_REGISTRY['taskRow'];
    expect(taskRow).toBeDefined();
    if (taskRow) expect(collectEventTypes(taskRow)).toContain('RESET');
  });
});
