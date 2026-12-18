// An in-memory database for tests, on Node's built-in SQLite. Never imported by the app.
import { DatabaseSync } from 'node:sqlite';

import type { SqlDb } from './sql';

export function openTestDb(): SqlDb {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  return {
    exec: (sql) => db.exec(sql),
    run: (sql, params = []) => {
      db.prepare(sql).run(...params);
    },
    all: <T>(sql: string, params: (string | number | null)[] = []) => db.prepare(sql).all(...params) as T[],
    get: <T>(sql: string, params: (string | number | null)[] = []) => (db.prepare(sql).get(...params) as T | undefined) ?? null,
    tx: (fn) => {
      db.exec('BEGIN');
      try {
        fn();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
