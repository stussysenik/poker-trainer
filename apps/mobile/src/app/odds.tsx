import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Hairline, Meter, Screen, Segmented, Text, useTheme, Pressable } from '@poker/design';
import type { Card } from '@poker/domain';
import {
  heroReady,
  oddsLabMachine,
  randomBoard,
  snapshotPath,
  useActor,
  useAgentPublish,
  type Slot,
  type Zone,
} from '@poker/state';
import { CardRow } from '../components/PlayingCard';
import { CardPicker } from '../components/CardPicker';
import { Panel, Section } from '../components/Section';
import { useBreakpoint } from '../lib/useBreakpoint';

/**
 * The odds calculator.
 *
 * The reference product puts a 52-card picker under a board and a calculate
 * button. The interesting part is not the equity number; it is that a edited
 * board can never sit under a stale result, and a duplicate tap teaches the rule
 * instead of doing nothing.
 */
export default function OddsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { wide } = useBreakpoint();
  const [snapshot, send] = useActor(oddsLabMachine);
  const { cards, active, mode, result, rejectedCard } = snapshot.context;
  const value = snapshot.value;
  const calculating = value === 'calculating';
  const isResult = value === 'result';
  const placed: Card[] = [...cards.board, ...cards.hero, ...cards.villain].filter(
    (card): card is Card => card !== null,
  );
  const heroFilled = heroReady(cards);

  useAgentPublish('oddsLab', snapshotPath(value), {
    placed: placed.length,
    mode,
    hasResult: result !== null,
  });

  const focus = (zone: Zone, index: number): Slot => ({ zone, index });

  const fillRandom = () => {
    const next = randomBoard(cards, 1234567);
    next.board.forEach((card, index) => {
      if (card === null) return;
      send({ type: 'FOCUS', slot: { zone: 'board', index } });
      send({ type: 'PICK', card });
    });
  };

  return (
    <Screen maxWidth={wide ? 900 : 480} onBack={() => router.back()} title="odds calculator">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[6], paddingBottom: theme.space[8] }}>
        <View style={{ gap: theme.space[2] }}>
          <Text variant="title1">what is this hand worth?</Text>
          <Text variant="body" tone="secondary">
            pick the board and the two hands. {mode === 'random' ? 'the villain is a random hand.' : 'leave the villain empty to face a random hand.'}
          </Text>
        </View>

        <Panel style={{ gap: theme.space[5] }}>
          <View style={{ gap: theme.space[3] }}>
            <Text variant="micro" caps tone="tertiary">
              board
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {cards.board.map((card, index) => (
                <SlotView
                  key={`board-${index}`}
                  card={card}
                  active={active.zone === 'board' && active.index === index}
                  onPress={() => send({ type: 'FOCUS', slot: focus('board', index) })}
                  label={`board card ${index + 1}`}
                />
              ))}
            </View>
          </View>

          <Hairline />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.space[5] }}>
            <View style={{ gap: theme.space[3] }}>
              <Text variant="micro" caps tone="tertiary">
                hero
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {cards.hero.map((card, index) => (
                  <SlotView
                    key={`hero-${index}`}
                    card={card}
                    active={active.zone === 'hero' && active.index === index}
                    onPress={() => send({ type: 'FOCUS', slot: focus('hero', index) })}
                    label={`hero card ${index + 1}`}
                  />
                ))}
              </View>
            </View>
            <View style={{ gap: theme.space[3], opacity: mode === 'random' ? 0.4 : 1 }}>
              <Text variant="micro" caps tone="tertiary">
                villain
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {cards.villain.map((card, index) => (
                  <SlotView
                    key={`villain-${index}`}
                    card={card}
                    active={active.zone === 'villain' && active.index === index}
                    onPress={() => mode === 'cards' && send({ type: 'FOCUS', slot: focus('villain', index) })}
                    label={`villain card ${index + 1}`}
                  />
                ))}
              </View>
            </View>
          </View>

          <Segmented
            label="villain hand"
            value={mode}
            onChange={(next: 'cards' | 'random') => send({ type: 'SET_MODE', mode: next })}
            options={[
              { value: 'cards', label: 'exact cards' },
              { value: 'random', label: 'random hand' },
            ]}
            size="sm"
          />

          {rejectedCard !== null ? (
            <Text variant="caption" tone="secondary">
              that card is already on the table.
            </Text>
          ) : null}

          <View style={{ flexDirection: 'row', gap: theme.space[3], alignItems: 'center' }}>
            <Button label="random board" variant="ghost" onPress={fillRandom} />
            <Button label="clear" variant="quiet" onPress={() => send({ type: 'CLEAR' })} />
            <View style={{ flex: 1 }} />
            <Button
              label={calculating ? 'measuring' : 'calculate'}
              onPress={() => send({ type: 'CALCULATE' })}
              disabled={!heroFilled || calculating}
              loading={calculating}
            />
          </View>
        </Panel>

        {isResult && result ? (
          <Panel tone="inverse" style={{ gap: theme.space[4] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <View style={{ gap: 2 }}>
                <Text variant="micro" caps tone="inverse" style={{ opacity: 0.64 }}>
                  equity
                </Text>
                <Text variant="numeral" tone="inverse">
                  {Math.round(result.equity * 100)}%
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text variant="caption" tone="inverse" style={{ opacity: 0.72 }}>
                  {result.iterations.toLocaleString()} run-outs
                </Text>
                <Text variant="caption" tone="inverse" style={{ opacity: 0.72 }}>
                  win {Math.round((result.win / result.iterations) * 100)}% · tie{' '}
                  {Math.round((result.tie / result.iterations) * 100)}%
                </Text>
              </View>
            </View>
            <View style={{ gap: theme.space[2] }}>
              <View style={{ height: 4, borderRadius: 4, backgroundColor: theme.colors.borderStrong }}>
                <View
                  style={{
                    width: `${result.equity * 100}%`,
                    height: 4,
                    borderRadius: 4,
                    backgroundColor: theme.colors.textInverse,
                  }}
                />
              </View>
              <Text variant="caption" tone="inverse" style={{ opacity: 0.72 }}>
                for exactly these cards. editing any card returns to the picker.
              </Text>
            </View>
            <Button label="revise cards" variant="secondary" onPress={() => send({ type: 'RESET' })} />
          </Panel>
        ) : null}

        {value === 'error' ? (
          <Panel style={{ gap: theme.space[3] }}>
            <Text variant="bodyStrong">the simulation did not finish</Text>
            <Text variant="footnote" tone="secondary">
              the cards are still here. try again.
            </Text>
            <Button label="try again" variant="secondary" onPress={() => send({ type: 'CALCULATE' })} />
          </Panel>
        ) : null}

        <Section title="pick a card">
          <CardPicker used={placed} onPick={(card) => send({ type: 'PICK', card })} rejected={rejectedCard} />
          <Text variant="caption" tone="tertiary">
            cards already on the table are shown faded and cannot be chosen twice.
          </Text>
        </Section>

        <Meter value={placed.length / 9} label="table filled" detail={`${placed.length} of 9`} />
      </View>
    </Screen>
  );
}

function SlotView({
  card,
  active,
  onPress,
  label,
}: {
  card: Card | null;
  active: boolean;
  onPress: () => void;
  label: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={card === null ? `${label}, empty` : label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        borderRadius: theme.radii.sm,
        padding: 2,
        borderWidth: 1,
        borderColor: active ? theme.colors.text : 'transparent',
      }}
    >
      <CardRow cards={card === null ? [null] : [card]} size="md" />
    </Pressable>
  );
}
