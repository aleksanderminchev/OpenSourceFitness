// The active workout and saved workouts as plain data (SPEC 4.2, 4.7, 4.9).
import { notImplemented } from './notImplemented';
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
  return notImplemented('supersetLabels', '4.2');
}

/** The order sets are done in, going round each superset (SPEC 4.2). */
export function roundOrder(workout: Workout): RoundStep[] {
  return notImplemented('roundOrder', '4.2');
}

/** Link exercises into a superset; they move next to the first of them. */
export function linkSuperset(workout: Workout, workoutExerciseIds: string[]): Workout {
  return notImplemented('linkSuperset', '4.2');
}

export function unlinkSuperset(workout: Workout, group: number): Workout {
  return notImplemented('unlinkSuperset', '4.2');
}

/** A new workout from a past one: same exercises, order, supersets and rest; nothing logged. */
export function repeatWorkout(past: Workout, newId: string, now: string): Workout {
  return notImplemented('repeatWorkout', '4.2');
}

/**
 * Move a card (and its whole superset) so that it, or its superset's first card, ends up at `toIndex`
 * in the new order (clamped to the ends). Never changes the input, so Undo keeps the old value.
 */
export function moveCard(workout: Workout, workoutExerciseId: string, toIndex: number): Workout {
  return notImplemented('moveCard', '4.9');
}

export function moveUp(workout: Workout, workoutExerciseId: string): Workout {
  return notImplemented('moveUp', '4.9');
}

export function moveDown(workout: Workout, workoutExerciseId: string): Workout {
  return notImplemented('moveDown', '4.9');
}

/** Dropped onto a superset's bracket: joins that group. */
export function joinSuperset(workout: Workout, workoutExerciseId: string, group: number): Workout {
  return notImplemented('joinSuperset', '4.9');
}

/** Dragged out of a superset: leaves its group. */
export function leaveSuperset(workout: Workout, workoutExerciseId: string): Workout {
  return notImplemented('leaveSuperset', '4.9');
}

/** Start a workout from a saved one, pre-filled from last time (SPEC 4.7). */
export function startFromRoutine(
  routine: Routine,
  lastTime: Record<string, PlannedSet[]>,
  ids: { workoutId: string; now: string; newId: () => string },
): Workout {
  return notImplemented('startFromRoutine', '4.7');
}

/** What the workout changed compared with its saved workout; empty means no Update question. */
export function changesFromRoutine(workout: Workout, routine: Routine): string[] {
  return notImplemented('changesFromRoutine', '4.7');
}

/** Update the saved workout with the workout's exercises, order, supersets and rest. */
export function updateRoutineFrom(routine: Routine, workout: Workout): Routine {
  return notImplemented('updateRoutineFrom', '4.7');
}

export function archiveRoutine(routines: Routine[], id: string): Routine[] {
  return notImplemented('archiveRoutine', '4.7');
}

export function restoreRoutine(routines: Routine[], id: string): Routine[] {
  return notImplemented('restoreRoutine', '4.7');
}

/** When a saved workout was last finished, or null. */
export function lastDone(routineId: string, workouts: Workout[]): string | null {
  return notImplemented('lastDone', '4.7');
}
