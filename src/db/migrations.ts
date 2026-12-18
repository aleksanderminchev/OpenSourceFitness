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

  // 2 (M3): workouts, their exercises and sets; saved workouts (SPEC 4.1–4.9, 4.11)
  `
  create table workouts (
    id          text primary key,
    device_id   text not null,
    routine_id  text,
    name        text,
    notes       text,
    started_at  text not null,
    finished_at text,
    check (finished_at is null or finished_at >= started_at)
  );
  create index workouts_finished_idx on workouts (finished_at);

  create table workout_exercises (
    id              text primary key,
    device_id       text not null,
    workout_id      text not null references workouts (id) on delete cascade,
    exercise_id     text not null,
    position        integer not null check (position >= 0),
    rest_s          integer check (rest_s between 0 and 1800),
    superset_group  integer check (superset_group >= 0),
    substituted_for text
  );
  create index workout_exercises_exercise_idx on workout_exercises (exercise_id);

  create table sets (
    id                  text primary key,
    device_id           text not null,
    workout_exercise_id text not null references workout_exercises (id) on delete cascade,
    position            integer not null check (position >= 0),
    kind                text not null default 'normal' check (kind in ('normal', 'drop', 'rest_pause')),
    parent_set_id       text,
    weight_kg           real check (weight_kg >= 0),
    reps                integer check (reps >= 0),
    duration_s          integer check (duration_s >= 0),
    distance_m          real check (distance_m >= 0),
    is_warmup           integer not null default 0 check (is_warmup in (0, 1)),
    to_failure          integer not null default 0 check (to_failure in (0, 1)),
    partial_reps        integer not null default 0 check (partial_reps >= 0),
    rest_after_s        integer check (rest_after_s between 0 and 1800),
    logged_at           text
  );

  create table routines (
    id         text primary key,
    device_id  text not null,
    name       text not null check (length(trim(name)) between 1 and 80),
    position   integer not null default 0,
    archived   integer not null default 0 check (archived in (0, 1)),
    created_at text not null
  );

  create table routine_exercises (
    id             text primary key,
    device_id      text not null,
    routine_id     text not null references routines (id) on delete cascade,
    exercise_id    text not null,
    position       integer not null check (position >= 0),
    superset_group integer check (superset_group >= 0),
    rest_s         integer check (rest_s between 0 and 1800),
    target_sets    integer not null check (target_sets between 1 and 20),
    rep_min        integer not null check (rep_min >= 0),
    rep_max        integer not null check (rep_max >= rep_min),
    set_kind       text not null default 'normal' check (set_kind in ('normal', 'drop', 'rest_pause')),
    rest_after_s   text not null default '[]',
    substitutes    text not null default '[]'
  );
  `,

  // 3 (M3): one exercise shown in the other unit (SPEC 4.16); null is the app's unit
  `
  alter table exercise_notes add column weight_unit text check (weight_unit in ('kg', 'lb'));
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
