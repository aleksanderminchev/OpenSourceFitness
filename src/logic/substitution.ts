// Substitute an exercise (SPEC 4.11).
import { notImplemented } from './notImplemented';
import type { Exercise } from './types';
import type { Workout } from './workout';

export type OfferSection = 'plan' | 'used' | 'sameKind' | 'otherKind';

export interface Offers {
  sections: { key: OfferSection; exercises: Exercise[] }[];
}

/** The offers in order: the plan's substitutes, your past swaps, same movement and kind, other equipment. Empty sections are left out. */
export function substituteOffers(input: {
  target: Exercise;
  planSubstitutes: string[];
  pastSwaps: { exerciseId: string; count: number }[];
  exercises: Exercise[];
}): Offers {
  return notImplemented('substituteOffers', '4.11');
}

/** Swap in this workout only: logged sets stay with the old exercise; the rest move to the new one. */
export function swapInWorkout(workout: Workout, workoutExerciseId: string, newExerciseId: string, newId: string): Workout {
  return notImplemented('swapInWorkout', '4.11');
}

export interface ProgramDayExercise {
  exerciseId: string;
  substitutes: string[];
}

export interface ProgramWeekDay {
  week: number;
  label: string;
  exercises: ProgramDayExercise[];
}

/** Swap from now on: every remaining week from `fromWeek` on; the old exercise becomes the first substitute. */
export function swapFromNowOn(
  days: ProgramWeekDay[],
  fromWeek: number,
  dayLabel: string,
  oldExerciseId: string,
  newExerciseId: string,
): ProgramWeekDay[] {
  return notImplemented('swapFromNowOn', '4.11');
}

/** Choice slot ("Squat (your choice)"): the remembered answer, else the first option. */
export function choiceDefault(options: string[], remembered: string | null): string {
  return notImplemented('choiceDefault', '4.11');
}
