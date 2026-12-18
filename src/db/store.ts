// Reading and writing the device database: settings, custom exercises, your notes (SPEC 4.5, 4.10, 6).
import { bodyPartOf, resistanceOf } from '@/logic/categories';
import type { Exercise, TrackingType } from '@/logic/types';

import type { KeyValue } from './backup';
import type { WeightUnit } from '@/logic/units';

import type { SqlDb } from './sql';

export function settingsStore(db: SqlDb): KeyValue {
  return {
    get: (key) => db.get<{ value: string }>('select value from settings where key = ?', [key])?.value ?? null,
    set: (key, value) => db.run('insert into settings (key, value) values (?, ?) on conflict (key) do update set value = excluded.value', [key, value]),
  };
}

export interface NewExercise {
  name: string;
  category?: string;
  trackingType?: TrackingType;
  equipment: string;
  force?: 'push' | 'pull' | 'static' | null;
  mechanic?: 'compound' | 'isolation' | null;
  primaryMuscles: string[];
  secondaryMuscles?: string[];
  pattern: string | null;
}

interface Row {
  id: string;
  name: string;
  category: string;
  tracking_type: TrackingType;
  equipment: string;
  force: Exercise['force'];
  mechanic: Exercise['mechanic'];
  primary_muscles: string;
  secondary_muscles: string;
  pattern: string | null;
  instructions: string;
  archived: number;
}

function toExercise(r: Row): Exercise {
  const base = {
    id: r.id,
    name: r.name,
    category: r.category,
    trackingType: r.tracking_type,
    equipment: r.equipment,
    level: null,
    force: r.force,
    mechanic: r.mechanic,
    primaryMuscles: JSON.parse(r.primary_muscles) as string[],
    secondaryMuscles: JSON.parse(r.secondary_muscles) as string[],
    pattern: r.pattern,
    instructions: JSON.parse(r.instructions) as string[],
    custom: true,
    archived: r.archived === 1,
  };
  return { ...base, bodyPart: bodyPartOf(base), resistance: resistanceOf(base) };
}

export function addCustomExercise(db: SqlDb, e: NewExercise, ids: { id: string; deviceId: string; now: string }): Exercise {
  const name = e.name.trim();
  if (!name || name.length > 120) throw new Error('A name of 1 to 120 characters is needed');
  if (!e.primaryMuscles.length) throw new Error('Pick at least one main muscle');
  db.run(
    `insert into custom_exercises (id, device_id, name, category, tracking_type, equipment, force, mechanic,
       primary_muscles, secondary_muscles, pattern, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [ids.id, ids.deviceId, name, e.category ?? 'strength', e.trackingType ?? 'weight_reps', e.equipment, e.force ?? null, e.mechanic ?? null,
      JSON.stringify(e.primaryMuscles), JSON.stringify(e.secondaryMuscles ?? []), e.pattern, ids.now],
  );
  return mustGet(db, ids.id);
}

export function updateCustomExercise(db: SqlDb, id: string, e: NewExercise): Exercise {
  const name = e.name.trim();
  if (!name || name.length > 120) throw new Error('A name of 1 to 120 characters is needed');
  db.run(
    `update custom_exercises set name = ?, category = ?, tracking_type = ?, equipment = ?, force = ?, mechanic = ?,
       primary_muscles = ?, secondary_muscles = ?, pattern = ? where id = ?`,
    [name, e.category ?? 'strength', e.trackingType ?? 'weight_reps', e.equipment, e.force ?? null, e.mechanic ?? null,
      JSON.stringify(e.primaryMuscles), JSON.stringify(e.secondaryMuscles ?? []), e.pattern, id],
  );
  return mustGet(db, id);
}

function mustGet(db: SqlDb, id: string): Exercise {
  const e = getCustomExercise(db, id);
  if (!e) throw new Error(`Custom exercise ${id} was not saved`);
  return e;
}

/** Archived exercises leave lists and alternatives but keep their history (SPEC 4: never deleted once used). */
export function setArchived(db: SqlDb, id: string, archived: boolean): void {
  db.run('update custom_exercises set archived = ? where id = ?', [archived ? 1 : 0, id]);
}

export function getCustomExercise(db: SqlDb, id: string): Exercise | null {
  const r = db.get<Row>('select * from custom_exercises where id = ?', [id]);
  return r ? toExercise(r) : null;
}

export function listCustomExercises(db: SqlDb, { includeArchived = false } = {}): Exercise[] {
  return db
    .all<Row>(`select * from custom_exercises ${includeArchived ? '' : 'where archived = 0'} order by name`)
    .map(toExercise);
}

export interface ExerciseNote {
  pinnedVideoUrl: string | null;
  note: string | null;
}

export function getNote(db: SqlDb, exerciseId: string): ExerciseNote {
  const r = db.get<{ pinned_video_url: string | null; note: string | null }>(
    'select pinned_video_url, note from exercise_notes where exercise_id = ?',
    [exerciseId],
  );
  return { pinnedVideoUrl: r?.pinned_video_url ?? null, note: r?.note ?? null };
}

/** A YouTube address, or nothing (SPEC 4.5: every stored link must be a YouTube address). */
export const isYouTubeUrl = (url: string) => /^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[\w-]{11}/.test(url.trim());

export function saveNote(db: SqlDb, exerciseId: string, note: ExerciseNote, ids: { deviceId: string; now: string }): void {
  if (note.pinnedVideoUrl && !isYouTubeUrl(note.pinnedVideoUrl)) throw new Error('Paste a YouTube link');
  db.run(
    `insert into exercise_notes (exercise_id, device_id, pinned_video_url, note, updated_at) values (?, ?, ?, ?, ?)
     on conflict (exercise_id) do update set pinned_video_url = excluded.pinned_video_url, note = excluded.note, updated_at = excluded.updated_at`,
    [exerciseId, ids.deviceId, note.pinnedVideoUrl?.trim() || null, note.note?.trim() || null, ids.now],
  );
}

/** The unit one exercise shows in (SPEC 4.16), or null for the app's unit. */
export function getExerciseUnit(db: SqlDb, exerciseId: string): WeightUnit | null {
  const u = db.get<{ weight_unit: string | null }>('select weight_unit from exercise_notes where exercise_id = ?', [exerciseId])?.weight_unit;
  return u === 'kg' || u === 'lb' ? u : null;
}

export function setExerciseUnit(db: SqlDb, exerciseId: string, unit: WeightUnit | null, ids: { deviceId: string; now: string }): void {
  db.run(
    `insert into exercise_notes (exercise_id, device_id, weight_unit, updated_at) values (?, ?, ?, ?)
     on conflict (exercise_id) do update set weight_unit = excluded.weight_unit, updated_at = excluded.updated_at`,
    [exerciseId, ids.deviceId, unit, ids.now],
  );
}
