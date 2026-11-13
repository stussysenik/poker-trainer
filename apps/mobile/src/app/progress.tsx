import React from 'react';
import { Alert, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Hairline, Meter, Screen, Segmented, Stat, Text, useTheme } from '@poker/design';
import { Row } from '@poker/design';
import {
  DRILL_TRACKS,
  accuracy,
  levelProgress,
  masteryByTrack,
  streakDays,
} from '@poker/domain';
import { useApp } from '../providers/app';
import { Panel, Section } from '../components/Section';
import { todayKey } from '../lib/day';

/**
 * Progress is a read of the attempt log, plus the two settings that are really
 * the user's: appearance and their data. Nothing here writes derived state.
 */
export default function ProgressScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { progress, settings, setAppearance, reset } = useApp();
  const attempts = progress.attempts;
  const level = levelProgress(progress.xp);
  const mastery = masteryByTrack(attempts);
  const recent = [...attempts].reverse().slice(0, 8);

  const confirmReset = () => {
    const run = () => reset();
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('clear all local progress?')) run();
      return;
    }
    Alert.alert('clear all local progress?', 'this cannot be undone.', [
      { text: 'cancel', style: 'cancel' },
      { text: 'clear', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <Screen onBack={() => router.back()} title="progress">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[8], paddingBottom: theme.space[8] }}>
        <View style={{ gap: theme.space[3] }}>
          <Text variant="micro" caps tone="tertiary">
            level {level.level}
          </Text>
          <Text variant="numeral">{progress.xp.toLocaleString()}</Text>
          <Text variant="body" tone="secondary">
            experience points across {attempts.length} answers.
          </Text>
          <Meter value={level.ratio} label="next level" detail={`${level.span - level.into} xp to go`} />
        </View>

        <View style={{ flexDirection: 'row', gap: theme.space[6] }}>
          <Stat label="streak" value={`${streakDays(attempts, todayKey())}d`} detail="consecutive days" />
          <Stat label="accuracy" value={attempts.length === 0 ? '—' : `${Math.round(accuracy(attempts) * 100)}%`} detail="all tracks" />
          <Stat label="answers" value={String(attempts.length)} detail="lifetime" />
        </View>

        <Section title="by track">
          <Panel style={{ padding: 0, gap: 0 }}>
            {DRILL_TRACKS.map((track, index) => {
              const entry = mastery.find((item) => item.track === track.id);
              return (
                <Row
                  key={track.id}
                  title={track.title}
                  detail={
                    entry
                      ? `${entry.attempts} answers · ${entry.mastered ? 'settled' : 'in progress'}`
                      : 'not started'
                  }
                  value={entry ? `${Math.round(entry.accuracy * 100)}%` : '—'}
                  last={index === DRILL_TRACKS.length - 1}
                />
              );
            })}
          </Panel>
        </Section>

        <Section title="recent">
          <Panel style={{ padding: 0, gap: 0 }}>
            {recent.length === 0 ? (
              <View style={{ padding: theme.space[4] }}>
                <Text variant="footnote" tone="secondary">
                  no answers yet. a session is ten questions.
                </Text>
              </View>
            ) : (
              recent.map((attempt, index) => (
                <Row
                  key={`${attempt.at}-${index}`}
                  title={attempt.track}
                  detail={attempt.day}
                  value={attempt.correct ? 'correct' : 'missed'}
                  last={index === recent.length - 1}
                />
              ))
            )}
          </Panel>
        </Section>

        <Section title="appearance">
          <Segmented
            label="appearance"
            value={settings.appearance}
            onChange={(value: 'system' | 'light' | 'dark') => setAppearance(value)}
            options={[
              { value: 'system', label: 'system' },
              { value: 'light', label: 'light' },
              { value: 'dark', label: 'dark' },
            ]}
          />
          <Text variant="caption" tone="tertiary">
            the palette is monochrome by design. one accent is all it takes to restyle it.
          </Text>
        </Section>

        <Hairline />

        <View style={{ gap: theme.space[3] }}>
          <Text variant="bodyStrong">local data</Text>
          <Text variant="footnote" tone="secondary">
            progress lives on this device. export and sync are deliberately out of scope for this version.
          </Text>
          <Button label="clear progress" variant="ghost" onPress={confirmReset} />
        </View>
      </View>
    </Screen>
  );
}
