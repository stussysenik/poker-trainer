import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Hairline, Screen, Tag, Text, useTheme } from '@poker/design';
import { MACHINE_CATALOG, getSessionState, useAgentSession } from '@poker/state';
import { Panel, Section } from '../components/Section';

/**
 * The inspector is the visible half of agent experience.
 *
 * Everything here is the same JSON `getSessionState()` returns to an agent: no
 * separate debug representation, no screen-scraping. If an agent needs to know
 * whether it can press "next", it reads `drill` here.
 */
export default function InspectorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const session = useAgentSession();
  const live = session.machines;

  return (
    <Screen onBack={() => router.back()} title="inspector">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[7], paddingBottom: theme.space[8] }}>
        <View style={{ gap: theme.space[3] }}>
          <Text variant="title1">what the app is doing.</Text>
          <Text variant="body" tone="secondary">
            live machine state and the static catalog an agent can plan against. both are JSON-safe and drift-tested.
          </Text>
          <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
            <Tag>{`schema v${session.schemaVersion}`}</Tag>
            <Tag tone="outline">{`${Object.keys(live).length} live`}</Tag>
          </View>
        </View>

        <Section title="live state">
          <Panel style={{ padding: 0, gap: 0 }}>
            {MACHINE_CATALOG.map((machine, index) => {
              const entry = live[machine.id];
              return (
                <View
                  key={machine.id}
                  style={{
                    padding: theme.space[4],
                    gap: 3,
                    borderBottomWidth: index === MACHINE_CATALOG.length - 1 ? 0 : 1,
                    borderBottomColor: theme.colors.border,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="bodyStrong">{machine.id}</Text>
                    <Text variant="caption" tone={entry ? 'default' : 'tertiary'} tabular>
                      {entry ? entry.state : 'not mounted'}
                    </Text>
                  </View>
                  <Text variant="caption" tone="tertiary">
                    {machine.summary}
                  </Text>
                </View>
              );
            })}
          </Panel>
        </Section>

        <Section title="session payload">
          <Panel tone="sunken" style={{ padding: theme.space[3] }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Text variant="caption" style={{ fontFamily: 'ui-monospace', lineHeight: 18 }}>
                {JSON.stringify(getSessionState(), null, 2)}
              </Text>
            </ScrollView>
          </Panel>
          <Text variant="caption" tone="tertiary">
            agents read this instead of guessing from pixels. mount a screen and the payload updates.
          </Text>
        </Section>

        <Hairline />

        <Section title="contract">
          <Panel style={{ gap: theme.space[4] }}>
            {MACHINE_CATALOG.map((machine) => (
              <View key={machine.id} style={{ gap: 3 }}>
                <Text variant="bodyStrong">{machine.title}</Text>
                <Text variant="caption" tone="tertiary">
                  replaced {machine.replaced}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                  {machine.states.map((state) => (
                    <Tag key={state} tone="outline">
                      {state}
                    </Tag>
                  ))}
                </View>
              </View>
            ))}
          </Panel>
        </Section>
      </View>
    </Screen>
  );
}
