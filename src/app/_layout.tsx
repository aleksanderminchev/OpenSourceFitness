import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { ThemeProvider, useTheme } from '@/design/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { c } = useTheme();
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    // The web app works offline after one visit (SPEC 4.15): sw.js is written by `npm run build:web`.
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="design" options={{ headerShown: true, title: 'Design system', headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Root />
    </ThemeProvider>
  );
}
