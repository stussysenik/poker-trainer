/**
 * Pot odds, expressed as three numbers a player can act on: what you risk,
 * what you stand to win, and the share of the pot you need to be right.
 *
 * Every function here is total: bad input returns a defined value rather than
 * NaN leaking into a screen.
 */

export interface PotOddsInput {
  /** Pot before the bet you are facing. */
  readonly pot: number;
  /** The bet you must call. */
  readonly bet: number;
}

export interface PotOddsBreakdown {
  readonly risk: number;
  readonly reward: number;
  /** risk / (risk + reward), 0..1 */
  readonly requiredEquity: number;
  readonly ratio: string;
}

export function potOdds({ pot, bet }: PotOddsInput): PotOddsBreakdown {
  const p = Math.max(0, pot);
  const b = Math.max(0, bet);
  const risk = b;
  const reward = p + b;
  const total = risk + reward;
  const requiredEquity = total === 0 ? 0 : risk / total;
  return {
    risk,
    reward,
    requiredEquity,
    ratio: ratioLabel(risk, reward),
  };
}

/** "2:1" style odds, reduced. */
export function ratioLabel(risk: number, reward: number): string {
  if (risk <= 0) return '—';
  if (reward <= 0) return '0:1';
  const ratio = reward / risk;
  if (Number.isInteger(ratio)) return `${ratio}:1`;
  return `${ratio.toFixed(1)}:1`;
}

/** Expected value of calling, in the pot's unit (bb, chips, whatever). */
export function callEv({ equity, pot, bet }: { equity: number; pot: number; bet: number }): number {
  const e = clamp01(equity);
  return e * (pot + bet) - (1 - e) * bet;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), 1);
}

/** The largest bet you can call profitably at a given equity. */
export function maxCall({ equity, pot }: { equity: number; pot: number }): number {
  const e = clamp01(equity);
  if (e >= 1) return Number.POSITIVE_INFINITY;
  if (e <= 0) return 0;
  // e = b / (pot + 2b)  →  b = e·pot / (1 - 2e)
  if (e >= 0.5) return Number.POSITIVE_INFINITY;
  return (e * pot) / (1 - 2 * e);
}

/**
 * Bluff break-even: how often a bet of `bet` into `pot` must work.
 * Risk/(risk+reward) again, which is the point — it is the same idea three times.
 */
export function bluffBreakEven({ pot, bet }: PotOddsInput): number {
  return potOdds({ pot, bet }).requiredEquity;
}

export function percent(value: number, digits = 0): string {
  return `${(clamp01(value) * 100).toFixed(digits)}%`;
}

/** Nearest 5 points, for drills where the options are round numbers. */
export function nearestStep(value: number, step = 0.05): number {
  return Math.round(clamp01(value) / step) * step;
}
