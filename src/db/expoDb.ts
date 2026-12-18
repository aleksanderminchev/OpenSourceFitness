// The device database on the phone and in the web app (expo-sqlite, synchronous API).
import { openDatabaseAsync, openDatabaseSync } from 'expo-sqlite';

import type { SqlDb } from './sql';

export function openDeviceDb(name = 'fitnesstracker.db'): SqlDb {
  const db = openDatabaseSync(name);
  db.execSync('PRAGMA foreign_keys = ON');
  return {
    exec: (sql) => db.execSync(sql),
    run: (sql, params = []) => {
      db.runSync(sql, params);
    },
    all: <T>(sql: string, params: (string | number | null)[] = []) => db.getAllSync<T>(sql, params),
    get: <T>(sql: string, params: (string | number | null)[] = []) => db.getFirstSync<T>(sql, params),
    tx: (fn) => db.withTransactionSync(fn),
  };
}

/**
 * On the web, expo-sqlite runs in a worker that loads in the background; the synchronous API works only
 * once it has loaded, which one asynchronous open waits for. On the phone this returns at once.
 */
export async function prepareDeviceDb(name = 'fitnesstracker.db'): Promise<void> {
  await openDatabaseAsync(name);
}
