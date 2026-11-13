import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  Glyph,
  Hairline,
  Meter,
  Screen,
  Stat,
  Text,
  useTheme,
  Pressable,
} from '@poker/design';
import {
  DRILL_TRACKS,
  potOdds,
  type Card,
  type Drill,
  type DrillMode,
} from '@poker/domain';
import { drillProgress, drillMachine, snapshotPath, useActor, useAgentPublish } from '@poker/state';
import { useApp } from '../../providers/app';
import { CardRow } from '../../components/PlayingCard';
import { PokerTable } from '../../components/PokerTable';
import { Panel } from '../../components/Section';
import { todayKey } from '../../lib/day';
import { useBreakpoint } from '../../lib/useBreakpoint';

/**
 * The drill session: the trainer, as a constrained surface.
 *
 * A session is one decision at a time and it never scrolls. The frame is fixed
 * — progress above, one question in the middle, the answer controls under the
 * thumb — so the eye does not travel and the hand does not hunt. Everything the
 * screen shows comes from the machine's state: `asking` cannot display a verdict
 * and `reveal` cannot accept a second answer.
 */
export default function DrillScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = asMode(params.mode);
  // A new mode is a new session. Keying the session keeps a machine started for
  // one track from grading another.
  return <DrillSession key={mode} mode={mode} />;
}

function DrillSession({ mode }: { mode: DrillMode }) {
  const theme = useTheme();
  const router = useRouter();
  const { wide, width } = useBreakpoint();
  const track = DRILL_TRACKS.find((candidate) => candidate.id === mode) ?? DRILL_TRACKS[0]!;
  const { recordAttempt } = useApp();
  const [snapshot, send] = useActor(drillMachine, { input: { mode, total: 10 } });
  const recorded = useRef<string | null>(null);

  useEffect(() => {
    send({ type: 'START' });
  }, [send]);

  const drill = snapshot.context.drill;
  const asking = snapshot.value === 'asking';
  const reveal = snapshot.value === 'reveal';
  const summary = snapshot.value === 'summary';
  const lastQuestion = snapshot.context.index >= snapshot.context.total - 1;

  useAgentPublish('drill', snapshotPath(snapshot.value), {
    index: snapshot.context.index,
    total: snapshot.context.total,
    correct: snapshot.context.correct,
  });

  // Score once per drill id. The machine already prevents a second answer; this
  // guard prevents a re-render from writing the same attempt twice.
  useEffect(() => {
    if (snapshot.value !== 'reveal' || !drill || snapshot.context.lastCorrect === null) return;
    if (recorded.current === drill.id) return;
    recorded.current = drill.id;
    recordAttempt({ track: drill.mode, correct: snapshot.context.lastCorrect, day: todayKey() });
  }, [snapshot.value, snapshot.context.lastCorrect, drill, recordAttempt]);

  // Keyboard: number keys answer, enter advances. A trainer is a repeated
  // gesture; the shortest path to the next question is the one a learner keeps.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;
      if (asking && /^[1-9]$/.test(event.key)) {
        const index = Number(event.key) - 1;
        if (index < (drill?.options.length ?? 0)) {
          event.preventDefault();
          send({ type: 'ANSWER', index });
        }
        return;
      }
      if (reveal && event.key === 'Enter') {
        event.preventDefault();
        send({ type: 'NEXT' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [asking, reveal, drill, send]);

  const restart = () => {
    recorded.current = null;
    send({ type: 'RESTART' });
  };

  const tableHeight = width < 390 ? 210 : width < 800 ? 250 : 300;
  const cardSize = width < 390 ? 'sm' : 'md';

  const footer = summary ? (
    <View style={{ gap: theme.space[3] }}>
      <Button label="ten more" full onPress={restart} />
      <Button label="back to the trainer" variant="ghost" full onPress={() => router.back()} />
    </View>
  ) : reveal ? (
    <Button
      label={lastQuestion ? 'see the session' : 'next question'}
      full
      onPress={() => send({ type: 'NEXT' })}
    />
  ) : drill ? (
    <Options
      options={drill.options.map((option) => option.label)}
      onAnswer={(index) => send({ type: 'ANSWER', index })}
    />
  ) : null;

  return (
    <Screen
      scroll={false}
      maxWidth={wide ? 620 : 480}
      onBack={() => router.back()}
      backLabel="leave the drill"
      title={track.title}
      action={
        <View style={{ flexDirection: 'row', gap: theme.space[4], alignItems: 'center' }}>
          <ScoreMark kind="correct" count={snapshot.context.correct} />
          <ScoreMark kind="incorrect" count={snapshot.context.incorrect} />
        </View>
      }
      footer={footer}
    >
      <View style={{ flex: 1, paddingTop: theme.space[2], gap: theme.space[4], paddingBottom: theme.space[2] }}>
        {summary ? (
          <SessionSummary correct={snapshot.context.correct} total={snapshot.context.total} />
        ) : (
          <>
            <Meter
              value={drillProgress(snapshot.context)}
              label={`question ${Math.min(snapshot.context.index + 1, snapshot.context.total)} of ${snapshot.context.total}`}
            />

            {/* Question first, evidence under it: the order you would ask it
                across a table, and the order a reader scans. */}
            <View style={{ flex: 1, gap: theme.space[5], paddingTop: theme.space[4] }}>
              <Text variant="headline" style={{ maxWidth: 420 }}>
                {drill?.prompt ?? 'dealing…'}
              </Text>
              <View style={{ flex: 1, justifyContent: 'center', paddingTop: theme.space[5] }}>
                <QuestionSurface mode={mode} drill={drill} tableHeight={tableHeight} cardSize={cardSize} />
              </View>
            </View>

            {reveal && drill && snapshot.context.lastCorrect !== null ? (
              <Verdict
                correct={snapshot.context.lastCorrect}
                explanation={drill.explanation}
                detail={drill.detail}
                answer={drill.options[drill.answerIndex]?.label ?? ''}
              />
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

function asMode(value: string | string[] | undefined): DrillMode {
  const raw = Array.isArray(value) ? value[0] : value;
  const found = DRILL_TRACKS.find((track) => track.id === raw);
  return found?.id ?? 'equity';
}

function ScoreMark({ kind, count }: { kind: 'correct' | 'incorrect'; count: number }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={`${count} ${kind}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
    >
      <Glyph name={kind === 'correct' ? 'check' : 'close'} size={10} color={theme.colors.textTertiary} />
      <Text variant="footnote" tone="secondary">
        {count}
      </Text>
    </View>
  );
}

/**
 * The question, without its prompt.
 *
 * Every track has a different thing to read — a table, a hand, a price — and
 * each gets the surface it needs rather than a generic felt diagram. The
 * surface is measured in the same units the question is asked in.
 */
function QuestionSurface({
  mode,
  drill,
  tableHeight,
  cardSize,
}: {
  mode: DrillMode;
  drill: Drill | null;
  tableHeight: number;
  cardSize: 'sm' | 'md';
}) {
  const theme = useTheme();

  if (!drill) {
    return (
      <View style={{ height: tableHeight, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="footnote" tone="tertiary">
          dealing…
        </Text>
      </View>
    );
  }

  const table = drill.table;

  switch (mode) {
    case 'potOdds':
      return <PricePanel pot={table.pot ?? 0} bet={table.bet ?? 0} />;
    case 'handRank':
      return (
        <View style={{ paddingVertical: theme.space[5], alignItems: 'center' }}>
          <HandStrip label="seven cards · five play" cards={table.board} size={cardSize} />
        </View>
      );
    case 'outs':
      return (
        <View style={{ paddingVertical: theme.space[4], gap: theme.space[5], alignItems: 'center' }}>
          <HandStrip label="your hand" cards={table.hero} size={cardSize} />
          <HandStrip label="the board" cards={table.board} placeholder={5} size={cardSize} />
        </View>
      );
    case 'bestHand':
      return (
        <PokerTable
          board={table.board}
          cardSize="xs"
          height={tableHeight}
          seats={[
            { id: 'left', label: 'left', cards: table.hands?.[0], angle: 200 },
            { id: 'middle', label: 'middle', cards: table.hands?.[1], angle: 90 },
            { id: 'right', label: 'right', cards: table.hands?.[2], angle: 340 },
          ]}
        />
      );
    case 'preflop':
      return (
        <PokerTable
          board={table.board}
          pot={table.pot}
          caption={table.bet ? `${table.bet} bb to call` : 'no bet yet'}
          cardSize={cardSize}
          height={tableHeight}
          seats={[{ id: 'hero', label: 'you', cards: table.hero, angle: 90, active: true }]}
        />
      );
    default:
      return (
        <PokerTable
          board={table.board}
          pot={table.pot}
          cardSize={cardSize}
          height={tableHeight}
          seats={[
            { id: 'villain', label: 'villain', cards: table.villain, angle: 270 },
            { id: 'hero', label: 'hero', cards: table.hero, angle: 90, active: true },
          ]}
        />
      );
  }
}

function HandStrip({
  label,
  cards,
  placeholder = 0,
  size,
}: {
  label: string;
  cards: readonly Card[];
  placeholder?: number;
  size: 'sm' | 'md';
}) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: theme.space[3] }}>
      <Text variant="micro" caps tone="tertiary">
        {label}
      </Text>
      <CardRow cards={cards} size={size} placeholder={placeholder} />
    </View>
  );
}

/**
 * The price, in the units a player uses at the table.
 *
 * The required equity is deliberately absent: it is the answer. The
 * arithmetic is the domain's, not the screen's — `potOdds` is the same
 * definition the drill is graded against.
 */
function PricePanel({ pot, bet }: { pot: number; bet: number }) {
  const theme = useTheme();
  const price = potOdds({ pot, bet });
  return (
    <Panel tone="sunken" style={{ gap: theme.space[4] }}>
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text variant="micro" caps tone="tertiary">
          pot
        </Text>
        <Text variant="numeral">{pot} bb</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
        <MiniStat label="villain bets" value={`${bet} bb`} />
        <MiniStat label="you call" value={`${bet} bb`} />
      </View>
      <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
        <MiniStat label="you risk" value={`${price.risk} bb`} />
        <MiniStat label="you can win" value={`${price.reward} bb`} />
      </View>
    </Panel>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[3],
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Text variant="micro" caps tone="tertiary">
        {label}
      </Text>
      <Text variant="title">{value}</Text>
    </View>
  );
}

/**
 * The verdict, in place of the options.
 *
 * It sits where the answer was, states the outcome in words and the correct
 * option by name, and leaves the next action in the footer. A miss is not a
 * dead end: the reasoning stays on screen until you move on.
 */
function Verdict({
  correct,
  explanation,
  detail,
  answer,
}: {
  correct: boolean;
  explanation: string;
  detail?: string;
  answer: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ gap: theme.space[3], paddingTop: theme.space[4], borderTopWidth: 1, borderTopColor: theme.colors.border }}
    >
      <View style={{ flexDirection: 'row', gap: theme.space[3], alignItems: 'flex-start' }}>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            borderWidth: 1,
            borderColor: theme.colors.borderStrong,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: correct ? theme.colors.surfaceInverse : 'transparent',
          }}
        >
          <Glyph
            name={correct ? 'check' : 'close'}
            size={11}
            color={correct ? theme.colors.textInverse : theme.colors.text}
          />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="bodyStrong">
            {correct ? 'correct' : `not quite · ${answer}`}
          </Text>
          <Text variant="footnote" tone="secondary" style={{ maxWidth: 420 }}>
            {explanation}
          </Text>
          {detail ? (
            <Text variant="caption" tone="tertiary">
              {detail}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/**
 * The answer controls.
 *
 * Two columns on a phone, never more: four options land in a 2×2 block that the
 * thumb can reach without aiming, and an odd last option takes the full width
 * instead of leaving a hole. The number is part of the label so a keyboard user
 * can answer without a mouse.
 */
function Options({ options, onAnswer }: { options: readonly string[]; onAnswer: (index: number) => void }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
      {options.map((option, index) => {
        const span = options.length % 2 === 1 && index === options.length - 1;
        return (
          <OptionButton
            key={`${option}-${index}`}
            label={option}
            index={index}
            wide={span}
            onPress={() => onAnswer(index)}
          />
        );
      })}
    </View>
  );
}

function OptionButton({
  label,
  index,
  wide,
  onPress,
}: {
  label: string;
  index: number;
  wide: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, option ${index + 1}`}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        flexGrow: 1,
        flexBasis: wide ? '100%' : '46%',
        minHeight: 56,
        paddingHorizontal: theme.space[3],
        paddingVertical: theme.space[2],
        borderRadius: theme.radii.md,
        borderWidth: 1,
        borderColor: focused ? theme.colors.focus : theme.colors.border,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="title" numberOfLines={2} style={{ textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}

function SessionSummary({ correct, total }: { correct: number; total: number }) {
  const theme = useTheme();
  const score = total === 0 ? 0 : correct / total;
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: theme.space[6], paddingVertical: theme.space[6] }}>
      <View style={{ gap: theme.space[2] }}>
        <Text variant="micro" caps tone="tertiary">
          session
        </Text>
        <Text variant="numeral">{Math.round(score * 100)}%</Text>
        <Text variant="body" tone="secondary" style={{ maxWidth: 420 }}>
          {correct} of {total} correct.{' '}
          {score >= 0.8 ? 'this track is settling in.' : 'one more run will make the pattern clearer.'}
        </Text>
      </View>
      <Hairline />
      <View style={{ flexDirection: 'row', gap: theme.space[8] }}>
        <Stat label="correct" value={String(correct)} />
        <Stat label="missed" value={String(total - correct)} />
        <Stat label="xp" value={`+${correct * 10 + (total - correct)}`} />
      </View>
    </View>
  );
}
