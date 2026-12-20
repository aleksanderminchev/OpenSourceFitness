// Workouts, saved workouts, settings and backups in the device database (SPEC 4.1–4.9, 4.16, 6).
import { sessionStats } from '@/logic/history';
import type { SessionStat, SetKind } from '@/logic/types';
import type { WeightUnit, DistanceUnit } from '@/logic/units';
import type { PlannedSet, Routine, Workout } from '@/logic/workout';

import type { DeviceData, Row } from './backup';
import type { SqlDb } from './sql';
import { settingsStore } from './store';

const bool = (x: unknown) => (x ? 1 : 0);

/** Saves the whole workout in one transaction; called after every change (SPEC 6: closing the app loses nothing). */
export function saveWorkout(db: SqlDb, w: Workout, deviceId: string): void {
  db.tx(() => {
    db.run(
      `insert into workouts (id, device_id, routine_id, name, started_at, finished_at) values (?, ?, ?, ?, ?, ?)
       on conflict (id) do update set routine_id = excluded.routine_id, name = excluded.name, started_at = excluded.started_at, finished_at = excluded.finished_at`,
      [w.id, deviceId, w.routineId ?? null, w.name ?? null, w.startedAt, w.finishedAt ?? null],
    );
    db.run('delete from workout_exercises where workout_id = ?', [w.id]);
    w.exercises.forEach((e, i) => {
      db.run(
        `insert into workout_exercises (id, device_id, workout_id, exercise_id, position, rest_s, superset_group, substituted_for)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [e.id, deviceId, w.id, e.exerciseId, i, e.restS, e.supersetGroup, e.substitutedFor ?? null],
      );
      e.sets.forEach((s, j) => {
        db.run(
          `insert into sets (id, device_id, workout_exercise_id, position, kind, parent_set_id, weight_kg, reps, is_warmup, to_failure,
             partial_reps, rest_after_s, logged_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [s.id, deviceId, e.id, j, s.kind, s.parentSetId ?? null, s.weightKg, s.reps, bool(s.isWarmup), bool(s.toFailure),
            s.partialReps ?? 0, s.restAfterS ?? null, s.logged ? (s.loggedAt ?? new Date().toISOString()) : null],
        );
      });
    });
  });
}

interface WRow { id: string; routine_id: string | null; name: string | null; started_at: string; finished_at: string | null }
interface ERow { id: string; exercise_id: string; rest_s: number | null; superset_group: number | null; substituted_for: string | null }
interface SRow {
  id: string; kind: SetKind; parent_set_id: string | null; weight_kg: number | null; reps: number | null; is_warmup: number;
  to_failure: number; partial_reps: number; rest_after_s: number | null; logged_at: string | null;
}

function toSet(r: SRow): PlannedSet {
  return {
    id: r.id, kind: r.kind, weightKg: r.weight_kg, reps: r.reps, isWarmup: r.is_warmup === 1, restAfterS: r.rest_after_s,
    logged: r.logged_at !== null, loggedAt: r.logged_at ?? undefined, parentSetId: r.parent_set_id, toFailure: r.to_failure === 1,
    partialReps: r.partial_reps,
  };
}

export function loadWorkout(db: SqlDb, id: string): Workout | null {
  const w = db.get<WRow>('select * from workouts where id = ?', [id]);
  if (!w) return null;
  const exercises = db.all<ERow>('select * from workout_exercises where workout_id = ? order by position', [id]).map((e) => ({
    id: e.id,
    exerciseId: e.exercise_id,
    restS: e.rest_s,
    supersetGroup: e.superset_group,
    substitutedFor: e.substituted_for,
    sets: db.all<SRow>('select * from sets where workout_exercise_id = ? order by position', [e.id]).map(toSet),
  }));
  return { id: w.id, routineId: w.routine_id, name: w.name ?? undefined, startedAt: w.started_at, finishedAt: w.finished_at, exercises };
}

/** The workout still running, if any: only one at a time (SPEC 4.9). */
export function activeWorkout(db: SqlDb): Workout | null {
  const r = db.get<{ id: string }>('select id from workouts where finished_at is null order by started_at desc limit 1');
  return r ? loadWorkout(db, r.id) : null;
}

export function finishWorkout(db: SqlDb, id: string, at: string): void {
  db.run('update workouts set finished_at = ? where id = ?', [at, id]);
}

export function deleteWorkout(db: SqlDb, id: string): void {
  db.run('delete from workouts where id = ?', [id]);
}

export function finishedWorkouts(db: SqlDb): Workout[] {
  return db
    .all<{ id: string }>('select id from workouts where finished_at is not null order by started_at desc')
    .map((r) => loadWorkout(db, r.id))
    .filter((w): w is Workout => w !== null);
}

/** Session summaries of every exercise in every finished workout, for averages and suggestions (SPEC 4.3). */
export function exerciseHistory(db: SqlDb): SessionStat[] {
  return sessionStats(finishedWorkouts(db));
}

/** Last time's logged sets of an exercise, in order: from the latest finished workout that has it (SPEC 4, item 6). */
export function lastTimeSets(db: SqlDb, exerciseId: string): PlannedSet[] {
  const we = db.get<{ id: string }>(
    `select we.id from workout_exercises we join workouts w on w.id = we.workout_id
     where we.exercise_id = ? and w.finished_at is not null
       and exists (select 1 from sets s where s.workout_exercise_id = we.id and s.logged_at is not null)
     order by w.started_at desc, we.position limit 1`,
    [exerciseId],
  );
  return we ? db.all<SRow>('select * from sets where workout_exercise_id = ? and logged_at is not null order by position', [we.id]).map(toSet) : [];
}

/** How often you used each exercise instead of this one (SPEC 4.11 "You have used"). */
export function pastSwaps(db: SqlDb, exerciseId: string): { exerciseId: string; count: number }[] {
  return db.all<{ exerciseId: string; count: number }>(
    `select exercise_id as exerciseId, count(*) as count from workout_exercises where substituted_for = ? group by exercise_id order by count desc`,
    [exerciseId],
  );
}

// Saved workouts ---------------------------------------------------------------------------------

export function saveRoutine(db: SqlDb, r: Routine, ids: { deviceId: string; now: string; newId: () => string }): void {
  const name = r.name.trim();
  if (!name || name.length > 80) throw new Error('A name of 1 to 80 characters is needed');
  db.tx(() => {
    db.run(
      `insert into routines (id, device_id, name, archived, created_at) values (?, ?, ?, ?, ?)
       on conflict (id) do update set name = excluded.name, archived = excluded.archived`,
      [r.id, ids.deviceId, name, bool(r.archived), ids.now],
    );
    db.run('delete from routine_exercises where routine_id = ?', [r.id]);
    r.exercises.forEach((e, i) =>
      db.run(
        `insert into routine_exercises (id, device_id, routine_id, exercise_id, position, superset_group, rest_s, target_sets, rep_min, rep_max,
           set_kind, rest_after_s, substitutes) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ids.newId(), ids.deviceId, r.id, e.exerciseId, i, e.supersetGroup, e.restS, e.targetSets, e.repMin, e.repMax, e.setKind,
          JSON.stringify(e.restAfterS ?? []), JSON.stringify(e.substitutes ?? [])],
      ),
    );
  });
}

export function listRoutines(db: SqlDb, { includeArchived = false } = {}): Routine[] {
  return db
    .all<{ id: string; name: string; archived: number }>(`select id, name, archived from routines ${includeArchived ? '' : 'where archived = 0'} order by position, created_at`)
    .map((r) => ({
      id: r.id,
      name: r.name,
      archived: r.archived === 1,
      exercises: db
        .all<{ exercise_id: string; superset_group: number | null; rest_s: number | null; target_sets: number; rep_min: number; rep_max: number; set_kind: SetKind; rest_after_s: string; substitutes: string }>(
          'select * from routine_exercises where routine_id = ? order by position',
          [r.id],
        )
        .map((e) => ({
          exerciseId: e.exercise_id, supersetGroup: e.superset_group, restS: e.rest_s, targetSets: e.target_sets, repMin: e.rep_min,
          repMax: e.rep_max, setKind: e.set_kind, restAfterS: JSON.parse(e.rest_after_s), substitutes: JSON.parse(e.substitutes),
        })),
    }));
}

export function setRoutineArchived(db: SqlDb, id: string, archived: boolean): void {
  db.run('update routines set archived = ? where id = ?', [bool(archived), id]);
}

// Settings (SPEC 5) ------------------------------------------------------------------------------

export interface Settings {
  weight: WeightUnit;
  distance: DistanceUnit;
  stepKg: number;
  stepLb: number;
  defaultRestS: number;
  warmupRestS: number;
  supersetPauseS: number;
  autoStartRest: boolean;
  dropPercent: number;
  restPauseS: number;
  theme: 'dark' | 'colourblind';
}

export const DEFAULT_SETTINGS: Settings = {
  weight: 'kg', distance: 'km', stepKg: 2.5, stepLb: 5, defaultRestS: 90, warmupRestS: 60, supersetPauseS: 0,
  autoStartRest: true, dropPercent: 25, restPauseS: 15, theme: 'dark',
};

export function getSettings(db: SqlDb): Settings {
  const raw = settingsStore(db).get('settings');
  return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS;
}

export function saveSettings(db: SqlDb, s: Settings): void {
  if (s.dropPercent < 20 || s.dropPercent > 30) throw new Error('Drop step is 20 to 30 %');
  if (s.restPauseS < 10 || s.restPauseS > 20) throw new Error('Rest-pause pause is 10 to 20 s');
  settingsStore(db).set('settings', JSON.stringify(s));
}

// Backups (SPEC 6) -------------------------------------------------------------------------------

const BACKUP_TABLES = ['settings', 'custom_exercises', 'exercise_notes', 'workouts', 'workout_exercises', 'sets', 'routines', 'routine_exercises'] as const;
const KEY: Record<string, string> = { settings: 'key', exercise_notes: 'exercise_id' };

/** Everything on the device, ready for makeBackup(). Rows keep their device ID, so merging never mixes devices up. */
export function exportAll(db: SqlDb, deviceId: string, version: number): Omit<DeviceData, 'exportedAt'> {
  const tables: Record<string, Row[]> = {};
  for (const t of BACKUP_TABLES) {
    tables[t] = db.all<Record<string, unknown>>(`select * from ${t}`).map((r) => ({ ...r, id: String(r[KEY[t] ?? 'id']), deviceId: String(r.device_id ?? deviceId) }));
  }
  return { version, deviceId, tables };
}

/**
 * Restores a backup: rows whose id is new are added, nothing is overwritten. All or nothing in one
 * transaction (an interrupted restore changes nothing). The device keeps its own ID and settings.
 */
export function restoreAll(db: SqlDb, backup: DeviceData): number {
  let added = 0;
  db.tx(() => {
    for (const t of BACKUP_TABLES) {
      if (t === 'settings') continue;
      for (const row of backup.tables[t] ?? []) {
        const key = KEY[t] ?? 'id';
        // exportAll adds `deviceId`, and `id` for tables keyed otherwise; neither is a column there.
        const { deviceId: _dev, ...withId } = row;
        const cols: Record<string, unknown> = { ...withId };
        if (key !== 'id') delete cols.id;
        if (db.get(`select 1 from ${t} where ${key} = ?`, [String(cols[key])])) continue;
        const names = Object.keys(cols);
        db.run(`insert into ${t} (${names.join(', ')}) values (${names.map(() => '?').join(', ')})`, names.map((n) => cols[n] as string | number | null));
        added++;
      }
    }
  });
  return added;
}
