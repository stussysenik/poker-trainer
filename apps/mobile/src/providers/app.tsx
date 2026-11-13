import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from '@poker/design';
import { bootMachine, useActor, useAgentPublish } from '@poker/state';
import { createKeyValueStore, type AppearanceSetting, type Settings, type Snapshot } from '@poker/data';
import { record, type Attempt, type Progress } from '@poker/domain';
import { BootScreen } from '../components/BootScreen';

/**
 * The composition root.
 *
 * It owns three things nobody else should: the storage adapter, the boot gate,
 * and the appearance preference. Screens receive a snapshot and a handful of
 * commands. There is no global cache and no screen that reaches for storage.
 */

const store = createKeyValueStore(AsyncStorage);

export type BootState = 'loading' | 'onboarding' | 'ready' | 'degraded';

interface AppValue {
  readonly boot: BootState;
  readonly progress: Progress;
  readonly settings: Settings;
  readonly recordAttempt: (attempt: Omit<Attempt, 'at'> & { at?: number }) => void;
  readonly setAppearance: (appearance: AppearanceSetting) => void;
  readonly completeOnboarding: () => void;
  readonly retryBoot: () => void;
  readonly reset: () => void;
}

const AppContext = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  // An attempt counter, not a boolean: retry means "read the store again", and
  // the counter is what makes the same effect run a second time.
  const [attempt, setAttempt] = useState(0);
  const [bootSnapshot, bootSend] = useActor(bootMachine);
  const boot = String(bootSnapshot.value) as BootState;

  useAgentPublish('boot', boot, { onboarded: snapshot?.settings.onboardedAt !== null });

  useEffect(() => {
    let alive = true;
    store
      .hydrate()
      .then((loaded) => {
        if (!alive) return;
        setSnapshot(loaded);
        bootSend({ type: 'HYDRATED', firstRun: loaded.firstRun, at: Date.now() });
      })
      .catch((error: unknown) => {
        if (!alive) return;
        bootSend({
          type: 'HYDRATION_FAILED',
          reason: error instanceof Error ? error.message : 'unknown error',
        });
      });
    return () => {
      alive = false;
    };
  }, [bootSend, attempt]);

  const recordAttempt = useCallback<AppValue['recordAttempt']>((attempt) => {
    setSnapshot((current) => {
      if (!current) return current;
      const next: Snapshot = {
        ...current,
        progress: record(current.progress, {
          track: attempt.track,
          correct: attempt.correct,
          day: attempt.day,
          at: attempt.at ?? Date.now(),
        }),
      };
      void store.saveProgress(next.progress);
      return next;
    });
  }, []);

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setSnapshot((current) => {
      if (!current) return current;
      const next: Snapshot = { ...current, settings: { ...current.settings, ...patch } };
      void store.saveSettings(next.settings);
      return next;
    });
  }, []);

  const setAppearance = useCallback(
    (appearance: AppearanceSetting) => patchSettings({ appearance }),
    [patchSettings],
  );

  const completeOnboarding = useCallback(() => {
    patchSettings({ onboardedAt: new Date().toISOString() });
    bootSend({ type: 'ONBOARDING_DONE' });
  }, [bootSend, patchSettings]);

  const reset = useCallback(() => {
    void store.reset().then((empty) => setSnapshot(empty));
  }, []);

  const retryBoot = useCallback(() => {
    setSnapshot(null);
    setAttempt((current) => current + 1);
    bootSend({ type: 'RETRY' });
  }, [bootSend]);

  const value = useMemo<AppValue | null>(() => {
    if (!snapshot) return null;
    return {
      boot,
      progress: snapshot.progress,
      settings: snapshot.settings,
      recordAttempt,
      setAppearance,
      completeOnboarding,
      retryBoot,
      reset,
    };
  }, [boot, snapshot, recordAttempt, setAppearance, completeOnboarding, reset, retryBoot]);

  return (
    <ThemeProvider preference={snapshot?.settings.appearance ?? 'system'}>
      {value ? (
        <AppContext.Provider value={value}>{children}</AppContext.Provider>
      ) : (
        <BootScreen boot={boot} error={bootSnapshot.context.error} onRetry={retryBoot} />
      )}
    </ThemeProvider>
  );
}
