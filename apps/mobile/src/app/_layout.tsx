import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '@poker/design';
import { AppProvider, useApp } from '../providers/app';
import { CommandProvider } from '../components/CommandProvider';
import { Onboarding } from '../components/Onboarding';

/**
 * One provider tree, one theme, one stack.
 *
 * The onboarding gate lives here rather than as a redirect, so the trainer is
 * never mounted for a frame behind the first-run screen.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const theme = useTheme();
  const { boot } = useApp();

  return (
    <>
      <StatusBar style={theme.appearance === 'dark' ? 'light' : 'dark'} />
      {boot === 'onboarding' ? (
        <Onboarding />
      ) : (
        <CommandProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.colors.canvas },
              animation: 'fade',
            }}
          />
        </CommandProvider>
      )}
    </>
  );
}
