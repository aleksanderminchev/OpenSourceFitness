-- Rest timer, supersets, settings, and per-session stats for weight estimates.
-- See docs/SPEC.md sections 4.1 to 4.4.

-- -------------------------------------------------------- workout_exercises
-- rest_s:         planned rest after a set of this exercise, in seconds.
--                 null = use user_settings.default_rest_s.
--                 The next workout starts from the last value used for the exercise.
-- superset_group: exercises in one workout with the same number form a superset
--                 and are done in rounds. null = not in a superset.
--                 The app keeps members next to each other and gives them one rest_s.
alter table public.workout_exercises
  add column rest_s         smallint check (rest_s between 0 and 1800),
  add column superset_group smallint check (superset_group >= 0);

create index workout_exercises_superset_idx
  on public.workout_exercises (workout_id, superset_group)
  where superset_group is not null;

-- ------------------------------------------------------------ user_settings
-- One row per user. The app creates it on first sign-in and keeps a copy on the phone.
create table public.user_settings (
  user_id          uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  default_rest_s   smallint not null default 90  check (default_rest_s between 0 and 1800),
  -- Pause between exercises inside one superset round. 0 = go straight on.
  superset_rest_s  smallint not null default 0   check (superset_rest_s between 0 and 600),
  auto_start_rest  boolean  not null default true,
  -- Smallest weight jump; suggested weights are rounded down to it.
  weight_step_kg   numeric(4, 2) not null default 2.5 check (weight_step_kg > 0),
  -- 0 = Sunday ... 6 = Saturday. Used by the history calendar.
  week_starts_on   smallint not null default 1 check (week_starts_on between 0 and 6),
  updated_at       timestamptz not null default now()
);

alter table public.user_settings enable row level security;

create policy "own settings" on public.user_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.user_settings from anon;
grant select, insert, update, delete on public.user_settings to authenticated;

-- ---------------------------------------------------- exercise_session_stats
-- One row per exercise per finished workout, from working (non warm-up) sets.
-- The phone downloads this to show averages and to estimate a starting weight
-- for exercises with no history. security_invoker makes the tables' row level
-- security apply, so each user sees only their own rows.
-- best_e1rm_kg: estimated one-rep max (Epley), only from sets of 1 to 12 reps.
create view public.exercise_session_stats
with (security_invoker = true) as
select
  w.user_id,
  we.exercise_id,
  w.id                                   as workout_id,
  w.started_at,
  count(*)::int                          as working_sets,
  sum(s.reps)::int                       as total_reps,
  round(avg(s.reps), 1)                  as avg_reps,
  round(avg(s.weight_kg), 2)             as avg_weight_kg,
  max(s.weight_kg)                       as top_weight_kg,
  round(max(
    case
      when s.weight_kg > 0 and s.reps = 1            then s.weight_kg
      when s.weight_kg > 0 and s.reps between 2 and 12 then s.weight_kg * (1 + s.reps / 30.0)
    end), 2)                             as best_e1rm_kg,
  round(sum(coalesce(s.weight_kg, 0) * coalesce(s.reps, 0)), 1) as volume_kg,
  sum(s.duration_s)::int                 as total_duration_s,
  sum(s.distance_m)                      as total_distance_m
from public.workouts w
join public.workout_exercises we on we.workout_id = w.id
join public.sets s               on s.workout_exercise_id = we.id
where w.finished_at is not null
  and not s.is_warmup
group by w.user_id, we.exercise_id, w.id, w.started_at;

revoke all on public.exercise_session_stats from anon;
grant select on public.exercise_session_stats to authenticated;
