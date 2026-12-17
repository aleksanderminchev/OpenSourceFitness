-- Run with: supabase test db   (needs the local stack: supabase start)
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- Two users -------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');

-- User A: a finished bench workout and an unfinished one --------------------
insert into public.workouts (id, user_id, started_at, finished_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   '2026-12-01 18:00+00', '2026-12-01 19:00+00'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   '2026-12-03 18:00+00', null);

insert into public.workout_exercises (id, workout_id, exercise_id, position, rest_s, superset_group) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001',
   'Barbell_Bench_Press_-_Medium_Grip', 0, 120, 1),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001',
   'Bent_Over_Barbell_Row', 1, 120, 1),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002',
   'Barbell_Bench_Press_-_Medium_Grip', 0, null, null);

insert into public.sets (workout_exercise_id, position, reps, weight_kg, is_warmup) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 0, 10,  60, true),   -- warm-up: ignored
  ('bbbbbbbb-0000-0000-0000-000000000001', 1,  8, 100, false),
  ('bbbbbbbb-0000-0000-0000-000000000001', 2,  6, 100, false),
  ('bbbbbbbb-0000-0000-0000-000000000001', 3, 15,  80, false),  -- too many reps for e1RM
  ('bbbbbbbb-0000-0000-0000-000000000002', 0, 10,  70, false),
  ('bbbbbbbb-0000-0000-0000-000000000003', 0,  5, 200, false);  -- unfinished workout: ignored

-- Checks on the new columns ----------------------------------------------------
select throws_ok(
  $$update public.workout_exercises set rest_s = -1
    where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  '23514', null, 'negative rest is refused');
select throws_ok(
  $$update public.workout_exercises set rest_s = 1801
    where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  '23514', null, 'rest over 30 minutes is refused');

-- As user A ----------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$insert into public.user_settings (default_rest_s) values (150)$$,
  'user A creates own settings, user_id filled in automatically');
select is(
  (select default_rest_s from public.user_settings), 150::smallint,
  'user A reads own settings');
select is(
  (select week_starts_on from public.user_settings), 1::smallint,
  'week starts on Monday by default');
select throws_ok(
  $$insert into public.user_settings (user_id) values ('22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'user A cannot create settings for user B');

select is(
  (select count(*) from public.exercise_session_stats), 2::bigint,
  'stats: one row per exercise per finished workout');

select results_eq(
  $$select working_sets, total_reps, avg_reps, avg_weight_kg, top_weight_kg, best_e1rm_kg, volume_kg
    from public.exercise_session_stats
    where exercise_id = 'Barbell_Bench_Press_-_Medium_Grip'$$,
  $$values (3, 29, 9.7::numeric, 93.33::numeric, 100.00::numeric(6,2), 126.67::numeric, 2600.0::numeric)$$,
  'stats: warm-ups excluded, e1RM only from 1-12 reps, unfinished workout ignored');

select is(
  (select superset_group from public.workout_exercises
   where id = 'bbbbbbbb-0000-0000-0000-000000000002'), 1::smallint,
  'superset group is stored');

-- As user B ----------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is(
  (select count(*) from public.user_settings), 0::bigint,
  'user B cannot see user A''s settings');
select is(
  (select count(*) from public.exercise_session_stats), 0::bigint,
  'user B cannot see user A''s stats');
select is_empty(
  $$update public.user_settings set default_rest_s = 10 returning 1$$,
  'user B cannot change user A''s settings');

-- Signed out ---------------------------------------------------------------------
reset role;
set local role anon;
select throws_ok(
  $$select * from public.user_settings$$, '42501', null, 'signed out: settings refused');
select throws_ok(
  $$select * from public.exercise_session_stats$$, '42501', null, 'signed out: stats refused');

-- Deleting an account ------------------------------------------------------------
reset role;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*) from public.user_settings
   where user_id = '11111111-1111-1111-1111-111111111111'), 0::bigint,
  'deleting user A removes their settings');
select is(
  (select count(*) from public.workout_exercises
   where id = 'bbbbbbbb-0000-0000-0000-000000000001'), 0::bigint,
  'deleting user A removes their workouts');

select * from finish();
rollback;
