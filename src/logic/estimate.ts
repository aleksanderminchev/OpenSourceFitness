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
  if (!(weightKg > 0) || reps < 1 || reps > 12) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  const union = new Set([...A, ...B]).size;
  if (!union) return 0;
  let shared = 0;
  for (const x of A) if (B.has(x)) shared++;
  return shared / union;
}

/**
 * Similarity score between two exercises (SPEC 4.3 step 1): main muscles up to 3, other muscles up to 1,
 * same mechanic 1, same movement pattern 2, same kind of resistance 1. 0 when they cannot be compared:
 * they push or pull differently, or share no main muscle.
 */
export function similarity(a: Exercise, b: Exercise): number {
  if ((a.force ?? null) !== (b.force ?? null)) return 0;
  if (!a.primaryMuscles.some((m) => b.primaryMuscles.includes(m))) return 0;
  return (
    3 * jaccard(a.primaryMuscles, b.primaryMuscles) +
    jaccard(a.secondaryMuscles, b.secondaryMuscles) +
    (a.mechanic && a.mechanic === b.mechanic ? 1 : 0) +
    (a.pattern && a.pattern === b.pattern ? 2 : 0) +
    (a.resistance === b.resistance ? 1 : 0)
  );
}

export function suggestWeight(
  target: Exercise,
  history: SessionStat[],
  exercises: Exercise[],
  options: { weightStepKg: number; personalRatios?: PersonalRatio[] },
): Suggestion | null {
  return notImplemented('suggestWeight', '4.3');
}
