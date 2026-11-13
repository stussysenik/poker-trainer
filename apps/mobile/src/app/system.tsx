import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Button,
  Hairline,
  Meter,
  NEUTRALS,
  RADII,
  Row,
  SPACE,
  Screen,
  Segmented,
  Stat,
  TYPE,
  Tag,
  Text,
  useTheme,
  type TypeVariant,
} from '@poker/design';
import { Panel, Section } from '../components/Section';
import { PlayingCard } from '../components/PlayingCard';
import { parseCards } from '@poker/domain';

/**
 * The design system, rendered by the design system.
 *
 * This screen is not documentation for show: it is the fastest way to see the
 * effect of a token change, and the reason a reviewer can confirm that no screen
 * has drifted from the ramp.
 */
export default function SystemScreen() {
  const theme = useTheme();
  const router = useRouter();
  const variants = Object.keys(TYPE) as TypeVariant[];

  return (
    <Screen onBack={() => router.back()} title="design system">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[9], paddingBottom: theme.space[9] }}>
        <View style={{ gap: theme.space[3] }}>
          <Text variant="title1">one ramp, one rhythm.</Text>
          <Text variant="body" tone="secondary">
            monochrome primitives with Radix-shaped neutrals, a 4pt spacing grid and an Apple-derived type ramp. every screen in this product is built from this page.
          </Text>
        </View>

        <Section title="neutral ramp">
          <View style={{ gap: theme.space[3] }}>
            {(['light', 'dark'] as const).map((appearance) => (
              <View key={appearance} style={{ gap: 4 }}>
                <Text variant="micro" caps tone="tertiary">
                  {appearance}
                </Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {NEUTRALS[appearance].map((color, index) => (
                    <View key={color} style={{ flex: 1, gap: 2 }}>
                      <View
                        style={{
                          height: 32,
                          borderRadius: RADII.xs,
                          backgroundColor: color,
                          borderWidth: 1,
                          borderColor: theme.colors.border,
                        }}
                      />
                      <Text variant="micro" tone="tertiary">
                        {index + 1}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </Section>

        <Section title="semantic roles">
          <Panel style={{ padding: 0, gap: 0 }}>
            {(Object.keys(theme.colors) as (keyof typeof theme.colors)[]).slice(0, 10).map((role, index, list) => (
              <Row
                key={role}
                title={role}
                value={theme.colors[role]}
                last={index === list.length - 1}
                leading={
                  <View
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 3,
                      backgroundColor: theme.colors[role],
                      borderWidth: 1,
                      borderColor: theme.colors.border,
                    }}
                  />
                }
              />
            ))}
          </Panel>
        </Section>

        <Section title="type">
          <Panel style={{ gap: theme.space[4] }}>
            {variants.map((variant) => (
              <View key={variant} style={{ flexDirection: 'row', alignItems: 'baseline', gap: theme.space[4] }}>
                <Text variant="micro" tone="tertiary" style={{ width: 84 }}>
                  {variant}
                </Text>
                <Text variant={variant} numberOfLines={1} style={{ flex: 1 }}>
                  price before play 1,326
                </Text>
              </View>
            ))}
          </Panel>
        </Section>

        <Section title="spacing">
          <Panel style={{ gap: theme.space[2] }}>
            {SPACE.map((value, step) => (
              <View key={`space-${step}`} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[3] }}>
                <Text variant="micro" tone="tertiary" style={{ width: 44 }}>
                  {step}
                </Text>
                <View style={{ height: 8, width: value, backgroundColor: theme.colors.text }} />
                <Text variant="micro" tone="tertiary">
                  {value}
                </Text>
              </View>
            ))}
          </Panel>
        </Section>

        <Section title="controls">
          <Panel style={{ gap: theme.space[4] }}>
            <View style={{ flexDirection: 'row', gap: theme.space[2], flexWrap: 'wrap' }}>
              <Button label="primary" onPress={() => {}} />
              <Button label="secondary" variant="secondary" onPress={() => {}} />
              <Button label="ghost" variant="ghost" onPress={() => {}} />
              <Button label="quiet" variant="quiet" onPress={() => {}} />
            </View>
            <View style={{ flexDirection: 'row', gap: theme.space[2], flexWrap: 'wrap' }}>
              <Button label="disabled" disabled onPress={() => {}} />
              <Button label="loading" loading onPress={() => {}} />
              <Button label="with meta" meta="⌘1" onPress={() => {}} />
            </View>
            <Segmented
              label="example segmented"
              value="a"
              onChange={() => {}}
              options={[
                { value: 'a', label: 'open' },
                { value: 'b', label: 'vs raise' },
                { value: 'c', label: 'vs 3-bet' },
              ]}
            />
            <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
              <Tag>neutral</Tag>
              <Tag tone="outline">outline</Tag>
              <Tag tone="inverse">inverse</Tag>
            </View>
            <Meter value={0.62} label="meter" detail="62%" />
          </Panel>
        </Section>

        <Section title="data surfaces">
          <View style={{ flexDirection: 'row', gap: theme.space[4] }}>
            <Stat label="equity" value="63%" detail="1,200 run-outs" />
            <Stat label="pot odds" value="25%" detail="5 into 15" />
          </View>
          <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
            {parseCards('As Kh Qd 7c 2s').map((card) => (
              <PlayingCard key={card} card={card} />
            ))}
          </View>
        </Section>

        <Hairline />
        <Text variant="caption" tone="tertiary">
          spacing is a 4pt grid with a 2pt half-step. radii stop at 16 except pills. there are no shadows anywhere in the product.
        </Text>
      </View>
    </Screen>
  );
}
