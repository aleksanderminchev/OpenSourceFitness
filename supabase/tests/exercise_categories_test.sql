-- Run with: supabase test db   (needs the local stack: supabase start)
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- Every built-in exercise is categorised --------------------------------------
select is((select count(*) from public.exercises where user_id is null and pattern is null)::int, 0,
  'every built-in exercise has a movement pattern');
select is((select count(*) from public.exercises where user_id is null and body_part = 'other')::int, 0,
  'every built-in exercise has a body part');

-- Body part, pattern and resistance --------------------------------------------
select results_eq(
  $$select body_part, pattern, resistance from public.exercises where id = 'Barbell_Bench_Press_-_Medium_Grip'$$,
  $$values ('chest'::text, 'horizontal_push'::text, 'barbell'::text)$$,
  'bench press: chest, horizontal push, barbell');
select is((select resistance from public.exercises where id = 'Smith_Machine_Bench_Press'), 'smith',
  'Smith machine exercises are their own kind of resistance');
select is((select pattern from public.exercises where id = 'Trap_Bar_Deadlift'),
          (select pattern from public.exercises where id = 'Barbell_Deadlift'),
  'deadlift variants share the hinge pattern although their main muscles differ');
select is((select body_part from public.exercises where id = 'Snatch'), 'full body', 'Olympic lifts are full body');
select is((select body_part from public.exercises where id = 'Running_Treadmill'), 'cardio', 'cardio is its own group');
select is((select pattern from public.exercises where id = 'Close-Grip_Barbell_Bench_Press'), 'horizontal_push',
  'close-grip bench is a press, not a grip exercise');
select is((select pattern from public.exercises where id = 'Upright_Barbell_Row'), 'shoulder_raise',
  'an upright row is a shoulder raise, not a row');

-- Corrections ----------------------------------------------------------------------
select is((select mechanic from public.exercises where id = 'Incline_Dumbbell_Flyes'), 'isolation', 'flyes are isolation');
select is((select force from public.exercises where id = 'Good_Morning'), 'pull', 'good mornings pull, like deadlifts');
select is((select force from public.exercises where id = 'Butterfly'), 'push', 'a pec deck pushes');
select is((select equipment from public.exercises where id = 'Close-Grip_EZ_Bar_Curl'), 'e-z curl bar', 'EZ bar curl uses the EZ bar');
select is((select tracking_type from public.exercises where id = 'Shoulder_Stretch'), 'duration', 'static stretches are timed');

-- Custom exercises ---------------------------------------------------------------
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'a@test.local');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

insert into public.exercises (id, name, category, equipment, primary_muscles, pattern)
values ('custom-kelso', 'Kelso Shrug', 'strength', 'dumbbell', array['traps'], 'shrug');
select results_eq(
  $$select body_part, resistance from public.exercises where id = 'custom-kelso'$$,
  $$values ('back'::text, 'dumbbell'::text)$$,
  'a custom exercise gets its body part and resistance worked out');
select lives_ok(
  $$insert into public.exercises (id, name, category, primary_muscles) values ('custom-nopattern', 'Mystery', 'strength', array['chest'])$$,
  'a custom exercise may leave the pattern empty');
select throws_ok(
  $$insert into public.exercises (id, name, category, primary_muscles, pattern) values ('custom-bad', 'Bad', 'strength', array['chest'], 'sideways')$$,
  '23514', null, 'an unknown pattern is refused');
update public.exercises set pattern = 'other' where id = 'Barbell_Deadlift';
select is((select pattern from public.exercises where id = 'Barbell_Deadlift'), 'hinge',
  'built-in exercises still cannot be changed from the app');

select * from finish();
rollback;
