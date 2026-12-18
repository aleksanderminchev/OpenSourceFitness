import { deviceId } from './backup';
import { migrate, migrations, schemaVersion } from './migrations';
import { addCustomExercise, getExerciseUnit, getNote, listCustomExercises, saveNote, setArchived, setExerciseUnit, settingsStore, updateCustomExercise } from './store';
import { openTestDb } from './testDb';

function fresh() {
  const db = openTestDb();
  migrate(db);
  return db;
}

const ids = (id: string) => ({ id, deviceId: 'dev-a', now: '2026-12-17T18:00:00Z' });
const kelso = { name: 'Kelso Shrug', equipment: 'dumbbell', force: 'pull' as const, mechanic: 'isolation' as const, primaryMuscles: ['traps'], pattern: 'shrug' };

describe('device database (SPEC 6)', () => {
  it('migrations run in order, once', () => {
    const db = openTestDb();
    expect(schemaVersion(db)).toBe(0);
    expect(migrate(db)).toBe(migrations.length);
    expect(schemaVersion(db)).toBe(migrations.length);
    expect(migrate(db)).toBe(0);
  });

  it('a failed migration leaves nothing half done', () => {
    const db = openTestDb();
    migrations.push('create table broken (x text); this is not sql;');
    try {
      expect(() => migrate(db)).toThrow();
      expect(schemaVersion(db)).toBe(migrations.length - 1);
      expect(db.get("select name from sqlite_master where name = 'broken'")).toBeNull();
    } finally {
      migrations.pop();
    }
  });

  it('the device ID is made once and kept, in the database', () => {
    const db = fresh();
    let n = 0;
    const first = deviceId(settingsStore(db), () => `uuid-${++n}`);
    expect(deviceId(settingsStore(db), () => `uuid-${++n}`)).toBe(first);
    expect(n).toBe(1);
  });
});

describe('custom exercises (SPEC 4, item 5)', () => {
  it('are added with their body part and kind of resistance worked out', () => {
    const db = fresh();
    const e = addCustomExercise(db, kelso, ids('c1'));
    expect(e).toMatchObject({ id: 'c1', name: 'Kelso Shrug', bodyPart: 'back', resistance: 'dumbbell', pattern: 'shrug', custom: true, archived: false });
  });

  it('need a name and a main muscle', () => {
    const db = fresh();
    expect(() => addCustomExercise(db, { ...kelso, name: '   ' }, ids('c1'))).toThrow(/name/);
    expect(() => addCustomExercise(db, { ...kelso, primaryMuscles: [] }, ids('c2'))).toThrow(/muscle/);
  });

  it('can be edited', () => {
    const db = fresh();
    addCustomExercise(db, kelso, ids('c1'));
    expect(updateCustomExercise(db, 'c1', { ...kelso, name: 'Kelso Shrug (incline)', equipment: 'machine' }).resistance).toBe('machine');
  });

  it('archived ones leave the list but are kept', () => {
    const db = fresh();
    addCustomExercise(db, kelso, ids('c1'));
    setArchived(db, 'c1', true);
    expect(listCustomExercises(db)).toEqual([]);
    expect(listCustomExercises(db, { includeArchived: true })[0].archived).toBe(true);
  });
});

describe('your notes per exercise (SPEC 4.5)', () => {
  it('save a pinned video and a note, and read them back', () => {
    const db = fresh();
    saveNote(db, 'Barbell_Squat', { pinnedVideoUrl: 'https://youtu.be/abcdefghijk', note: 'Belt on 4th hole' }, ids('x'));
    expect(getNote(db, 'Barbell_Squat')).toEqual({ pinnedVideoUrl: 'https://youtu.be/abcdefghijk', note: 'Belt on 4th hole' });
  });

  it('only YouTube links are kept as videos', () => {
    const db = fresh();
    expect(() => saveNote(db, 'Barbell_Squat', { pinnedVideoUrl: 'https://example.com/video', note: null }, ids('x'))).toThrow(/YouTube/);
  });

  it('an exercise without a note has none', () => {
    expect(getNote(fresh(), 'Leg_Press')).toEqual({ pinnedVideoUrl: null, note: null });
  });
});

describe('one exercise in the other unit (SPEC 4.16)', () => {
  it('is kept per exercise; none means the app\'s unit', () => {
    const db = fresh();
    expect(getExerciseUnit(db, 'Dumbbell_Bench_Press')).toBeNull();
    setExerciseUnit(db, 'Dumbbell_Bench_Press', 'lb', ids('x'));
    expect(getExerciseUnit(db, 'Dumbbell_Bench_Press')).toBe('lb');
    expect(getExerciseUnit(db, 'Leg_Press')).toBeNull();
    setExerciseUnit(db, 'Dumbbell_Bench_Press', null, ids('x'));
    expect(getExerciseUnit(db, 'Dumbbell_Bench_Press')).toBeNull();
  });

  it('and your note on the same exercise leave each other alone', () => {
    const db = fresh();
    saveNote(db, 'Dumbbell_Bench_Press', { pinnedVideoUrl: null, note: 'Flat bench by the window' }, ids('x'));
    setExerciseUnit(db, 'Dumbbell_Bench_Press', 'lb', ids('x'));
    saveNote(db, 'Dumbbell_Bench_Press', { pinnedVideoUrl: null, note: 'Any flat bench' }, ids('x'));
    expect(getExerciseUnit(db, 'Dumbbell_Bench_Press')).toBe('lb');
    expect(getNote(db, 'Dumbbell_Bench_Press').note).toBe('Any flat bench');
  });

  it('only kg or lb is stored', () => {
    const db = fresh();
    expect(() => db.run("insert into exercise_notes (exercise_id, device_id, weight_unit, updated_at) values ('Leg_Press', 'dev-a', 'stone', 'now')")).toThrow();
  });
});

