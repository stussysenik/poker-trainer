import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Screen, Segmented, Stat, Tag, Text, useTheme, Pressable } from '@poker/design';
import {
  POSITIONS,
  SCENARIOS,
  combosFor,
  parseRange,
  percentOf,
  type Position,
  type Scenario,
} from '@poker/domain';
import { rangeExplorerMachine, useActor, useAgentPublish, rangeView } from '@poker/state';
import { RangeGrid } from '../components/RangeGrid';
import { PokerTable } from '../components/PokerTable';
import { Panel, Section } from '../components/Section';
import { useBreakpoint } from '../lib/useBreakpoint';

/**
 * Gameplan: the range you should be playing, on one canvas.
 *
 * Position, action and the inspected hand are one machine context, so the
 * percentages above the grid cannot describe a different range than the grid.
 */
export default function GameplanScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { wide } = useBreakpoint();
  const [snapshot, send] = useActor(rangeExplorerMachine);
  const context = snapshot.context;
  const { preset, summary } = rangeView(context);
  const hands = parseRange(preset.notation);
  const inspected = context.inspected;
  const inRange = inspected ? hands.has(inspected) : false;

  useAgentPublish('rangeExplorer', String(snapshot.value), {
    position: context.position,
    scenario: context.scenario,
    inspected: context.inspected,
  });

  return (
    <Screen maxWidth={wide ? 980 : 480} onBack={() => router.back()} title="gameplan">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[7], paddingBottom: theme.space[8] }}>
        <View style={{ gap: theme.space[2] }}>
          <Text variant="title1">ranges by seat and action.</Text>
          <Text variant="body" tone="secondary">
            baseline 6-max ranges for training. the grid and the drills read the same definition, so nothing here is decorative.
          </Text>
        </View>

        <View style={{ flexDirection: wide ? 'row' : 'column', gap: theme.space[6], alignItems: 'flex-start' }}>
          <View style={{ flex: wide ? 1.15 : undefined, width: '100%', gap: theme.space[4] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text variant="footnote" tone="secondary">
                {preset.label}
              </Text>
              {context.pinned ? <Tag tone="outline">{`pinned ${context.pinned}`}</Tag> : null}
            </View>

            <RangeGrid
              notation={preset.notation}
              inspected={inspected ?? context.pinned}
              onSelect={(hand) => {
                if (inspected === hand) send({ type: 'BLUR' });
                else send({ type: 'INSPECT', hand });
              }}
            />

            <View style={{ flexDirection: 'row', gap: theme.space[4], alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: theme.colors.surfaceInverse }} />
                <Text variant="micro" caps tone="tertiary">
                  raise
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                  }}
                />
                <Text variant="micro" caps tone="tertiary">
                  fold
                </Text>
              </View>
              <Text variant="micro" tone="tertiary" caps style={{ marginLeft: 'auto' }}>
                {summary.combos} combos
              </Text>
            </View>

            {inspected ? (
              <Panel tone="sunken" style={{ gap: theme.space[2] }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text variant="title2">{inspected}</Text>
                  <Text variant="footnote" tone="secondary">
                    {inRange ? 'in range' : 'fold'}
                  </Text>
                </View>
                <Text variant="caption" tone="tertiary">
                  {combosLine(inspected)}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    gap: theme.space[3],
                    marginTop: theme.space[2],
                    alignItems: 'flex-start',
                  }}
                >
                  <Button label="pin" variant="ghost" onPress={() => send({ type: 'PIN', hand: inspected })} />
                  <Button label="clear" variant="quiet" onPress={() => send({ type: 'BLUR' })} />
                </View>
              </Panel>
            ) : null}
          </View>

          <View style={{ flex: wide ? 1 : undefined, width: '100%', gap: theme.space[6] }}>
            <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
              <SummaryTile label="raise" value={`${(summary.raise * 100).toFixed(1)}%`} />
              <SummaryTile label="fold" value={`${(summary.fold * 100).toFixed(1)}%`} />
              <SummaryTile label="combos" value={String(summary.combos)} />
            </View>

            <Section title="scenario">
              <Segmented
                label="scenario"
                options={SCENARIOS.map((scenario) => ({ value: scenario.value, label: scenario.label }))}
                value={context.scenario}
                onChange={(value: Scenario) => send({ type: 'SET_SCENARIO', scenario: value })}
                size="sm"
              />
              <Segmented
                label="hero position"
                options={POSITIONS.map((position) => ({ value: position, label: position }))}
                value={context.position}
                onChange={(value: Position) => send({ type: 'SET_POSITION', position: value })}
                size="sm"
              />
            </Section>

            <Panel tone="sunken" style={{ padding: theme.space[2] }}>
              <PokerTable
                board={[]}
                height={220}
                seats={SEATS.map((seat) => ({
                  id: seat.id,
                  label: seat.id,
                  angle: seat.angle,
                  active: seat.id === context.position,
                }))}
              />
            </Panel>

            <Text variant="caption" tone="tertiary">
              hand-authored baselines, reviewed against solver output. they are a starting point for the drill, not a verdict on a specific table.
            </Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const SEATS: { id: Position; angle: number }[] = [
  { id: 'BTN', angle: 270 },
  { id: 'SB', angle: 315 },
  { id: 'BB', angle: 45 },
  { id: 'LJ', angle: 135 },
  { id: 'HJ', angle: 170 },
  { id: 'CO', angle: 205 },
];

function SummaryTile({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: theme.space[3],
        borderRadius: theme.radii.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        gap: 2,
      }}
    >
      <Text variant="micro" caps tone="tertiary">
        {label}
      </Text>
      <Text variant="title2">{value}</Text>
    </View>
  );
}

function combosLine(hand: string): string {
  return `${combosFor(hand)} combinations · ${(percentOf(hand) * 100).toFixed(2)}% of all hands`;
}
