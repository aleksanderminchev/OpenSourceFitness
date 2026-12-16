-- FitnessTracker v1 schema.
-- Weights are stored in kg, distances in metres, durations in seconds.
-- The app creates the uuids for workouts, workout_exercises and sets, so that
-- re-sending a workout after a dropped connection can never duplicate it.

-- ---------------------------------------------------------------- exercises
-- user_id is null  -> built-in catalogue row (read-only for the app)
-- user_id is set   -> that user's own custom exercise
create table public.exercises (
  id                text primary key default gen_random_uuid()::text,
  user_id           uuid references auth.users (id) on delete cascade default auth.uid(),
  name              text not null check (length(trim(name)) between 1 and 120),
  category          text not null check (category in (
                      'strength', 'stretching', 'plyometrics', 'cardio',
                      'strongman', 'powerlifting', 'olympic weightlifting')),
  tracking_type     text not null default 'weight_reps' check (tracking_type in (
                      'weight_reps', 'reps', 'duration', 'weight_duration', 'distance_duration')),
  equipment         text not null default 'other',
  level             text check (level in ('beginner', 'intermediate', 'expert')),
  force             text check (force in ('push', 'pull', 'static')),
  mechanic          text check (mechanic in ('compound', 'isolation')),
  primary_muscles   text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  instructions      text[] not null default '{}',
  is_archived       boolean not null default false,
  created_at        timestamptz not null default now()
);
create index exercises_user_id_idx on public.exercises (user_id);

-- ----------------------------------------------------------------- workouts
create table public.workouts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  notes       text,
  check (finished_at is null or finished_at >= started_at)
);
create index workouts_user_started_idx on public.workouts (user_id, started_at desc);

-- -------------------------------------------------------- workout_exercises
create table public.workout_exercises (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts (id) on delete cascade,
  -- Checked at commit, so deleting an account can cascade in any order while
  -- deleting a custom exercise that has history is still refused (archive it).
  exercise_id text not null references public.exercises (id) deferrable initially deferred,
  position    smallint not null check (position >= 0),
  notes       text
);
create index workout_exercises_workout_idx  on public.workout_exercises (workout_id, position);
create index workout_exercises_exercise_idx on public.workout_exercises (exercise_id);

-- --------------------------------------------------------------------- sets
create table public.sets (
  id                  uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  position            smallint not null check (position >= 0),
  reps                smallint      check (reps >= 0),
  weight_kg           numeric(6, 2) check (weight_kg >= 0),
  duration_s          integer       check (duration_s >= 0),
  distance_m          numeric(9, 1) check (distance_m >= 0),
  is_warmup           boolean not null default false,
  completed_at        timestamptz not null default now(),
  check (num_nonnulls(reps, duration_s, distance_m) >= 1)
);
create index sets_workout_exercise_idx on public.sets (workout_exercise_id, position);

-- ------------------------------------------------------- row level security
alter table public.exercises         enable row level security;
alter table public.workouts          enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.sets              enable row level security;

create policy "read catalogue and own exercises" on public.exercises
  for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));
create policy "add own exercises" on public.exercises
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "change own exercises" on public.exercises
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "delete own exercises" on public.exercises
  for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "own workouts" on public.workouts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own workout exercises" on public.workout_exercises
  for all to authenticated
  using (exists (
    select 1 from public.workouts w
    where w.id = workout_id and w.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.workouts w
    where w.id = workout_id and w.user_id = (select auth.uid())));

create policy "own sets" on public.sets
  for all to authenticated
  using (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    where we.id = workout_exercise_id and w.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    where we.id = workout_exercise_id and w.user_id = (select auth.uid())));

-- ------------------------------------------------------------------- grants
-- New Supabase projects do not expose tables to the API without these.
-- Signed-out visitors (anon) deliberately get nothing.
revoke all on public.exercises, public.workouts, public.workout_exercises, public.sets from anon;
grant select, insert, update, delete
  on public.exercises, public.workouts, public.workout_exercises, public.sets
  to authenticated;
