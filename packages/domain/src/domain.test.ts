import { describe, expect, it } from 'vitest';
import { parseCard, parseCards, startingHandLabel, suitOf } from './cards';
import { createDrill } from './drills';
import { nearestStep } from './odds';
import { monteCarloEquity, outsToEquity } from './equity';
import { bestOf, evaluate } from './hand';
import { callEv, maxCall, potOdds } from './odds';
import { accuracy, emptyProgress, levelFor, record, streakDays } from './progress';
import { cellLabel, parseRange, percentOf, summarizeRange } from './ranges';

/**
 * Rules tests are the cheapest tests in the codebase and the most expensive to
 * get wrong: a wrong evaluator teaches a player the wrong hand ranking.
 */

describe('hand evaluation', () => {
  const category = (cards: string) => evaluate(parseCards(cards)).category;

  it('ranks the nine categories in order', () => {
    expect(category('As Ks Qs Js Ts 2h 3d')).toBe(8); // straight flush
    expect(category('Ah Ad Ac As Kh 2d 3c')).toBe(7); // quads
    expect(category('Ah Ad Ac Kh Kd 2d 3c')).toBe(6); // full house
    expect(category('Ah Jh 8h 4h 2h Kd Qc')).toBe(5); // flush
    expect(category('9h 8d 7c 6s 5h Ad Kc')).toBe(4); // straight
    expect(category('Ah Ad Ac Kh Qd 2d 3c')).toBe(3); // trips
    expect(category('Ah Ad Kc Kh Qd 2d 3c')).toBe(2); // two pair
    expect(category('Ah Ad Kc Qh Jd 2d 3c')).toBe(1); // pair
    expect(category('Ah Kd Qc Jh 9d 2d 3c')).toBe(0); // high card
  });

  it('reads the wheel as a five-high straight', () => {
    const value = evaluate(parseCards('Ah 2d 3c 4s 5h Kd Qc'));
    expect(value.category).toBe(4);
    expect(value.tiebreak).toEqual([3]);
  });

  it('uses the kicker to separate equal pairs', () => {
    const board = parseCards('Ks 9d 4c 2h 3s');
    const hero = bestOf([[...parseCards('Ah Kd'), ...board], [...parseCards('Qh Kc'), ...board]]);
    expect(hero.index).toBe(0);
  });

  it('finds the best five of seven without mutating input', () => {
    const cards = parseCards('Ah Kh Qh Jh Th 2c 3d');
    const value = evaluate(cards);
    expect(value.name).toBe('straight flush');
    expect(value.made).toHaveLength(5);
    expect(cards).toHaveLength(7);
  });

  it('splits identical hands', () => {
    const result = bestOf([
      parseCards('Ah Kd Qc Jh 9d'),
      parseCards('As Kc Qd Js 9h'),
    ]);
    expect(result.tie).toBe(true);
    expect(result.value.category).toBe(0);
  });

  it('prefers a flush over a straight made at the same time', () => {
    const value = evaluate(parseCards('Ah Kh 5h 4h 3h 2c 6d'));
    expect(value.category).toBe(5);
    expect(value.name).toBe('flush');
  });

  it('builds a full house from two trips', () => {
    const value = evaluate(parseCards('Ah Ad Ac Kh Kd Ks 2c'));
    expect(value.category).toBe(6);
    expect(value.tiebreak).toEqual([12, 11]);
  });

  it('labels the 169 starting hands', () => {
    expect(startingHandLabel(parseCard('As'), parseCard('Ah'))).toBe('AA');
    expect(startingHandLabel(parseCard('Ah'), parseCard('Kh'))).toBe('AKs');
    expect(startingHandLabel(parseCard('Ad'), parseCard('Kc'))).toBe('AKo');
  });
});

describe('odds', () => {
  it('prices a half-pot bet at 25%', () => {
    const odds = potOdds({ pot: 10, bet: 5 });
    expect(odds.risk).toBe(5);
    expect(odds.reward).toBe(15);
    expect(odds.requiredEquity).toBeCloseTo(0.25, 5);
    expect(odds.ratio).toBe('3:1');
  });

  it('returns a defined result for empty input', () => {
    const odds = potOdds({ pot: 0, bet: 0 });
    expect(odds.requiredEquity).toBe(0);
    expect(odds.ratio).toBe('—');
  });

  it('computes call EV and the maximum call', () => {
    // 25% of a 25 net gain, minus 75% of the 5 risk.
    expect(callEv({ equity: 0.25, pot: 20, bet: 5 })).toBeCloseTo(2.5, 5);
    expect(maxCall({ equity: 0.25, pot: 20 })).toBeCloseTo(10, 5);
  });

  it('converts outs to a two-card equity', () => {
    expect(outsToEquity(9)).toBeCloseTo(0.35, 2);
    expect(outsToEquity(0)).toBe(0);
    expect(outsToEquity(47)).toBe(1);
  });
});

describe('equity', () => {
  it('gives aces about 85% against a random hand', () => {
    const result = monteCarloEquity({
      hero: parseCards('As Ah'),
      villain: parseCards('7d 2c'),
      board: [],
      iterations: 4000,
      seed: 3,
    });
    expect(result.equity).toBeGreaterThan(0.8);
    expect(result.win + result.tie + result.loss).toBe(4000);
  });

  it('gives a made flush the pot on a dry board', () => {
    const result = monteCarloEquity({
      hero: parseCards('Ah Kh'),
      board: parseCards('Qh 7h 2c'),
      iterations: 2000,
      seed: 5,
    });
    expect(result.equity).toBeGreaterThan(0.55);
  });

  it('is deterministic for a seed', () => {
    const a = monteCarloEquity({ hero: parseCards('As Ks'), seed: 9, iterations: 500 });
    const b = monteCarloEquity({ hero: parseCards('As Ks'), seed: 9, iterations: 500 });
    expect(a).toEqual(b);
  });
});

describe('ranges', () => {
  it('expands pairs and plus notation', () => {
    const pairs = parseRange('22+');
    expect(pairs.size).toBe(13);
    const broadway = parseRange('ATs+');
    expect(broadway.has('ATs')).toBe(true);
    expect(broadway.has('AJs')).toBe(true);
    expect(broadway.has('AKs')).toBe(true);
    expect(broadway.has('A9s')).toBe(false);
  });

  it('counts combos out of 1326', () => {
    expect(percentOf('AA')).toBeCloseTo(6 / 1326, 6);
    const summary = summarizeRange('AA, AKs');
    expect(summary.combos).toBe(10);
    expect(summary.raise).toBeCloseTo(10 / 1326, 6);
    expect(summary.fold).toBeCloseTo(1 - 10 / 1326, 6);
  });

  it('ignores unknown tokens instead of throwing', () => {
    expect(parseRange('AA, not-a-hand').size).toBe(1);
  });

  it('labels every grid cell with the higher rank first', () => {
    expect(cellLabel(0, 0)).toBe('AA');
    expect(cellLabel(0, 1)).toBe('AKs');
    expect(cellLabel(1, 0)).toBe('AKo');
    expect(cellLabel(1, 2)).toBe('KQs');
    expect(cellLabel(2, 1)).toBe('KQo');
    expect(parseRange('KQo').has('KQo')).toBe(true);
  });
});

describe('drills', () => {
  it('always has an answer that exists among the options', () => {
    for (const mode of ['equity', 'potOdds', 'outs', 'handRank', 'bestHand', 'preflop'] as const) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const drill = createDrill(mode, seed);
        expect(drill.answerIndex).toBeGreaterThanOrEqual(0);
        expect(drill.answerIndex).toBeLessThan(drill.options.length);
        expect(drill.options.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('is reproducible from a seed', () => {
    const a = createDrill('potOdds', 77);
    const b = createDrill('potOdds', 77);
    expect(a).toEqual(b);
  });

  it('grades pot odds against the price actually shown', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const drill = createDrill('potOdds', seed);
      const need = potOdds({ pot: drill.table.pot ?? 0, bet: drill.table.bet ?? 0 }).requiredEquity;
      const expected = Math.round(Math.min(1, Math.max(0, nearestStep(need, 0.05))) * 100);
      expect(drill.options[drill.answerIndex]?.label).toBe(`${expected}%`);
    }
  });

  it('names the suit that was actually dealt, not the one as authored', () => {
    const suitNames = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
    for (let seed = 1; seed <= 60; seed += 1) {
      const drill = createDrill('outs', seed);
      const dealt = suitNames[suitOf(drill.table.hero[0]!)];
      for (const other of suitNames.filter((name) => name !== dealt)) {
        expect(drill.explanation, `seed ${seed} names ${other}`).not.toContain(other);
      }
    }
  });

  it('never asks who wins a pot that is chopped', () => {
    // A board that plays for two hands gives the question no correct option.
    // Every generated showdown must have exactly one winner.
    for (let seed = 1; seed <= 300; seed += 1) {
      const drill = createDrill('bestHand', seed);
      const board = drill.table.board;
      const hands = (drill.table.hands ?? []).map((hand) => [...hand, ...board]);
      const result = bestOf(hands);
      expect(result.tie, `seed ${seed} chopped`).toBe(false);
      const winner = ['left', 'middle', 'right'][result.index];
      expect(drill.options[drill.answerIndex]?.label).toBe(`${winner} is best`);
    }
  });

  it('offers four distinct options for every numeric drill', () => {
    for (const mode of ['equity', 'potOdds', 'outs'] as const) {
      for (let seed = 1; seed <= 15; seed += 1) {
        const drill = createDrill(mode, seed);
        const labels = drill.options.map((option) => option.label);
        expect(labels.length).toBe(4);
        expect(new Set(labels).size).toBe(4);
      }
    }
  });
});

describe('progress', () => {
  it('awards xp and levels out', () => {
    const progress = record(emptyProgress, { track: 'equity', correct: true, day: '2026-01-01', at: 1 });
    expect(progress.xp).toBe(10);
    expect(levelFor(progress.xp)).toBe(1);
    expect(levelFor(420)).toBe(3);
  });

  it('counts a streak across consecutive days', () => {
    const attempts = ['2026-01-01', '2026-01-02', '2026-01-03'].map((day) => ({
      track: 'equity' as const,
      correct: true,
      day,
      at: 0,
    }));
    expect(streakDays(attempts, '2026-01-03')).toBe(3);
    expect(streakDays(attempts, '2026-01-05')).toBe(0);
    expect(accuracy(attempts)).toBe(1);
  });
});
