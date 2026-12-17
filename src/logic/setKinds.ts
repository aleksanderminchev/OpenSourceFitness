// Drop sets, rest-pause sets and the past-failure counter (SPEC 4.8).
import { notImplemented } from './notImplemented';
import type { LoggedSet } from './types';

/** Suggested drop weights: each one `percent` below the previous, rounded down to the step. */
export function dropWeights(topKg: number, percent: number, stepKg: number, count: number): number[] {
  return notImplemented('dropWeights', '4.8');
}

/** Whether the rest timer runs after this set: not between drops or mini-sets, only after the last. */
export function restAfter(sets: LoggedSet[], index: number): boolean {
  return notImplemented('restAfter', '4.8');
}

/** Seconds left in a rest-pause pause. */
export function pauseRemainingS(startedAt: number, pauseS: number, now: number): number {
  return notImplemented('pauseRemainingS', '4.8');
}

export interface PastFailure {
  drops: number;
  miniSets: number;
  partials: number;
  total: number;
}

/** Reps past failure: drop reps + mini-set reps + partials. */
export function pastFailure(sets: LoggedSet[]): PastFailure {
  return notImplemented('pastFailure', '4.8');
}

export interface ExerciseStats {
  workingSets: number;
  avgReps: number;
  topWeightKg: number;
  bestE1rmKg: number | null;
  volumeKg: number;
}

/** Averages and e1RM from top sets only; volume counts every drop and mini-set; warm-ups left out. */
export function exerciseStats(sets: LoggedSet[]): ExerciseStats {
  return notImplemented('exerciseStats', '4.8');
}
