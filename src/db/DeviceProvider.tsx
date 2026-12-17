// Opens the device database once, runs its migrations, and gives screens the device ID and the exercises
// (built-in catalogue plus your custom ones). SPEC 2 "Device ID", 6.
import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { EmptyState, Spinner } from '@/design/components';

import { catalogue } from '@/logic/catalogue';
import type { Exercise } from '@/logic/types';

import { deviceId as getDeviceId } from './backup';
import { openDeviceDb } from './expoDb';
import { migrate } from './migrations';
import type { SqlDb } from './sql';
import { listCustomExercises, settingsStore } from './store';

interface Device {
  db: SqlDb;
  deviceId: string;
  newId: () => string;
  now: () => string;
  /** Built-in and custom exercises; archived custom ones included (screens filter them). */
  exercises: Exercise[];
  byId: (id: string) => Exercise | undefined;
  /** Call after changing custom exercises, so every screen sees the change. */
  refresh: () => void;
}

const DeviceContext = createContext<Device | null>(null);

function open() {
  const db = openDeviceDb();
  migrate(db);
  return { db, deviceId: getDeviceId(settingsStore(db), randomUUID) };
}

type Opened = { db: SqlDb; deviceId: string } | { error: string } | null;

function tryOpen(): Opened {
  try {
    return open();
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export function DeviceProvider({ children }: { children: ReactNode }) {
  // On the phone the database opens at once. On the web it opens in the browser after the page loads:
  // Expo renders the web pages ahead of time in Node, where there is no database.
  const [opened, setOpened] = useState<Opened>(() => (Platform.OS === 'web' ? null : tryOpen()));
  useEffect(() => {
    if (opened === null) setOpened(tryOpen());
  }, [opened]);
  if (opened === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Spinner large label="Opening your data" />
      </View>
    );
  }
  if ('error' in opened) {
    return <EmptyState title="Your data could not be opened" line={`This browser refused the app's storage (${opened.error}). Open the app from its own address, or try Safari or Chrome.`} />;
  }
  return <Ready db={opened.db} deviceId={opened.deviceId}>{children}</Ready>;
}

function Ready({ db, deviceId, children }: { db: SqlDb; deviceId: string; children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const value = useMemo<Device>(() => {
    const exercises = [...catalogue, ...listCustomExercises(db, { includeArchived: true })];
    const index = new Map(exercises.map((e) => [e.id, e]));
    return {
      db,
      deviceId,
      newId: randomUUID,
      now: () => new Date().toISOString(),
      exercises,
      byId: (id) => index.get(id),
      refresh,
    };
    // version: re-read custom exercises after a change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, deviceId, refresh, version]);

  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): Device {
  const v = useContext(DeviceContext);
  if (!v) throw new Error('useDevice must be used inside <DeviceProvider>');
  return v;
}
