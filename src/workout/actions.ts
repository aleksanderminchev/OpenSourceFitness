// What you do in the active workout, as pure functions on the workout (SPEC 4.1, 4.2, 4.8). The provider saves after each.
import { dropWeights, restAfter as chainRestAfter } from '@/logic/setKinds';
import { restForGap } from '@/logic/timers';
import { roundOrder, type PlannedSet, type Routine, type Workout, type WorkoutExercise } from '@/logic/workout';

export interface RestSettings {
  defaultRestS: number;
  warmupRestS: number;
  supersetPauseS: number;
  dropPercent: number;
  stepKg: number;
}

const mapCard = (w: Workout, id: string, f: (e: WorkoutExercise) => WorkoutExercise): Workout => ({
  ...w,
  exercises: w.exercises.map((e) => (e.id === id ? f(e) : e)),
});
const mapSet = (w: Workout, cardId: string, setId: string, f: (s: PlannedSet) => PlannedSet) =>
  mapCard(w, cardId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? f(s) : s)) }));

/** Adds an exercise at the end: one row per set last time (3 when new), pre-filled with last time's numbers. */
export function addExercise(w: Workout, exerciseId: string, lastTime: PlannedSet[], newId: () => string): Workout {
  const top = lastTime.filter((s) => s.kind === 'normal');
  const rows = top.length ? top : [null, null, null];
  return {
    ...w,
    exercises: [
      ...w.exercises,
      {
        id: newId(),
        exerciseId,
        supersetGroup: null,
        restS: null,
        sets: rows.map((s) => ({ id: newId(), kind: 'normal' as const, weightKg: s?.weightKg ?? null, reps: s?.reps ?? null, isWarmup: s?.isWarmup, restAfterS: s?.restAfterS ?? null })),
      },
    ],
  };
}

export const removeExercise = (w: Workout, cardId: string): Workout => ({ ...w, exercises: w.exercises.filter((e) => e.id !== cardId) });

/** A new set copying the last top set's planned numbers. */
export function addSet(w: Workout, cardId: string, newId: () => string): Workout {
  return mapCard(w, cardId, (e) => {
    const last = [...e.sets].reverse().find((s) => s.kind === 'normal');
    return { ...e, sets: [...e.sets, { id: newId(), kind: 'normal', weightKg: last?.weightKg ?? null, reps: last?.reps ?? null }] };
  });
}

/** Removes a set, and its drops or mini-sets with it. */
export function removeSet(w: Workout, cardId: string, setId: string): Workout {
  return mapCard(w, cardId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId && s.parentSetId !== setId) }));
}

/** − Set: removes the last set, with its drops or mini-sets. */
export function removeLastSet(w: Workout, cardId: string): Workout {
  const sets = w.exercises.find((e) => e.id === cardId)?.sets ?? [];
  const last = sets.at(-1);
  return last ? removeSet(w, cardId, last.parentSetId ?? last.id) : w;
}

export const updateSet = (w: Workout, cardId: string, setId: string, patch: Partial<PlannedSet>) => mapSet(w, cardId, setId, (s) => ({ ...s, ...patch }));

export const logSet = (w: Workout, cardId: string, setId: string, now: string) => mapSet(w, cardId, setId, (s) => ({ ...s, logged: !s.logged, loggedAt: s.logged ? undefined : now }));

export const toggleWarmup = (w: Workout, cardId: string, setId: string) => mapSet(w, cardId, setId, (s) => ({ ...s, isWarmup: !s.isWarmup, toFailure: false }));

/** F marks a set taken to failure (SPEC 4.8). */
export const toggleFailure = (w: Workout, cardId: string, setId: string) => mapSet(w, cardId, setId, (s) => ({ ...s, toFailure: !s.toFailure, isWarmup: false }));

/** The +1 rep counter for partial or forced reps under a set marked F (− to undo). */
export const addPartial = (w: Workout, cardId: string, setId: string, delta: 1 | -1) =>
  mapSet(w, cardId, setId, (s) => ({ ...s, partialReps: Math.max(0, (s.partialReps ?? 0) + delta) }));

function insertAfterChain(e: WorkoutExercise, topId: string, row: PlannedSet): WorkoutExercise {
  const lastIndex = e.sets.map((s) => (s.id === topId || s.parentSetId === topId ? 1 : 0)).lastIndexOf(1);
  const sets = [...e.sets];
  sets.splice(lastIndex + 1, 0, row);
  return { ...e, sets };
}

/** The next drop: the drop step below the previous weight, rounded down to the weight step; last time's reps. */
export function addDrop(w: Workout, cardId: string, topId: string, s: RestSettings, newId: () => string): Workout {
  return mapCard(w, cardId, (e) => {
    const chain = e.sets.filter((x) => x.id === topId || x.parentSetId === topId);
    const from = chain.at(-1)?.weightKg ?? 0;
    const weightKg = from > 0 ? dropWeights(from, s.dropPercent, s.stepKg, 1)[0] : null;
    return insertAfterChain(e, topId, { id: newId(), kind: 'drop', parentSetId: topId, weightKg, reps: chain.at(-1)?.reps ?? null });
  });
}

/** A rest-pause mini-set at the same weight. */
export function addMiniSet(w: Workout, cardId: string, topId: string, newId: () => string): Workout {
  return mapCard(w, cardId, (e) => {
    const top = e.sets.find((x) => x.id === topId);
    return insertAfterChain(e, topId, { id: newId(), kind: 'rest_pause', parentSetId: topId, weightKg: top?.weightKg ?? null, reps: null });
  });
}

/** Rest on one gap (the chip after a set), or every gap of the exercise (Set all gaps). */
export const setGapRest = (w: Workout, cardId: string, setId: string, seconds: number) => mapSet(w, cardId, setId, (x) => ({ ...x, restAfterS: seconds }));
export const setAllGapsRest = (w: Workout, cardId: string, seconds: number) =>
  mapCard(w, cardId, (e) => ({ ...e, restS: seconds, sets: e.sets.map((x) => ({ ...x, restAfterS: seconds })) }));

/**
 * How long to rest after logging this set (SPEC 4.1, 4.2, 4.8), or 0 for no rest timer:
 * none between drops or mini-sets; inside a superset round only the superset pause; otherwise the gap's rest.
 */
export function restAfterLogging(
  w: Workout,
  cardId: string,
  setId: string,
  ctx: { settings: RestSettings; lastTime?: PlannedSet[]; routine?: Routine | null },
): number {
  const card = w.exercises.find((e) => e.id === cardId);
  if (!card) return 0;
  const i = card.sets.findIndex((s) => s.id === setId);
  const set = card.sets[i];
  if (!chainRestAfter(card.sets, i)) return 0;
  if (card.supersetGroup !== null) {
    const top = card.sets.filter((s) => s.kind === 'normal');
    const topOf = set.parentSetId ?? set.id;
    const round = top.findIndex((s) => s.id === topOf);
    const step = roundOrder(w).find((x) => x.workoutExerciseId === cardId && x.setIndex === round);
    if (step && !step.restAfter) return ctx.settings.supersetPauseS;
  }
  const routineEx = ctx.routine?.exercises.find((e) => e.exerciseId === card.exerciseId);
  return restForGap({
    gapS: set.restAfterS,
    sameGapLastTimeS: ctx.lastTime?.[i]?.restAfterS,
    routineGapS: routineEx?.restAfterS?.[i],
    afterWarmup: !!set.isWarmup,
    warmupRestS: ctx.settings.warmupRestS,
    exerciseRestS: card.restS ?? routineEx?.restS,
    defaultRestS: ctx.settings.defaultRestS,
  });
}

/** Volume, sets logged and past-failure total for the header and summary. */
export function workoutTotals(w: Workout): { setsLogged: number; volumeKg: number; pastFailure: number } {
  let setsLogged = 0;
  let volumeKg = 0;
  let pastFailure = 0;
  for (const e of w.exercises) {
    for (const s of e.sets) {
      if (!s.logged) continue;
      if (s.kind === 'normal') setsLogged++;
      if (!s.isWarmup) volumeKg += (s.weightKg ?? 0) * (s.reps ?? 0);
      if (s.kind !== 'normal') pastFailure += s.reps ?? 0;
      pastFailure += s.partialReps ?? 0;
    }
  }
  return { setsLogged, volumeKg, pastFailure };
}
