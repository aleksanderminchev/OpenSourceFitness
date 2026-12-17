// The device database's migrations (SPEC 6, "Saving and backups"). Numbered by SQLite's user_version:
// each runs once, in order, in its own transaction. They mirror supabase/migrations, without users and access
// rules: one person per device, and every row carries the device ID instead.
import type { SqlDb } from './sql';

export const migrations: string[] = [
  // 1 (M2): settings, custom exercises, your notes per exercise
  `
  create table settings (
    key   text primary key,
    value text not null
  );

  create table custom_exercises (
    id                text primary key,
    device_id         text not null,
    name              text not null check (length(trim(name)) between 1 and 120),
    category          text not null default 'strength' check (category in (
                        'strength', 'stretching', 'plyometrics', 'cardio', 'strongman', 'powerlifting', 'olympic weightlifting')),
    tracking_type     text not null default 'weight_reps' check (tracking_type in (
                        'weight_reps', 'reps', 'duration', 'weight_duration', 'distance_duration')),
    equipment         text not null default 'other',
    force             text check (force in ('push', 'pull', 'static')),
    mechanic          text check (mechanic in ('compound', 'isolation')),
    primary_muscles   text not null default '[]',
    secondary_muscles text not null default '[]',
    pattern           text,
    instructions      text not null default '[]',
    archived          integer not null default 0 check (archived in (0, 1)),
    created_at        text not null
  );

  create table exercise_notes (
    exercise_id      text primary key,
    device_id        text not null,
    pinned_video_url text,
    feel_where       text,
    feel_cues        text,
    feel_mistake     text,
    note             text,
    updated_at       text not null
  );
  `,
];

export function schemaVersion(db: SqlDb): number {
  return db.get<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
}

/** Runs the migrations this database has not had yet. Returns how many ran. */
export function migrate(db: SqlDb): number {
  const from = schemaVersion(db);
  for (let v = from; v < migrations.length; v++) {
    db.tx(() => {
      db.exec(migrations[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return migrations.length - from;
}
