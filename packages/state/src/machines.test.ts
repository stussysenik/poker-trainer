import { createActor } from 'xstate';
import { describe, expect, it } from 'vitest';
import { bootMachine } from './machines/boot';
import { commandMachine } from './machines/command';
import { drillMachine } from './machines/drill';
import { lessonMachine } from './machines/lesson';
import { oddsLabMachine, simulationRequest } from './machines/oddsLab';
import { rangeExplorerMachine } from './machines/rangeExplorer';
import { makeCard } from '@poker/domain';

/**
 * These tests send events instead of clicking buttons. A bug that takes five
 * minutes to reproduce in the UI takes one line here — which is the practical
 * argument for modelling interaction state explicitly.
 */

describe('drill', () => {
  const start = () => {
    const actor = createActor(drillMachine, { input: { mode: 'equity' as const, seed: 42, total: 3 } }).start();
    actor.send({ type: 'START' });
    return actor;
  };

  it('cannot score the same question twice', () => {
    const actor = start();
    const first = actor.getSnapshot().context.drill;
    expect(first).not.toBeNull();
    actor.send({ type: 'ANSWER', index: 0 });
    const afterFirst = actor.getSnapshot();
    expect(afterFirst.value).toBe('reveal');
    actor.send({ type: 'ANSWER', index: 1 });
    const afterSecond = actor.getSnapshot();
    expect(afterSecond.value).toBe('reveal');
    expect(afterSecond.context.selected).toBe(afterFirst.context.selected);
    expect(afterSecond.context.correct + afterSecond.context.incorrect).toBe(1);
  });

  it('ignores NEXT before an answer exists', () => {
    const actor = start();
    actor.send({ type: 'NEXT' });
    expect(actor.getSnapshot().value).toBe('asking');
  });

  it('reaches the summary only after the last question', () => {
    const actor = start();
    for (let question = 0; question < 3; question += 1) {
      expect(actor.getSnapshot().value).toBe('asking');
      actor.send({ type: 'ANSWER', index: 0 });
      actor.send({ type: 'NEXT' });
    }
    expect(actor.getSnapshot().value).toBe('summary');
  });

  it('is deterministic for a seed', () => {
    const a = start().getSnapshot().context.drill;
    const b = startedCopy().getSnapshot().context.drill;
    expect(a?.id).toBe(b?.id);
    expect(a?.table.hero).toEqual(b?.table.hero);
  });

  function startedCopy() {
    const actor = createActor(drillMachine, { input: { mode: 'equity' as const, seed: 42, total: 3 } }).start();
    actor.send({ type: 'START' });
    return actor;
  }
});

describe('lesson', () => {
  it('returns to the last visited step rather than index minus one', () => {
    const actor = createActor(lessonMachine, { input: { lessonId: 'pot-odds' } }).start();
    actor.send({ type: 'START' });
    actor.send({ type: 'NEXT' });
    actor.send({ type: 'NEXT' });
    expect(actor.getSnapshot().context.index).toBe(2);
    actor.send({ type: 'BACK' });
    expect(actor.getSnapshot().context.index).toBe(1);
    actor.send({ type: 'BACK' });
    expect(actor.getSnapshot().context.index).toBe(0);
    actor.send({ type: 'BACK' });
    expect(actor.getSnapshot().context.index).toBe(0);
  });

  it('resumes the same step after closing the reference sheet', () => {
    const actor = createActor(lessonMachine, { input: { lessonId: 'pot-odds' } }).start();
    actor.send({ type: 'START' });
    actor.send({ type: 'NEXT' });
    actor.send({ type: 'OPEN_REFERENCE' });
    expect(actor.getSnapshot().value).toEqual({ studying: 'reference' });
    actor.send({ type: 'CLOSE_REFERENCE' });
    expect(actor.getSnapshot().value).toEqual({ studying: 'step' });
    expect(actor.getSnapshot().context.index).toBe(1);
  });
});

describe('odds lab', () => {
  const lab = () => createActor(oddsLabMachine).start();

  it('rejects a duplicate card instead of placing it twice', () => {
    const actor = lab();
    actor.send({ type: 'FOCUS', slot: { zone: 'hero', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(12, 0) });
    actor.send({ type: 'FOCUS', slot: { zone: 'hero', index: 1 } });
    actor.send({ type: 'PICK', card: makeCard(12, 0) });
    const snapshot = actor.getSnapshot();
    expect(snapshot.value).toEqual({ editing: 'rejected' });
    expect(snapshot.context.cards.hero).toEqual([makeCard(12, 0), null]);
  });

  it('will not calculate without two hero cards', () => {
    const actor = lab();
    actor.send({ type: 'CALCULATE' });
    expect(actor.getSnapshot().value).toEqual({ editing: 'placing' });
  });

  it('measures the villain hand the user picked, not a random one', () => {
    const actor = lab();
    actor.send({ type: 'FOCUS', slot: { zone: 'hero', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(12, 0) });
    actor.send({ type: 'PICK', card: makeCard(12, 1) });
    actor.send({ type: 'FOCUS', slot: { zone: 'villain', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(10, 0) });
    actor.send({ type: 'PICK', card: makeCard(1, 1) });

    const request = simulationRequest(actor.getSnapshot().context);
    expect(request.hero).toEqual([makeCard(12, 0), makeCard(12, 1)]);
    expect(request.villain).toEqual([makeCard(10, 0), makeCard(1, 1)]);
  });

  it('leaves the villain random when the user asked for a random hand', () => {
    const actor = lab();
    actor.send({ type: 'FOCUS', slot: { zone: 'hero', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(12, 0) });
    actor.send({ type: 'PICK', card: makeCard(12, 1) });
    actor.send({ type: 'SET_MODE', mode: 'random' });
    expect(simulationRequest(actor.getSnapshot().context).villain).toBeUndefined();
  });

  it('places a card tapped while a result is on screen', async () => {
    const actor = lab();
    actor.send({ type: 'FOCUS', slot: { zone: 'hero', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(12, 0) });
    actor.send({ type: 'PICK', card: makeCard(12, 1) });
    actor.send({ type: 'CALCULATE' });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(actor.getSnapshot().value).toBe('result');

    actor.send({ type: 'FOCUS', slot: { zone: 'board', index: 0 } });
    actor.send({ type: 'PICK', card: makeCard(5, 2) });
    const snapshot = actor.getSnapshot();
    expect(snapshot.value).toEqual({ editing: 'placing' });
    expect(snapshot.context.cards.board[0]).toBe(makeCard(5, 2));
    expect(snapshot.context.result).toBeNull();
  });
});

describe('command palette', () => {
  it('clamps selection to the result count and runs once', () => {
    const actor = createActor(commandMachine).start();
    actor.send({ type: 'OPEN' });
    actor.send({ type: 'CHANGE', query: 'equity' });
    expect(actor.getSnapshot().value).toEqual({ open: 'searching' });
    actor.send({ type: 'MOVE', delta: 9, count: 3 });
    expect(actor.getSnapshot().context.index).toBe(2);
    actor.send({ type: 'MOVE', delta: -9, count: 3 });
    expect(actor.getSnapshot().context.index).toBe(0);
    actor.send({ type: 'RUN', id: 'open-odds' });
    expect(actor.getSnapshot().value).toBe('executing');
    expect(actor.getSnapshot().context.executed).toBe('open-odds');
  });

  it('clears the query on close, so reopening is fresh', () => {
    const actor = createActor(commandMachine).start();
    actor.send({ type: 'OPEN' });
    actor.send({ type: 'CHANGE', query: 'range' });
    actor.send({ type: 'CLOSE' });
    expect(actor.getSnapshot().context.query).toBe('');
    actor.send({ type: 'OPEN' });
    expect(actor.getSnapshot().value).toEqual({ open: 'browsing' });
  });
});

describe('range explorer', () => {
  it('clears the inspected hand when the position changes', () => {
    const actor = createActor(rangeExplorerMachine).start();
    actor.send({ type: 'INSPECT', hand: 'AA' });
    expect(actor.getSnapshot().value).toBe('inspecting');
    actor.send({ type: 'SET_POSITION', position: 'BTN' });
    const snapshot = actor.getSnapshot();
    expect(snapshot.value).toBe('browsing');
    expect(snapshot.context.inspected).toBeNull();
  });
});

describe('boot', () => {
  it('gates the first run behind onboarding, then stays ready', () => {
    const actor = createActor(bootMachine).start();
    actor.send({ type: 'HYDRATED', firstRun: true, at: 1 });
    expect(actor.getSnapshot().value).toBe('onboarding');
    actor.send({ type: 'ONBOARDING_DONE' });
    expect(actor.getSnapshot().value).toBe('ready');
    actor.send({ type: 'ONBOARDING_DONE' });
    expect(actor.getSnapshot().value).toBe('ready');
  });

  it('offers retry after a failed hydration', () => {
    const actor = createActor(bootMachine).start();
    actor.send({ type: 'HYDRATION_FAILED', reason: 'disk' });
    expect(actor.getSnapshot().value).toBe('degraded');
    actor.send({ type: 'RETRY' });
    expect(actor.getSnapshot().value).toBe('loading');
    expect(actor.getSnapshot().context.error).toBeNull();
  });
});
