// The device database on the phone and in the web app (expo-sqlite, synchronous API).
import { openDatabaseSync } from 'expo-sqlite';

import type { SqlDb } from './sql';

export function openDeviceDb(name = 'fitnesstracker.db'): SqlDb {
  const db = openDatabaseSync(name);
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
