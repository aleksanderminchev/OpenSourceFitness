import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { DeviceProvider, useDevice } from '@/db/DeviceProvider';
import { getSettings } from '@/db/workouts';
import { WorkoutProvider } from '@/workout/WorkoutProvider';
import { ThemeProvider, useTheme } from '@/design/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { c } = useTheme();
  const header = { headerShown: true, headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text, headerShadowVisible: false };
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
        <Stack.Screen name="design" options={{ ...header, title: 'Design system' }} />
        <Stack.Screen name="exercise/[id]" options={{ ...header, title: '' }} />
        <Stack.Screen name="exercise/edit" options={{ ...header, title: 'Custom exercise', presentation: 'modal' }} />
        <Stack.Screen name="workout" options={{ headerShown: false }} />
        <Stack.Screen name="routine/edit" options={{ ...header, title: 'Saved workout' }} />
        <Stack.Screen name="settings" options={{ ...header, title: 'Settings' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <DeviceProvider>
        <SavedTheme>
          <WorkoutProvider>
            <Root />
          </WorkoutProvider>
        </SavedTheme>
      </DeviceProvider>
    </ThemeProvider>
  );
}

/** Your saved theme (Settings), applied from the first frame. */
function SavedTheme({ children }: { children: ReactNode }) {
  const { db } = useDevice();
  return <ThemeProvider initial={getSettings(db).theme}>{children}</ThemeProvider>;
}
