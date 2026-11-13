import React, { useEffect } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Glyph, Hairline, Meter, Screen, Text, useTheme, Pressable } from '@poker/design';
import { LESSONS, lessonById, lessonPosition } from '@poker/domain';
import { lessonMachine, snapshotPath, useActor, useAgentPublish } from '@poker/state';
import { CardRow } from '../../components/PlayingCard';
import { Panel } from '../../components/Section';
import { useBreakpoint } from '../../lib/useBreakpoint';

/**
 * The lesson player.
 *
 * Two behaviours come straight from the machine and nowhere else: back returns
 * the step you actually visited (not the numerically previous one), and the
 * glossary closes back onto the exact step you opened it from.
 */
export default function LessonScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { wide } = useBreakpoint();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = (Array.isArray(params.id) ? params.id[0] : params.id) ?? LESSONS[0]?.id ?? '';
  const lesson = lessonById(id) ?? LESSONS[0]!;
  const [snapshot, send] = useActor(lessonMachine, { input: { lessonId: lesson.id, lesson } });
  const studying = typeof snapshot.value === 'object' && 'studying' in snapshot.value ? snapshot.value.studying : null;
  const complete = snapshot.value === 'complete';

  useEffect(() => {
    send({ type: 'START' });
  }, [send]);

  useAgentPublish('lesson', snapshotPath(snapshot.value), {
    index: snapshot.context.index,
    steps: lesson.steps.length,
  });

  const step = lesson.steps[snapshot.context.index] ?? lesson.steps[0]!;
  const position = lessonPosition(lesson.id);
  const isLast = snapshot.context.index >= lesson.steps.length - 1;

  return (
    <Screen
      maxWidth={wide ? 620 : 480}
      onBack={() => router.back()}
      backLabel="back to lessons"
      title={`lesson ${position} of ${LESSONS.length}`}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="open glossary"
          onPress={() => send({ type: 'OPEN_REFERENCE' })}
          hitSlop={8}
        >
          <Text variant="caption" tone="secondary">
            glossary
          </Text>
        </Pressable>
      }
      footer={
        complete ? undefined : (
          <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
            <Button
              label="back"
              variant="ghost"
              onPress={() => send({ type: 'BACK' })}
              disabled={snapshot.context.visited.length <= 1}
            />
            <View style={{ flex: 1 }}>
              <Button
                label={isLast ? 'finish lesson' : 'continue'}
                full
                onPress={() => send({ type: 'NEXT' })}
              />
            </View>
          </View>
        )
      }
    >
      <View style={{ paddingTop: theme.space[2], gap: theme.space[6], paddingBottom: theme.space[6] }}>
        {complete ? (
          <View style={{ gap: theme.space[6], paddingTop: theme.space[8] }}>
            <View style={{ gap: theme.space[3] }}>
              <Text variant="micro" caps tone="tertiary">
                lesson {position}
              </Text>
              <Text variant="title1">that is the idea.</Text>
              <Text variant="body" tone="secondary">
                {lesson.title} is a habit, not a fact. ten questions will make it yours.
              </Text>
            </View>
            <Hairline />
            <View style={{ gap: theme.space[3] }}>
              {lesson.drill ? (
                <Button
                  label="practise it now"
                  full
                  onPress={() =>
                    router.push({ pathname: '/drill/[mode]', params: { mode: lesson.drill ?? 'equity' } })
                  }
                />
              ) : null}
              <Button label="back to lessons" variant="ghost" full onPress={() => router.back()} />
            </View>
          </View>
        ) : (
          <>
            <Meter
              value={(snapshot.context.index + 1) / lesson.steps.length}
              label={lesson.title}
              detail={`${snapshot.context.index + 1} of ${lesson.steps.length}`}
            />

            <View style={{ gap: theme.space[3] }}>
              <Text variant="title1">{step.title}</Text>
              <Text variant="body" tone="secondary">
                {step.body}
              </Text>
            </View>

            {step.panel ? (
              <Panel tone="sunken" style={{ gap: theme.space[4] }}>
                {step.panel.figure ? (
                  <View style={{ alignItems: 'center', gap: 2 }}>
                    <Text variant="micro" caps tone="tertiary">
                      {step.panel.figure.label}
                    </Text>
                    <Text variant="numeral">{step.panel.figure.value}</Text>
                  </View>
                ) : null}
                {step.panel.title && !step.panel.figure ? (
                  <Text variant="micro" caps tone="tertiary">
                    {step.panel.title}
                  </Text>
                ) : null}
                {step.panel.cards ? <CardRow cards={[]} size="sm" /> : null}
                <View style={{ gap: 0 }}>
                  {step.panel.rows.map((row, index) => (
                    <View
                      key={`${row.label}-${index}`}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        paddingVertical: theme.space[3],
                        borderBottomWidth: index === step.panel!.rows.length - 1 ? 0 : 1,
                        borderBottomColor: theme.colors.border,
                      }}
                    >
                      <Text variant="footnote" tone="secondary">
                        {row.label}
                      </Text>
                      <Text variant="bodyStrong">{row.value}</Text>
                    </View>
                  ))}
                </View>
                {step.panel.note ? (
                  <Text variant="caption" tone="tertiary">
                    {step.panel.note}
                  </Text>
                ) : null}
              </Panel>
            ) : null}
          </>
        )}
      </View>

      <Modal
        visible={studying === 'reference'}
        animationType="slide"
        transparent
        onRequestClose={() => send({ type: 'CLOSE_REFERENCE' })}
      >
        <Pressable
          onPress={() => send({ type: 'CLOSE_REFERENCE' })}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{
              backgroundColor: theme.colors.canvas,
              borderTopLeftRadius: theme.radii.xl,
              borderTopRightRadius: theme.radii.xl,
              padding: theme.space[6],
              gap: theme.space[5],
              maxHeight: '80%',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="headline">glossary</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="close glossary"
                onPress={() => send({ type: 'CLOSE_REFERENCE' })}
              >
                <Glyph name="close" size={16} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: theme.space[4], paddingBottom: theme.space[6] }}>
              {GLOSSARY.map((entry) => (
                <View key={entry.term} style={{ gap: 2 }}>
                  <Text variant="bodyStrong">{entry.term}</Text>
                  <Text variant="footnote" tone="secondary">
                    {entry.definition}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <Button label="back to the lesson" variant="ghost" full onPress={() => send({ type: 'CLOSE_REFERENCE' })} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const GLOSSARY = [
  { term: 'equity', definition: 'your share of the pot if every remaining card were dealt. expressed as a percentage.' },
  { term: 'outs', definition: 'cards still in the deck that improve you to a winning hand.' },
  { term: 'pot odds', definition: 'the price of a call: what you risk divided by what you risk plus what you can win.' },
  { term: 'spr', definition: 'stack-to-pot ratio. the effective stack divided by the pot at the start of a street.' },
  { term: 'icm', definition: 'independent chip model. converts tournament chips into money, so survival changes the maths.' },
  { term: 'blocker', definition: 'a card in your hand that removes combinations from your opponent\u2019s range.' },
];
