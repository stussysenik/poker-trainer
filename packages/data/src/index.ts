import type { Attempt, DrillMode, Progress } from '@poker/domain';

/**
 * Persistence is a port.
 *
 * The app asks for a snapshot and saves a snapshot. It never learns whether that
 * snapshot lives in AsyncStorage, SQLite, or a test's memory — which is why the
 * screens have no storage branch in them and the contract can be tested without
 * a device.
 */

export type AppearanceSetting = 'system' | 'light' | 'dark';

export interface Settings {
  readonly appearance: AppearanceSetting;
  /** ISO date of the first run completion, or null while onboarding is pending. */
  readonly onboardedAt: string | null;
}

export interface Snapshot {
  readonly progress: Progress;
  readonly settings: Settings;
  readonly firstRun: boolean;
}

export interface PokerStore {
  hydrate(): Promise<Snapshot>;
  saveProgress(progress: Progress): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  /** Clears everything. Used by the account screen and by tests. */
  reset(): Promise<Snapshot>;
}

export const STORAGE_KEYS = {
  progress: 'poker.progress.v1',
  settings: 'poker.settings.v1',
} as const;

export const DEFAULT_SETTINGS: Settings = { appearance: 'system', onboardedAt: null };
export const EMPTY_SNAPSHOT: Snapshot = { progress: { xp: 0, attempts: [] }, settings: DEFAULT_SETTINGS, firstRun: true };

/** Minimal storage contract, satisfied by AsyncStorage and by localStorage. */
export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const TRACKS: readonly DrillMode[] = ['equity', 'potOdds', 'outs', 'handRank', 'bestHand', 'preflop'];

/**
 * Parses unknown JSON into a Progress, dropping anything malformed.
 * A corrupt attempt must not brick the trainer; it is simply not counted.
 */
export function decodeProgress(raw: string | null): Progress {
  if (!raw) return { xp: 0, attempts: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { xp: 0, attempts: [] };
  }
  if (!parsed || typeof parsed !== 'object') return { xp: 0, attempts: [] };
  const record = parsed as { xp?: unknown; attempts?: unknown };
  const xp = typeof record.xp === 'number' && Number.isFinite(record.xp) ? Math.max(0, record.xp) : 0;
  const attempts = Array.isArray(record.attempts)
    ? record.attempts.flatMap((entry): Attempt[] => {
        if (!entry || typeof entry !== 'object') return [];
        const value = entry as Partial<Attempt>;
        if (typeof value.correct !== 'boolean') return [];
        if (typeof value.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.day)) return [];
        if (typeof value.track !== 'string' || !TRACKS.includes(value.track as DrillMode)) return [];
        return [
          {
            correct: value.correct,
            day: value.day,
            track: value.track as DrillMode,
            at: typeof value.at === 'number' ? value.at : 0,
          },
        ];
      })
    : [];
  return { xp, attempts };
}

export function decodeSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const appearance =
      parsed.appearance === 'light' || parsed.appearance === 'dark' || parsed.appearance === 'system'
        ? parsed.appearance
        : 'system';
    const onboardedAt = typeof parsed.onboardedAt === 'string' ? parsed.onboardedAt : null;
    return { appearance, onboardedAt };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function encode(value: unknown): string {
  return JSON.stringify(value);
}

/** Memory adapter: the contract test and the web preview without storage. */
export function createMemoryStore(seed: Partial<Snapshot> = {}): PokerStore {
  let progress: Progress = seed.progress ?? { xp: 0, attempts: [] };
  let settings: Settings = seed.settings ?? DEFAULT_SETTINGS;
  let firstRun = seed.firstRun ?? true;

  return {
    async hydrate() {
      return { progress, settings, firstRun };
    },
    async saveProgress(next) {
      progress = next;
      firstRun = false;
    },
    async saveSettings(next) {
      settings = next;
    },
    async reset() {
      progress = { xp: 0, attempts: [] };
      settings = DEFAULT_SETTINGS;
      firstRun = true;
      return { progress, settings, firstRun };
    },
  };
}

/** Key-value adapter. Installed in the app with AsyncStorage; swappable later. */
export function createKeyValueStore(storage: KeyValue): PokerStore {
  return {
    async hydrate() {
      const [progressRaw, settingsRaw] = await Promise.all([
        storage.getItem(STORAGE_KEYS.progress),
        storage.getItem(STORAGE_KEYS.settings),
      ]);
      const settings = decodeSettings(settingsRaw);
      return {
        progress: decodeProgress(progressRaw),
        settings,
        firstRun: settings.onboardedAt === null,
      };
    },
    async saveProgress(progress) {
      await storage.setItem(STORAGE_KEYS.progress, encode(progress));
    },
    async saveSettings(settings) {
      await storage.setItem(STORAGE_KEYS.settings, encode(settings));
    },
    async reset() {
      await Promise.all([storage.removeItem(STORAGE_KEYS.progress), storage.removeItem(STORAGE_KEYS.settings)]);
      return EMPTY_SNAPSHOT;
    },
  };
}
