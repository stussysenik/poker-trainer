import React from 'react';
import { View } from 'react-native';
import { Box, Button, Text, useTheme } from '@poker/design';

/**
 * Boot is a screen, not a spinner glued to a blank app.
 * One line of copy, one action if something went wrong.
 */
export function BootScreen({ boot, error, onRetry }: { boot: string; error: string | null; onRetry: () => void }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas, justifyContent: 'center', padding: theme.space[7] }}>
      <Box gap={5} style={{ maxWidth: 420, alignSelf: 'center' }}>
        <Text variant="micro" tone="tertiary" caps>
          poker trainer
        </Text>
        {boot === 'degraded' ? (
          <>
            <Text variant="title1">local data could not be read</Text>
            <Text variant="body" tone="secondary">
              your drills are safe on disk. we just could not open them. {error ? `(${error})` : null}
            </Text>
            <Button label="try again" onPress={onRetry} />
          </>
        ) : (
          <>
            <Text variant="title1">loading your hands</Text>
            <Text variant="body" tone="secondary">
              reading local progress.
            </Text>
          </>
        )}
      </Box>
    </View>
  );
}
