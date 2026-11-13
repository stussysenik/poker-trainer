import React from 'react';
import { View } from 'react-native';
import { Button, Text, useTheme } from '@poker/design';
import { useApp } from '../providers/app';

/**
 * First run: one page, one decision.
 *
 * Onboarding is not a tour and not a carousel. It says what the product is, what
 * a session costs you, and gets out of the way. The boot machine holds this
 * state so the trainer cannot flash behind it.
 */
export function Onboarding() {
  const theme = useTheme();
  const { completeOnboarding } = useApp();

  const points = [
    { title: 'ten decisions', body: 'a session is ten questions. short enough to finish in a queue.' },
    { title: 'one number at a time', body: 'equity, pot odds, outs. no videos, no 40-minute module.' },
    { title: 'a record you can read', body: 'every answer feeds one accuracy figure per track. nothing else.' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: theme.space[7], justifyContent: 'center', gap: theme.space[9] }}>
        <View style={{ gap: theme.space[4] }}>
          <Text variant="micro" tone="tertiary" caps>
            poker trainer
          </Text>
          <Text variant="title1">learn the price before you pay it.</Text>
          <Text variant="body" tone="secondary">
            a quiet trainer for the maths that decides hands. built to be used for two minutes, not studied for two hours.
          </Text>
        </View>

        <View style={{ gap: theme.space[5] }}>
          {points.map((point, index) => (
            <View key={point.title} style={{ flexDirection: 'row', gap: theme.space[4] }}>
              <Text variant="footnote" tone="tertiary" style={{ width: 18 }}>
                {index + 1}
              </Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{point.title}</Text>
                <Text variant="footnote" tone="secondary">
                  {point.body}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: theme.space[3] }}>
          <Button label="start training" full onPress={completeOnboarding} />
          <Text variant="caption" tone="tertiary" align="center">
            progress stays on this device
          </Text>
        </View>
      </View>
    </View>
  );
}
