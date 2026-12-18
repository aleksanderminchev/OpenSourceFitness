// Substitute an exercise (SPEC 4.11).
import { alternatives } from './alternatives';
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
  const { target, exercises } = input;
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const seen = new Set<string>([target.id]);
  const take = (ids: string[]) =>
    ids.map((id) => byId.get(id)).filter((e): e is Exercise => !!e && !e.archived && !seen.has(e.id) && (seen.add(e.id), true));
  const plan = take(input.planSubstitutes);
  const used = take([...input.pastSwaps].sort((a, b) => b.count - a.count).map((s) => s.exerciseId));
  const alts = alternatives(target, exercises);
  const sameKind = take(alts.sameKind.map((e) => e.id));
  const otherKind = take(alts.otherKind.map((e) => e.id));
  const sections: Offers['sections'] = [
    { key: 'plan', exercises: plan },
    { key: 'used', exercises: used },
    { key: 'sameKind', exercises: sameKind },
    { key: 'otherKind', exercises: otherKind },
  ];
  return { sections: sections.filter((x) => x.exercises.length > 0) };
}

/** Swap in this workout only: logged sets stay with the old exercise; the rest move to the new one. */
export function swapInWorkout(workout: Workout, workoutExerciseId: string, newExerciseId: string, newId: string): Workout {
  const i = workout.exercises.findIndex((e) => e.id === workoutExerciseId);
  if (i < 0) return workout;
  const old = workout.exercises[i];
  const logged = old.sets.filter((s) => s.logged);
  const rest = old.sets.filter((s) => !s.logged);
  const replacement = { ...old, id: newId, exerciseId: newExerciseId, substitutedFor: old.exerciseId, sets: rest };
  const list = [...workout.exercises];
  if (logged.length) list.splice(i, 1, { ...old, sets: logged }, replacement);
  else list.splice(i, 1, replacement);
  return { ...workout, exercises: list };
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
  return days.map((d) =>
    d.week < fromWeek || d.label !== dayLabel
      ? d
      : {
          ...d,
          exercises: d.exercises.map((e) =>
            e.exerciseId !== oldExerciseId
              ? e
              : { exerciseId: newExerciseId, substitutes: [oldExerciseId, ...e.substitutes.filter((x) => x !== oldExerciseId && x !== newExerciseId)] },
          ),
        },
  );
}

/** Choice slot ("Squat (your choice)"): the remembered answer, else the first option. */
export function choiceDefault(options: string[], remembered: string | null): string {
  return remembered && options.includes(remembered) ? remembered : options[0];
}
