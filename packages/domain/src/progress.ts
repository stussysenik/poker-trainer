import type { DrillMode } from './drills';

/**
 * Progression is a pure fold over attempts.
 *
 * Streaks, mastery and levels are derived — never stored as three flags that can
 * disagree. Persisting the attempt log and recomputing the summary means a bug in
 * scoring is a code change, not a data migration.
 */

export const XP_PER_CORRECT = 10;
export const XP_PER_ATTEMPT = 1;
export const XP_PER_LEVEL = 200;

export interface Attempt {
  readonly track: DrillMode;
  readonly correct: boolean;
  /** ISO date, yyyy-mm-dd. Kept as a string so it survives JSON. */
  readonly day: string;
  readonly at: number;
}

export interface Progress {
  readonly xp: number;
  readonly attempts: readonly Attempt[];
}

export const emptyProgress: Progress = { xp: 0, attempts: [] };

export function levelFor(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

export function levelProgress(xp: number): { level: number; into: number; span: number; ratio: number } {
  const safe = Math.max(0, xp);
  const level = levelFor(safe);
  const into = safe % XP_PER_LEVEL;
  return { level, into, span: XP_PER_LEVEL, ratio: into / XP_PER_LEVEL };
}

export function xpFor(correct: boolean): number {
  return correct ? XP_PER_CORRECT : XP_PER_ATTEMPT;
}

export function record(progress: Progress, attempt: Attempt): Progress {
  return {
    xp: progress.xp + xpFor(attempt.correct),
    attempts: [...progress.attempts, attempt].slice(-500),
  };
}

export function accuracy(attempts: readonly Attempt[]): number {
  if (attempts.length === 0) return 0;
  return attempts.filter((attempt) => attempt.correct).length / attempts.length;
}

/**
 * A streak counts consecutive days with at least one attempt, ending today or
 * yesterday. Ending yesterday still counts: a streak should not break at
 * midnight while you are asleep.
 */
export function streakDays(attempts: readonly Attempt[], today: string): number {
  if (attempts.length === 0) return 0;
  const days = [...new Set(attempts.map((attempt) => attempt.day))].sort().reverse();
  const todayIndex = dayIndex(today);
  const first = days[0];
  if (first === undefined) return 0;
  const gap = todayIndex - dayIndex(first);
  if (gap > 1) return 0;

  let streak = 1;
  let cursor = dayIndex(first);
  for (let index = 1; index < days.length; index += 1) {
    const day = days[index];
    if (day === undefined) continue;
    const indexOfDay = dayIndex(day);
    if (cursor - indexOfDay === 1) {
      streak += 1;
      cursor = indexOfDay;
    } else if (cursor - indexOfDay > 1) {
      break;
    }
  }
  return streak;
}

function dayIndex(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  if (!year || !month || !date) return 0;
  return Math.floor(Date.UTC(year, month - 1, date) / 86_400_000);
}

export interface TrackMastery {
  readonly track: DrillMode;
  readonly attempts: number;
  readonly accuracy: number;
  readonly mastered: boolean;
}

export function masteryByTrack(attempts: readonly Attempt[]): TrackMastery[] {
  const grouped = new Map<DrillMode, Attempt[]>();
  for (const attempt of attempts) {
    const list = grouped.get(attempt.track);
    if (list) list.push(attempt);
    else grouped.set(attempt.track, [attempt]);
  }
  return [...grouped.entries()]
    .map(([track, list]) => ({
      track,
      attempts: list.length,
      accuracy: accuracy(list),
      mastered: list.length >= 10 && accuracy(list) >= 0.8,
    }))
    .sort((a, b) => b.attempts - a.attempts);
}

/**
 * Weakest first, so the home screen can suggest the next drill instead of
 * showing an undifferentiated menu.
 */
export function nextFocus(attempts: readonly Attempt[], allTracks: readonly DrillMode[]): DrillMode {
  if (attempts.length === 0) return allTracks[0] ?? 'equity';
  const scored = allTracks.map((track) => {
    const forTrack = attempts.filter((attempt) => attempt.track === track);
    const score = forTrack.length === 0 ? -1 : accuracy(forTrack);
    return { track, score };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.track ?? 'equity';
}
