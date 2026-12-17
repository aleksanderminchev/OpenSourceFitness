// The small database interface the app uses (SPEC 6). expo-sqlite on the phone and the web app;
// Node's built-in node:sqlite in tests, so both run the same migrations and queries.
export type Param = string | number | null;

export interface SqlDb {
  exec(sql: string): void;
  run(sql: string, params?: Param[]): void;
  all<T>(sql: string, params?: Param[]): T[];
  get<T>(sql: string, params?: Param[]): T | null;
  /** Runs `fn` in one transaction: all of it is saved, or none of it. */
  tx(fn: () => void): void;
}
