// Small made-up workouts for tests.
import type { PlannedSet, Routine, Workout, WorkoutExercise } from './workout';

export function sets(prefix: string, n: number, weightKg = 50, reps = 10): PlannedSet[] {
  return Array.from({ length: n }, (_, i) => ({ id: `${prefix}-s${i + 1}`, kind: 'normal', weightKg, reps }));
}

export function card(id: string, exerciseId: string, n: number, supersetGroup: number | null = null): WorkoutExercise {
  return { id, exerciseId, supersetGroup, restS: 120, sets: sets(id, n) };
}

/** Bench and row as superset A, then lateral raise, then pushdown. */
export function pushPull(): Workout {
  return {
    id: 'w1',
    startedAt: '2026-12-15T18:00:00Z',
    exercises: [
      card('e1', 'Barbell_Bench_Press_-_Medium_Grip', 3, 1),
      card('e2', 'Bent_Over_Barbell_Row', 3, 1),
      card('e3', 'Side_Lateral_Raise', 3),
      card('e4', 'Triceps_Pushdown', 3),
    ],
  };
}

export function upperA(): Routine {
  return {
    id: 'r1',
    name: 'Upper A',
    exercises: [
      { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', supersetGroup: 1, restS: 150, targetSets: 3, repMin: 6, repMax: 8, setKind: 'normal' },
      { exerciseId: 'Bent_Over_Barbell_Row', supersetGroup: 1, restS: 150, targetSets: 3, repMin: 8, repMax: 10, setKind: 'normal' },
      { exerciseId: 'Side_Lateral_Raise', supersetGroup: null, restS: 60, targetSets: 2, repMin: 12, repMax: 15, setKind: 'drop' },
    ],
  };
}
