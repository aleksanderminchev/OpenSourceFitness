// The active workout and saved workouts as plain data (SPEC 4.2, 4.7, 4.9).
import type { SetKind } from './types';

export interface PlannedSet {
  id: string;
  kind: SetKind;
  weightKg: number | null;
  reps: number | null;
  isWarmup?: boolean;
  /** Planned rest after this set when it differs from the exercise's (SPEC 4.1). */
  restAfterS?: number | null;
  logged?: boolean;
  loggedAt?: string;
  /** Drops and mini-sets point at their top set (SPEC 4.8). */
  parentSetId?: string | null;
  toFailure?: boolean;
  /** Partial or forced reps past failure, from the +1 rep counter. */
  partialReps?: number;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  supersetGroup: number | null;
  restS: number | null;
  sets: PlannedSet[];
  /** The exercise this one replaced (SPEC 4.11). */
  substitutedFor?: string | null;
}

export interface Workout {
  id: string;
  routineId?: string | null;
  name?: string;
  startedAt: string;
  finishedAt?: string | null;
  exercises: WorkoutExercise[];
}

export interface RoutineExercise {
  exerciseId: string;
  supersetGroup: number | null;
  restS: number | null;
  targetSets: number;
  repMin: number;
  repMax: number;
  setKind: SetKind;
  restAfterS?: number[];
  substitutes?: string[];
}

export interface Routine {
  id: string;
  name: string;
  exercises: RoutineExercise[];
  archived?: boolean;
}

/** One step of a superset round: which exercise and set, and whether the rest timer runs after it. */
export interface RoundStep {
  workoutExerciseId: string;
  setIndex: number;
  restAfter: boolean;
}

/** Superset labels: A1, A2 for the first group, B1, B2 for the next (SPEC 4.2). */
export function supersetLabels(workout: Workout): Record<string, string> {
  const letters: Record<number, string> = {};
  const count: Record<number, number> = {};
  const out: Record<string, string> = {};
  for (const e of workout.exercises) {
    if (e.supersetGroup === null) continue;
    letters[e.supersetGroup] ??= String.fromCharCode(65 + Object.keys(letters).length);
    count[e.supersetGroup] = (count[e.supersetGroup] ?? 0) + 1;
    out[e.id] = `${letters[e.supersetGroup]}${count[e.supersetGroup]}`;
  }
  return out;
}

/** The order sets are done in, going round each superset (SPEC 4.2). */
export function roundOrder(workout: Workout): RoundStep[] {
  const steps: RoundStep[] = [];
  for (const block of blocks(workout.exercises)) {
    const rounds = Math.max(...block.map((e) => e.sets.length));
    for (let r = 0; r < rounds; r++) {
      const members = block.filter((e) => e.sets.length > r);
      members.forEach((e, i) => steps.push({ workoutExerciseId: e.id, setIndex: r, restAfter: i === members.length - 1 }));
    }
  }
  return steps;
}

/** The first set not yet logged, going round supersets: what the ring and the full rest view point at. */
export function nextUp(workout: Workout): { workoutExerciseId: string; setIndex: number } | null {
  const step = roundOrder(workout).find((st) => !workout.exercises.find((e) => e.id === st.workoutExerciseId)?.sets[st.setIndex]?.logged);
  return step ? { workoutExerciseId: step.workoutExerciseId, setIndex: step.setIndex } : null;
}

/** Link exercises into a superset; they move next to the first of them. */
export function linkSuperset(workout: Workout, workoutExerciseIds: string[]): Workout {
  const group = Math.max(0, ...workout.exercises.map((e) => e.supersetGroup ?? 0)) + 1;
  const chosen = workout.exercises.filter((e) => workoutExerciseIds.includes(e.id)).map((e) => ({ ...e, supersetGroup: group }));
  const firstAt = workout.exercises.findIndex((e) => workoutExerciseIds.includes(e.id));
  const rest = workout.exercises.filter((e) => !workoutExerciseIds.includes(e.id));
  const before = workout.exercises.slice(0, firstAt).filter((e) => !workoutExerciseIds.includes(e.id)).length;
  return { ...workout, exercises: [...rest.slice(0, before), ...chosen, ...rest.slice(before)] };
}

export function unlinkSuperset(workout: Workout, group: number): Workout {
  return { ...workout, exercises: workout.exercises.map((e) => (e.supersetGroup === group ? { ...e, supersetGroup: null } : e)) };
}

/** A new workout from a past one: same exercises, order, supersets and rest; nothing logged. */
export function repeatWorkout(past: Workout, newId: string, now: string): Workout {
  return {
    id: newId,
    routineId: past.routineId ?? null,
    name: past.name,
    startedAt: now,
    finishedAt: null,
    exercises: past.exercises.map((e, i) => ({
      ...e,
      id: `${newId}-e${i}`,
      substitutedFor: null,
      sets: e.sets.map((s, j) => ({ ...s, id: `${newId}-e${i}-s${j}`, logged: false, loggedAt: undefined })),
    })),
  };
}

/**
 * Move a card (and its whole superset) so that it, or its superset's first card, ends up at `toIndex`
 * in the new order (clamped to the ends). Never changes the input, so Undo keeps the old value.
 */
export function moveCard(workout: Workout, workoutExerciseId: string, toIndex: number): Workout {
  const list = workout.exercises;
  const block = blockOf(list, workoutExerciseId);
  const rest = list.filter((e) => !block.includes(e));
  const at = Math.max(0, Math.min(toIndex, rest.length));
  return { ...workout, exercises: [...rest.slice(0, at), ...block, ...rest.slice(at)] };
}

export function moveUp(workout: Workout, workoutExerciseId: string): Workout {
  const bs = blocks(workout.exercises);
  const i = bs.findIndex((b) => b.some((e) => e.id === workoutExerciseId));
  if (i <= 0) return workout;
  [bs[i - 1], bs[i]] = [bs[i], bs[i - 1]];
  return { ...workout, exercises: bs.flat() };
}

export function moveDown(workout: Workout, workoutExerciseId: string): Workout {
  const bs = blocks(workout.exercises);
  const i = bs.findIndex((b) => b.some((e) => e.id === workoutExerciseId));
  if (i < 0 || i === bs.length - 1) return workout;
  [bs[i], bs[i + 1]] = [bs[i + 1], bs[i]];
  return { ...workout, exercises: bs.flat() };
}

/** The saved-workout editor's drag (SPEC 4.7, 4.9): exercise `from` lands at position `to` among the others. */
export function moveRoutineExercise(r: Routine, from: number, to: number): Routine {
  const moved = r.exercises[from];
  if (!moved) return r;
  const rest = r.exercises.filter((_, i) => i !== from);
  const at = Math.max(0, Math.min(to, rest.length));
  return { ...r, exercises: [...rest.slice(0, at), moved, ...rest.slice(at)] };
}

export const IDLE_LIMIT_MS = 4 * 3_600_000;

/**
 * A running workout with no activity for 4 hours ends by itself (SPEC 4.9). Activity is starting it, logging a set
 * or `lastEditAt`, the last change saved. It finishes at its last activity, or is discarded when nothing was logged.
 */
export function idleEnd(w: Workout, lastEditAt: string | null, nowMs: number): { finishAt: string } | { discard: true } | null {
  const loggedAts = w.exercises.flatMap((e) => e.sets.flatMap((s) => (s.logged && s.loggedAt ? [s.loggedAt] : [])));
  const last = [w.startedAt, lastEditAt, ...loggedAts].reduce<string>((a, b) => (b && Date.parse(b) > Date.parse(a) ? b : a), w.startedAt);
  if (nowMs - Date.parse(last) <= IDLE_LIMIT_MS) return null;
  return loggedAts.length ? { finishAt: last } : { discard: true };
}

/** Dropped onto a superset's bracket: joins that group. */
export function joinSuperset(workout: Workout, workoutExerciseId: string, group: number): Workout {
  const card = workout.exercises.find((e) => e.id === workoutExerciseId);
  if (!card) return workout;
  const rest = workout.exercises.filter((e) => e.id !== workoutExerciseId);
  const lastOfGroup = rest.map((e) => e.supersetGroup).lastIndexOf(group);
  const at = lastOfGroup < 0 ? rest.length : lastOfGroup + 1;
  return { ...workout, exercises: [...rest.slice(0, at), { ...card, supersetGroup: group }, ...rest.slice(at)] };
}

/** Dragged out of a superset: leaves its group. */
export function leaveSuperset(workout: Workout, workoutExerciseId: string): Workout {
  const card = workout.exercises.find((e) => e.id === workoutExerciseId);
  if (!card || card.supersetGroup === null) return workout;
  const rest = workout.exercises.filter((e) => e.id !== workoutExerciseId);
  const after = rest.map((e) => e.supersetGroup).lastIndexOf(card.supersetGroup) + 1;
  return { ...workout, exercises: [...rest.slice(0, after), { ...card, supersetGroup: null }, ...rest.slice(after)] };
}

/** Start a workout from a saved one, pre-filled from last time (SPEC 4.7). */
export function startFromRoutine(
  routine: Routine,
  lastTime: Record<string, PlannedSet[]>,
  ids: { workoutId: string; now: string; newId: () => string },
): Workout {
  return {
    id: ids.workoutId,
    routineId: routine.id,
    name: routine.name,
    startedAt: ids.now,
    finishedAt: null,
    exercises: routine.exercises.map((re) => {
      const last = lastTime[re.exerciseId] ?? [];
      return {
        id: ids.newId(),
        exerciseId: re.exerciseId,
        supersetGroup: re.supersetGroup,
        restS: re.restS,
        sets: Array.from({ length: re.targetSets }, (_, i) => ({
          id: ids.newId(),
          kind: re.setKind,
          weightKg: last[i]?.weightKg ?? null,
          reps: last[i]?.reps ?? null,
          restAfterS: re.restAfterS?.[i] ?? null,
        })),
      };
    }),
  };
}

/** What the workout changed compared with its saved workout; empty means no Update question. */
export function changesFromRoutine(workout: Workout, routine: Routine): string[] {
  const changes: string[] = [];
  const now = workout.exercises.map((e) => e.exerciseId).join('|');
  const was = routine.exercises.map((e) => e.exerciseId).join('|');
  if (now !== was) changes.push('exercises or order');
  workout.exercises.forEach((e, i) => {
    const r = routine.exercises[i];
    if (!r || r.exerciseId !== e.exerciseId) return;
    if (r.supersetGroup !== e.supersetGroup) changes.push(`superset of ${e.exerciseId}`);
    if (r.restS !== e.restS) changes.push(`rest of ${e.exerciseId}`);
    if (r.targetSets !== e.sets.filter((s) => !s.isWarmup).length) changes.push(`sets of ${e.exerciseId}`);
  });
  return changes;
}

/** Update the saved workout with the workout's exercises, order, supersets and rest. */
export function updateRoutineFrom(routine: Routine, workout: Workout): Routine {
  return {
    ...routine,
    exercises: workout.exercises.map((e) => {
      const old = routine.exercises.find((r) => r.exerciseId === e.exerciseId);
      return {
        exerciseId: e.exerciseId,
        supersetGroup: e.supersetGroup,
        restS: e.restS,
        targetSets: e.sets.filter((s) => !s.isWarmup).length,
        repMin: old?.repMin ?? 8,
        repMax: old?.repMax ?? 12,
        setKind: old?.setKind ?? 'normal',
        restAfterS: old?.restAfterS,
        substitutes: old?.substitutes,
      };
    }),
  };
}

/** Save as workout (SPEC 4.7): a new saved workout from a finished or active one. Warm-ups are left out of the target sets. */
export function routineFromWorkout(workout: Workout, ids: { id: string; name: string }): Routine {
  return {
    id: ids.id,
    name: ids.name,
    exercises: workout.exercises.map((e) => {
      const top = e.sets.filter((s) => s.kind === 'normal' && !s.isWarmup);
      const reps = top.flatMap((s) => (s.reps != null ? [s.reps] : []));
      const gaps = top.map((s) => s.restAfterS ?? e.restS ?? null);
      const kind = e.sets.find((s) => s.kind !== 'normal')?.kind ?? 'normal';
      return {
        exerciseId: e.exerciseId,
        supersetGroup: e.supersetGroup,
        restS: e.restS,
        targetSets: Math.max(1, top.length),
        repMin: reps.length ? Math.min(...reps) : 8,
        repMax: reps.length ? Math.max(...reps) : 12,
        setKind: kind,
        restAfterS: top.some((s) => s.restAfterS != null) ? gaps.map((g) => g ?? 90) : undefined,
      };
    }),
  };
}

export function archiveRoutine(routines: Routine[], id: string): Routine[] {
  return routines.map((r) => (r.id === id ? { ...r, archived: true } : r));
}

export function restoreRoutine(routines: Routine[], id: string): Routine[] {
  return routines.map((r) => (r.id === id ? { ...r, archived: false } : r));
}

/** When a saved workout was last finished, or null. */
export function lastDone(routineId: string, workouts: Workout[]): string | null {
  const done = workouts.filter((w) => w.routineId === routineId && w.finishedAt).flatMap((w) => (w.finishedAt ? [w.finishedAt] : [])).sort();
  return done.at(-1) ?? null;
}

/** Consecutive cards of one superset form a block; every other card is a block of its own. */
function blocks(list: WorkoutExercise[]): WorkoutExercise[][] {
  const out: WorkoutExercise[][] = [];
  for (const e of list) {
    const last = out.at(-1);
    if (last && e.supersetGroup !== null && last[0].supersetGroup === e.supersetGroup) last.push(e);
    else out.push([e]);
  }
  return out;
}

function blockOf(list: WorkoutExercise[], id: string): WorkoutExercise[] {
  return blocks(list).find((b) => b.some((e) => e.id === id)) ?? [];
}
