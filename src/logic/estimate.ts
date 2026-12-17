// Averages and suggested starting weight (SPEC 4.3).
import { notImplemented } from './notImplemented';
import type { Exercise, Resistance, SessionStat } from './types';

/** Starting factors per kind of resistance; your own ratios replace them (SPEC 4.3 step 3). */
export const STARTING_FACTORS: Partial<Record<Resistance, number>> = {
  barbell: 1.0,
  smith: 1.0,
  machine: 1.2,
  cable: 0.7,
  dumbbell: 0.4,
};

/** Your own ratio between two kinds, e.g. { from: 'barbell', to: 'machine', ratio: 1.1 }. */
export interface PersonalRatio {
  from: Resistance;
  to: Resistance;
  ratio: number;
}

export interface Suggestion {
  weightKg: number;
  reps: number;
  quality: 'rough' | 'good';
  /** The similar exercises it came from, best first. */
  sources: { exerciseId: string; date: string }[];
  usedStartingGuess: boolean;
}

/** Estimated one-rep max, Epley: weight × (1 + reps ÷ 30), from sets of 1 to 12 reps; null outside that. */
export function e1rm(weightKg: number, reps: number): number | null {
  return notImplemented('e1rm', '4.3');
}

/** Similarity score between two exercises (0 when they cannot be compared). */
export function similarity(a: Exercise, b: Exercise): number {
  return notImplemented('similarity', '4.3');
}

export function suggestWeight(
  target: Exercise,
  history: SessionStat[],
  exercises: Exercise[],
  options: { weightStepKg: number; personalRatios?: PersonalRatio[] },
): Suggestion | null {
  return notImplemented('suggestWeight', '4.3');
}
