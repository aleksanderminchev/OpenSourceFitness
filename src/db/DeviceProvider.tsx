// Opens the device database once, runs its migrations, and gives screens the device ID and the exercises
// (built-in catalogue plus your custom ones). SPEC 2 "Device ID", 6.
import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { EmptyState, Spinner } from '@/design/components';

import { catalogue } from '@/logic/catalogue';
import type { Exercise } from '@/logic/types';

import { deviceId as getDeviceId } from './backup';
import { openDeviceDb, prepareDeviceDb } from './expoDb';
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

// Opened once. On the phone at once. On the web after the SQLite worker has loaded (prepareDeviceDb), and never
// during Expo's static render in Node, where the server snapshot keeps the spinner on the page.
let openedOnce: Opened | undefined;
let starting = false;
const listeners = new Set<() => void>();

const HELD = /Access Handle|another open/i;

/** A reloaded page can start before the old one has let go of the database file; retry for a few seconds. */
async function openOnWeb(): Promise<Opened> {
  for (let attempt = 0; ; attempt++) {
    try {
      await prepareDeviceDb();
      const opened = tryOpen();
      if (!opened || !('error' in opened) || !HELD.test(opened.error) || attempt >= 12) return opened;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (!HELD.test(message) || attempt >= 12) return { error: message };
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}

function startOnWeb() {
  if (starting || openedOnce !== undefined) return;
  starting = true;
  void openOnWeb()
    .then((opened) => {
      openedOnce = opened && 'error' in opened && HELD.test(opened.error)
        ? { error: 'the app is open in another tab or window; close it there and reload this page' }
        : opened;
    })
    .finally(() => listeners.forEach((l) => l()));
}

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  if (Platform.OS === 'web') startOnWeb();
  return () => { listeners.delete(onChange); };
};
const clientSnapshot = (): Opened => {
  if (openedOnce === undefined && Platform.OS !== 'web') openedOnce = tryOpen();
  return openedOnce ?? null;
};
const serverSnapshot = (): Opened => null;

export function DeviceProvider({ children }: { children: ReactNode }) {
  const opened = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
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
  const [customs, setCustoms] = useState(() => listCustomExercises(db, { includeArchived: true }));
  const refresh = useCallback(() => setCustoms(listCustomExercises(db, { includeArchived: true })), [db]);

  const value = useMemo<Device>(() => {
    const exercises = [...catalogue, ...customs];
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
  }, [db, deviceId, refresh, customs]);

  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): Device {
  const v = useContext(DeviceContext);
  if (!v) throw new Error('useDevice must be used inside <DeviceProvider>');
  return v;
}
