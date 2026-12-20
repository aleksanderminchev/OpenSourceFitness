import { pushPull, upperA } from '@/logic/fixtures';
import type { Workout } from '@/logic/workout';

import { makeBackup, readBackup } from './backup';
import { migrate, migrations } from './migrations';
import { openTestDb } from './testDb';
import {
  activeWorkout, DEFAULT_SETTINGS, deleteWorkout, exerciseHistory, exportAll, finishWorkout, getSettings, lastTimeSets, listRoutines, loadWorkout,
  pastSwaps, restoreAll, saveRoutine, saveSettings, saveWorkout, setRoutineArchived,
} from './workouts';

const DEV = 'dev-a';
function fresh() {
  const db = openTestDb();
  migrate(db);
  return db;
}
let n = 0;
const ids = { deviceId: DEV, now: '2026-12-17T18:00:00Z', newId: () => `id${++n}` };

function logged(w: Workout): Workout {
  return { ...w, exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((s, i) => ({ ...s, logged: true, loggedAt: `2026-12-15T18:0${i}:00Z` })) })) };
}

describe('the active workout on the device (SPEC 6)', () => {
  it('saves and loads back exactly', () => {
    const db = fresh();
    const w = pushPull();
    w.exercises[0].sets[0] = { ...w.exercises[0].sets[0], logged: true, loggedAt: '2026-12-15T18:01:00Z', toFailure: true, partialReps: 2, restAfterS: 180 };
    saveWorkout(db, w, DEV);
    const back = loadWorkout(db, 'w1')!;
    expect(back.exercises.map((e) => [e.id, e.exerciseId, e.supersetGroup, e.sets.length])).toEqual(w.exercises.map((e) => [e.id, e.exerciseId, e.supersetGroup, e.sets.length]));
    expect(back.exercises[0].sets[0]).toMatchObject({ logged: true, loggedAt: '2026-12-15T18:01:00Z', toFailure: true, partialReps: 2, restAfterS: 180, weightKg: 50, reps: 10 });
    expect(back.exercises[0].sets[1].logged).toBe(false);
  });

  it('saving after every change never duplicates anything', () => {
    const db = fresh();
    const w = pushPull();
    saveWorkout(db, w, DEV);
    saveWorkout(db, { ...w, exercises: w.exercises.slice(1) }, DEV);
    expect(db.get<{ n: number }>('select count(*) as n from workout_exercises')!.n).toBe(3);
    expect(db.get<{ n: number }>('select count(*) as n from sets')!.n).toBe(9);
  });

  it('only an unfinished workout is active, and finishing ends it', () => {
    const db = fresh();
    saveWorkout(db, pushPull(), DEV);
    expect(activeWorkout(db)?.id).toBe('w1');
    finishWorkout(db, 'w1', '2026-12-15T19:00:00Z');
    expect(activeWorkout(db)).toBeNull();
  });

  it('deleting a workout removes its exercises and sets', () => {
    const db = fresh();
    saveWorkout(db, pushPull(), DEV);
    deleteWorkout(db, 'w1');
    expect(db.get<{ n: number }>('select count(*) as n from sets')!.n).toBe(0);
  });
});

describe('last time (SPEC 4, item 6)', () => {
  it('comes from the latest finished workout, never an unfinished one', () => {
    const db = fresh();
    const old = logged({ ...pushPull(), id: 'old', startedAt: '2026-12-01T18:00:00Z' });
    old.exercises = old.exercises.map((e) => ({ ...e, id: `old-${e.id}`, sets: e.sets.map((s) => ({ ...s, id: `old-${s.id}`, weightKg: 90 })) }));
    saveWorkout(db, { ...old, finishedAt: '2026-12-01T19:00:00Z' }, DEV);
    const running = logged({ ...pushPull(), startedAt: '2026-12-15T18:00:00Z' });
    running.exercises = running.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, weightKg: 200 })) }));
    saveWorkout(db, running, DEV);
    const last = lastTimeSets(db, 'Barbell_Bench_Press_-_Medium_Grip');
    expect(last.map((s) => s.weightKg)).toEqual([90, 90, 90]);
  });

  it('is empty for an exercise never done', () => {
    expect(lastTimeSets(fresh(), 'Leg_Press')).toEqual([]);
  });

  it('counts past swaps for the substitute sheet (SPEC 4.11)', () => {
    const db = fresh();
    const w = pushPull();
    w.exercises[3] = { ...w.exercises[3], exerciseId: 'Cable_Rope_Overhead_Triceps_Extension', substitutedFor: 'Triceps_Pushdown' };
    saveWorkout(db, w, DEV);
    expect(pastSwaps(db, 'Triceps_Pushdown')).toEqual([{ exerciseId: 'Cable_Rope_Overhead_Triceps_Extension', count: 1 }]);
  });
});

describe('session summaries on the device (SPEC 4.3, 6)', () => {
  it('come from finished workouts only, one row per exercise', () => {
    const db = fresh();
    saveWorkout(db, { ...logged(pushPull()), id: 'done', finishedAt: '2026-12-15T19:00:00Z' }, DEV);
    const running = logged({ ...pushPull(), id: 'running', startedAt: '2026-12-16T18:00:00Z' });
    running.exercises = running.exercises.map((e) => ({ ...e, id: `r-${e.id}`, sets: e.sets.map((s) => ({ ...s, id: `r-${s.id}` })) }));
    saveWorkout(db, running, DEV);
    const stats = exerciseHistory(db);
    expect(stats.map((s) => s.exerciseId).sort()).toEqual(pushPull().exercises.map((e) => e.exerciseId).sort());
    expect(stats.every((s) => s.date === '2026-12-15T18:00:00Z')).toBe(true);
    const bench = stats.find((s) => s.exerciseId === 'Barbell_Bench_Press_-_Medium_Grip');
    expect(bench).toMatchObject({ workingSets: 3, avgWeightKg: 50, avgReps: 10 });
  });
});

describe('saved workouts and settings (SPEC 4.7, 5)', () => {
  it('save, list, archive', () => {
    const db = fresh();
    saveRoutine(db, upperA(), ids);
    const [r] = listRoutines(db);
    expect(r.name).toBe('Upper A');
    expect(r.exercises.map((e) => [e.exerciseId, e.supersetGroup, e.targetSets, e.setKind])).toEqual(upperA().exercises.map((e) => [e.exerciseId, e.supersetGroup, e.targetSets, e.setKind]));
    setRoutineArchived(db, 'r1', true);
    expect(listRoutines(db)).toEqual([]);
    expect(listRoutines(db, { includeArchived: true })).toHaveLength(1);
  });

  it('settings start from the defaults and keep what you set', () => {
    const db = fresh();
    expect(getSettings(db)).toEqual(DEFAULT_SETTINGS);
    saveSettings(db, { ...DEFAULT_SETTINGS, weight: 'lb', dropPercent: 20 });
    expect(getSettings(db)).toMatchObject({ weight: 'lb', dropPercent: 20 });
    expect(() => saveSettings(db, { ...DEFAULT_SETTINGS, dropPercent: 35 })).toThrow(/20 to 30/);
  });
});

describe('backup and restore (SPEC 6)', () => {
  function filled() {
    const db = fresh();
    saveWorkout(db, { ...logged(pushPull()), finishedAt: '2026-12-15T19:00:00Z' }, DEV);
    saveRoutine(db, upperA(), ids);
    return db;
  }

  it('a backup file restores exactly into an empty phone', () => {
    const a = filled();
    const file = makeBackup(exportAll(a, DEV, migrations.length), '2026-12-17T10:00:00Z');
    const b = fresh();
    restoreAll(b, readBackup(file));
    expect(loadWorkout(b, 'w1')).toEqual(loadWorkout(a, 'w1'));
    expect(listRoutines(b)).toEqual(listRoutines(a));
  });

  it('restoring twice adds nothing', () => {
    const a = filled();
    const backup = readBackup(makeBackup(exportAll(a, DEV, migrations.length), 'x'));
    const b = fresh();
    expect(restoreAll(b, backup)).toBeGreaterThan(0);
    expect(restoreAll(b, backup)).toBe(0);
  });

  it('an interrupted restore changes nothing', () => {
    const a = filled();
    const backup = readBackup(makeBackup(exportAll(a, DEV, migrations.length), 'x'));
    backup.tables.sets.push({ ...backup.tables.sets[0], id: 'broken', reps: -5 } as never); // refused by the schema
    const b = fresh();
    expect(() => restoreAll(b, backup)).toThrow();
    expect(db0(b)).toBe(0);
  });

  it('a file that is not a backup is refused', () => {
    expect(() => readBackup(new TextEncoder().encode('hello'))).toThrow();
  });
});

const db0 = (db: ReturnType<typeof fresh>) => db.get<{ n: number }>('select count(*) as n from workouts')!.n;
