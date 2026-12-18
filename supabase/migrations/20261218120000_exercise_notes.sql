-- Your notes per exercise (SPEC 4.5) and the per-exercise unit (SPEC 4.16).
-- Mirrors the device database's exercise_notes (migration 1, weight_unit in migration 3).

create table if not exists public.exercise_notes (
  user_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  exercise_id      text not null references public.exercises (id) on delete cascade,
  pinned_video_url text check (pinned_video_url ~ '^https://(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/)|youtu\.be/)[A-Za-z0-9_-]{11}'),
  feel_where       text,
  feel_cues        text,
  feel_mistake     text,
  note             text check (length(note) <= 2000),
  -- One exercise shown in the other unit, such as lb dumbbells in a kg gym. Null: the app's unit.
  weight_unit      text check (weight_unit in ('kg', 'lb')),
  updated_at       timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

alter table public.exercise_notes enable row level security;

create policy "own exercise notes" on public.exercise_notes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.exercise_notes from anon;
grant select, insert, update, delete on public.exercise_notes to authenticated;
