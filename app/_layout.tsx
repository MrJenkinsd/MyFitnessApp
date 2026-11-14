import React, { useEffect } from 'react';
import { Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Haptics from 'expo-haptics';
import { ChartProvider } from 'expo-charts';

import { Toaster } from '@/components/ui/toast';
import { KitProvider } from '@/lib/kit';
import { FitnessProvider, useFitness } from '@/lib/store';
import { ACCENT } from '@/lib/theme';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const WEB_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <FitnessProvider>
          <ThemedApp />
        </FitnessProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ThemedApp() {
  const { state, ready } = useFitness();
  const { theme, haptics } = state.settings;
  const system = useColorScheme();
  const scheme = theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : theme;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // On iOS / Android also override the native appearance, so system UI (native tabs, alerts) matches.
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
  }, [theme]);

  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <KitProvider accent={ACCENT} radius={18} scheme={scheme}>
      <ChartProvider
        mode={scheme}
        haptics={haptics ? Haptics.selectionAsync : undefined}
        fontFamily={Platform.OS === 'web' ? WEB_FONT : undefined}
      >
        <ThemeProvider value={{ ...navTheme, colors: { ...navTheme.colors, primary: ACCENT } }}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="workout/[id]"
              options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }}
            />
          </Stack>
          <Toaster safeArea position="top" />
        </ThemeProvider>
      </ChartProvider>
    </KitProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
