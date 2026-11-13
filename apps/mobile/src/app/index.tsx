import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Hairline, Meter, Screen, Stat, Text, useTheme, Pressable } from '@poker/design';
import {
  DRILL_TRACKS,
  LESSONS,
  accuracy,
  levelProgress,
  masteryByTrack,
  nextFocus,
  streakDays,
  type DrillMode,
} from '@poker/domain';
import { useApp } from '../providers/app';
import { useCommand } from '../components/CommandProvider';
import { Panel, Section } from '../components/Section';
import { Row } from '@poker/design';
import { greeting, todayKey } from '../lib/day';
import { useBreakpoint } from '../lib/useBreakpoint';

/**
 * Home is a session launcher, not a dashboard.
 *
 * One primary action, then the evidence behind it: what you have trained, what
 * to read next, and the two tools. Every number on this screen is derived from
 * the attempt log — nothing here is stored twice.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { progress } = useApp();
  const { open } = useCommand();
  const { wide } = useBreakpoint();

  const attempts = progress.attempts;
  const level = levelProgress(progress.xp);
  const streak = streakDays(attempts, todayKey());
  const overall = accuracy(attempts);
  const mastery = masteryByTrack(attempts);
  const focus = nextFocus(
    attempts,
    DRILL_TRACKS.map((track) => track.id),
  );
  const focusTrack = DRILL_TRACKS.find((track) => track.id === focus) ?? DRILL_TRACKS[0]!;
  const focusAccuracy = mastery.find((entry) => entry.track === focus)?.accuracy;
  const continueLesson = LESSONS[0]!;

  const openDrill = (mode: DrillMode) => router.push({ pathname: '/drill/[mode]', params: { mode } });

  const hero = (
    <View style={{ gap: theme.space[6] }}>
      <View style={{ gap: theme.space[3] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="micro" tone="tertiary" caps>
            {greeting()} · poker trainer
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="open command menu"
            onPress={open}
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <Text variant="micro" tone="tertiary" caps>
              ⌘K
            </Text>
          </Pressable>
        </View>
        <Text variant="title1">the price, before the play.</Text>
        <Text variant="body" tone="secondary" style={{ maxWidth: 380 }}>
          ten decisions on the maths that decides hands. no videos, no streaks to protect — just a number you can trust.
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.space[6] }}>
        <Stat label="level" value={String(level.level)} detail={`${level.into} / ${level.span} xp`} />
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: theme.colors.border }} />
        <Stat label="streak" value={`${streak}d`} detail="consecutive days" />
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: theme.colors.border }} />
        <Stat label="accuracy" value={`${Math.round(overall * 100)}%`} detail={`${attempts.length} answers`} />
      </View>

      <Meter
        value={level.ratio}
        label="next level"
        detail={`${level.span - level.into} xp to go`}
      />

      <Panel tone="inverse" style={{ gap: theme.space[5] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: theme.space[2], flex: 1 }}>
            <Text variant="micro" caps tone="inverse" style={{ opacity: 0.64 }}>
              next session
            </Text>
            <Text variant="title2" tone="inverse">
              {focusTrack.title}
            </Text>
            <Text variant="footnote" tone="inverse" style={{ opacity: 0.72 }}>
              {focusTrack.summary}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            {focusAccuracy === undefined ? (
              <Text variant="micro" caps tone="inverse" style={{ opacity: 0.64 }}>
                new track
              </Text>
            ) : (
              <>
                <Text variant="display" tone="inverse">
                  {Math.round(focusAccuracy * 100)}%
                </Text>
                <Text variant="micro" caps tone="inverse" style={{ opacity: 0.64 }}>
                  your accuracy
                </Text>
              </>
            )}
          </View>
        </View>
        <Button label="start ten questions" variant="secondary" full onPress={() => openDrill(focusTrack.id)} meta="≈ 2 min" />
      </Panel>
    </View>
  );

  const body = (
    <View style={{ gap: theme.space[8] }}>
      <Section title="tracks" action="all drills" onAction={open}>
        <Panel style={{ padding: 0, gap: 0 }}>
          {DRILL_TRACKS.map((track, index) => {
            const entry = mastery.find((item) => item.track === track.id);
            return (
              <Row
                key={track.id}
                title={track.title}
                detail={track.summary}
                value={entry ? `${Math.round(entry.accuracy * 100)}%` : 'new'}
                chevron
                last={index === DRILL_TRACKS.length - 1}
                onPress={() => openDrill(track.id)}
              />
            );
          })}
        </Panel>
      </Section>

      <Section title="learn" action="all lessons" onAction={() => router.push('/learn')}>
        <Panel style={{ padding: 0, gap: 0 }}>
          <Row
            title={continueLesson.title}
            detail={`${continueLesson.summary} · ${continueLesson.minutes} min`}
            value="start"
            chevron
            onPress={() => router.push({ pathname: '/learn/[id]', params: { id: continueLesson.id } })}
          />
          {LESSONS.slice(1, 3).map((lesson) => (
            <Row
              key={lesson.id}
              title={lesson.title}
              detail={lesson.summary}
              value={`${lesson.minutes} min`}
              chevron
              onPress={() => router.push({ pathname: '/learn/[id]', params: { id: lesson.id } })}
            />
          ))}
        </Panel>
      </Section>

      <Section title="tools">
        <Panel style={{ padding: 0, gap: 0 }}>
          <Row
            title="gameplan"
            detail="ranges by position and action"
            chevron
            onPress={() => router.push('/gameplan')}
          />
          <Row
            title="odds calculator"
            detail="equity for any two hands and board"
            chevron
            last
            onPress={() => router.push('/odds')}
          />
        </Panel>
      </Section>

      <View style={{ flexDirection: 'row', gap: theme.space[4], alignItems: 'center' }}>
        {[
          { label: 'progress', path: '/progress' as const },
          { label: 'design system', path: '/system' as const },
          { label: 'inspector', path: '/inspector' as const },
        ].map((link) => (
          <Pressable
            key={link.path}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            onPress={() => router.push(link.path)}
            hitSlop={6}
          >
            <Text variant="caption" tone="tertiary">
              {link.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <Screen scroll maxWidth={wide ? 960 : 480}>
      <View style={{ paddingTop: theme.space[6], paddingBottom: theme.space[8] }}>
        {wide ? (
          <View style={{ flexDirection: 'row', gap: theme.space[10], alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>{hero}</View>
            <View style={{ flex: 1 }}>{body}</View>
          </View>
        ) : (
          <View style={{ gap: theme.space[9] }}>
            {hero}
            <Hairline />
            {body}
          </View>
        )}
      </View>
    </Screen>
  );
}
