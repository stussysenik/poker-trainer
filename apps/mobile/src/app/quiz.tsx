import React, { useEffect } from 'react';
import { ScrollView, StatusBar, Button as RNButton } from 'react-native';
import { Box, Text, Hairline, useTheme } from '@do/design';
import { quizMachine, useAgentPublish } from '@do/state';
import { createActor } from 'xstate';

/**
 * Quiz screen - interactive poker exercise using XState for state management.
 * Models the quiz exercise interaction as an explicit finite state machine.
 */
export const QuizScreen = () => {
  const { colors } = useTheme('light');

  // XState actor for the quiz machine, created once and kept in state.
  const [actor] = React.useState(() => createActor(quizMachine).start());
  const [snapshot, setSnapshot] = React.useState(() => actor.getSnapshot());

  // Initialize the actor on mount, then hold state until unmount.
  useEffect(() => {
    const subscription = actor.subscribe(setSnapshot);
    actor.send({ type: 'OPEN' });

    return () => {
      subscription.unsubscribe();
      actor.stop();
    };
  }, [actor]);

  const handleEvent = (event: { type: 'SUBMIT' | 'NEXT' }) => {
    actor.send(event);
  };

  // Publish agent state
  useAgentPublish('quiz', {
    state: snapshot.value,
    detail: { step: snapshot.context.step, xp: snapshot.context.xp },
  });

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
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <Box step={1} style={{ padding: 24 }}>
            <Text
              variant="heading"
              color="text"
              style={{ marginBottom: 32, fontSize: 24 }}
            >
              quiz exercise
            </Text>

            {/* Quiz status display */}
            <Box step={2} style={{ marginBottom: 24, padding: 16, backgroundColor: colors.surface, borderRadius: 8 }}>
              <Text
                variant="body"
                color="textMuted"
                style={{ marginBottom: 8 }}
              >
                question {snapshot.context.step}
              </Text>
              {snapshot.value === 'composing' && (
                <Text
                  variant="body"
                  color="text"
                  style={{ marginBottom: 8 }}
                >
                  Enter your answer below:
                </Text>
              )}
            </Box>

            {/* Exercise question */}
            {snapshot.value === 'composing' && (
              <Box step={3} style={{ marginBottom: 24 }}>
                <Text
                  variant="title"
                  color="text"
                  style={{ fontSize: 18, marginBottom: 8 }}
                >
                  what would you do?
                </Text>
                <Text
                  variant="body"
                  color="textMuted"
                  style={{ fontStyle: 'italic' }}
                >
                  it's your turn with KK preflop
                </Text>
              </Box>
            )}

            {/* Answer input and submit */}
            {snapshot.value === 'composing' && (
              <Box step={4} style={{ marginBottom: 24, gap: 12 }}>
                <RNButton title="fold" onPress={() => handleEvent({ type: 'SUBMIT' })} />
                <RNButton title="call" onPress={() => handleEvent({ type: 'SUBMIT' })} />
                <RNButton title="raise" onPress={() => handleEvent({ type: 'SUBMIT' })} />
              </Box>
            )}

            {/* Feedback after submit */}
            {snapshot.value === 'saving' && (
              <Box step={5} style={{ marginBottom: 24 }}>
                <Text variant="body" color="textSubtle">
                  processing your decision...
                </Text>
              </Box>
            )}

            {snapshot.value === 'closed' && (
              <Box step={6} style={{ marginBottom: 24 }}>
                <Text variant="body" color="text" style={{ marginBottom: 8 }}>
                  correct! you earned 10 XP
                </Text>
                <RNButton title="next question" onPress={() => handleEvent({ type: 'NEXT' })} />
              </Box>
            )}
          </Box>

          {/* App controls at bottom */}
          <Hairline style={{ marginTop: 32, marginBottom: 16 }} />
          <Box step={7} style={{ padding: 16, backgroundColor: colors.surface }}>
            <Text variant="caption" color="textMuted">
              poker trainer • learn by doing
            </Text>
          </Box>
        </ScrollView>
      </Box>
    </>
  );
};

export default QuizScreen;
