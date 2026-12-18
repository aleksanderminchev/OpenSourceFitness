-- Run with: supabase test db   (needs the local stack: supabase start)
-- Your notes per exercise, with the per-exercise unit (SPEC 4.5, 4.16).
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');

insert into public.exercise_notes (user_id, exercise_id, weight_unit) values
  ('22222222-2222-2222-2222-222222222222', 'Dumbbell_Bench_Press', 'lb');

select has_column('public', 'exercise_notes', 'weight_unit', 'exercise_notes has weight_unit');
select throws_ok(
  $$insert into public.exercise_notes (user_id, exercise_id, weight_unit)
    values ('11111111-1111-1111-1111-111111111111', 'Leg_Press', 'stone')$$,
  '23514', null, 'a unit other than kg or lb is refused');
select throws_ok(
  $$insert into public.exercise_notes (user_id, exercise_id) values ('11111111-1111-1111-1111-111111111111', 'No_Such_Exercise')$$,
  '23503', null, 'a note needs a real exercise');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$insert into public.exercise_notes (exercise_id, weight_unit, note) values ('Dumbbell_Bench_Press', 'lb', 'Gym has lb dumbbells')$$,
  'user A saves a note, user_id filled in automatically');
select is((select weight_unit from public.exercise_notes), 'lb', 'user A reads only own note: lb');
select is((select count(*)::int from public.exercise_notes), 1, 'user B''s note is not visible');
select lives_ok(
  $$update public.exercise_notes set weight_unit = null where exercise_id = 'Dumbbell_Bench_Press'$$,
  'null means the app''s unit');
select throws_ok(
  $$insert into public.exercise_notes (user_id, exercise_id) values ('22222222-2222-2222-2222-222222222222', 'Leg_Press')$$,
  '42501', null, 'user A cannot write a note for user B');

reset role;
select is((select weight_unit from public.exercise_notes where user_id = '22222222-2222-2222-2222-222222222222'), 'lb',
  'user B''s note is untouched');

set local role anon;
select throws_ok($$select * from public.exercise_notes$$, '42501', null, 'signed-out visitors read nothing');

select * from finish();
rollback;
