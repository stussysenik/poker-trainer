import React from 'react';
import { ScrollView, StatusBar } from 'react-native';
import { Box, Text, Button, Hairline } from '@do/design';
import { useTheme } from '@do/design';
import { useAgentPublish } from '@do/state';

/**
 * Home screen - the main entry point of the poker trainer.
 * Features a dashboard of poker training categories.
 */
export const HomeScreen = () => {
  const { colors } = useTheme('light');

  // Publish agent state for the app machine
  useAgentPublish('app', { state: { screen: 'home' } });

  const categories = [
    { id: 'tutorials', title: 'tutorials', count: '50+', icon: '📚' },
    { id: 'quizzes', title: 'quizzes', count: '100+', icon: '📝' },
    { id: 'preflop', title: 'preflop charts', count: '200+', icon: '📈' },
    { id: 'hand-ranking', title: 'hand ranking', count: '10', icon: '🃏' },
    { id: 'odds', title: 'odds calculator', count: '50+', icon: '🧮' },
    { id: 'coach', title: 'coach', count: 'daily', icon: '🤖' },
  ];

  return (
    <>
      <StatusBar barStyle="dark-content" />
      <Box
        step={0}
        style={{
          flex: 1,
          backgroundColor: colors.canvas,
        }}
      >
        <Box step={1} style={{ padding: 24 }}>
          <Text
            variant="heading"
            color="text"
            style={{ marginBottom: 32 }}
          >
            poker trainer
          </Text>
          <Text
            variant="body"
            color="textMuted"
            style={{ marginBottom: 24, fontSize: 16 }}
          >
            master poker faster with gamified training
          </Text>
        </Box>

        {/* Feature grid */}
        <ScrollView
          contentContainerStyle={{
            gap: 16,
            paddingBottom: 32,
          }}
        >
          {categories.map((category) => (
            <Box
              key={category.id}
              step={2}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 20,
                alignItems: 'center',
              }}
            >
              <Text
                variant="numeral"
                color="text"
                style={{ fontSize: 24, marginBottom: 8 }}
              >
                {category.count}
              </Text>
              <Text
                variant="body"
                color="textMuted"
                style={{ textAlign: 'center' }}
              >
                {category.title}
              </Text>
            </Box>
          ))}

          {/* CTA for premium/upgrade */}
          <Hairline style={{ marginTop: 32, marginBottom: 16 }} />
          <Button
            variant="primary"
            onPress={() => {}}
            style={{ width: '100%' }}
          >
            upgrade to premium
          </Button>
        </ScrollView>
      </Box>
    </>
  );
};
export default HomeScreen;
