import { card, pushPull, upperA } from './fixtures';
import {
  archiveRoutine,
  changesFromRoutine,
  joinSuperset,
  lastDone,
  idleEnd,
  leaveSuperset,
  linkSuperset,
  moveCard,
  moveDown,
  moveUp,
  moveRoutineExercise,
  nextUp,
  repeatWorkout,
  restoreRoutine,
  routineFromWorkout,
  roundOrder,
  startFromRoutine,
  supersetLabels,
  unlinkSuperset,
  updateRoutineFrom,
  type Workout,
} from './workout';

const order = (w: Workout) => w.exercises.map((e) => e.id);

describe('supersets (SPEC 4.2)', () => {
  it('labels A1, A2 for the first group', () => {
    expect(supersetLabels(pushPull())).toMatchObject({ e1: 'A1', e2: 'A2' });
  });

  it('goes round: A1 → A2 → rest, three times', () => {
    const steps = roundOrder(pushPull()).filter((s) => ['e1', 'e2'].includes(s.workoutExerciseId));
    expect(steps.map((s) => `${s.workoutExerciseId}:${s.setIndex}:${s.restAfter ? 'rest' : '-'}`)).toEqual([
      'e1:0:-', 'e2:0:rest', 'e1:1:-', 'e2:1:rest', 'e1:2:-', 'e2:2:rest',
    ]);
  });

  it('with unequal set counts the later rounds carry on with the others', () => {
    const w = pushPull();
    w.exercises[1] = card('e2', 'Bent_Over_Barbell_Row', 2, 1);
    const steps = roundOrder(w).filter((s) => ['e1', 'e2'].includes(s.workoutExerciseId));
    expect(steps.at(-1)).toEqual({ workoutExerciseId: 'e1', setIndex: 2, restAfter: true });
  });

  it('linking moves members next to each other', () => {
    const w = linkSuperset(pushPull(), ['e3', 'e4']);
    const i3 = order(w).indexOf('e3');
    expect(order(w)[i3 + 1]).toBe('e4');
    expect(w.exercises.find((e) => e.id === 'e3')!.supersetGroup).toBe(w.exercises.find((e) => e.id === 'e4')!.supersetGroup);
  });

  it('unlinking splits the group', () => {
    const w = unlinkSuperset(pushPull(), 1);
    expect(w.exercises.every((e) => e.supersetGroup === null)).toBe(true);
  });

  it('repeating a workout keeps its supersets and logs nothing', () => {
    const r = repeatWorkout(pushPull(), 'w2', '2026-12-17T18:00:00Z');
    expect(r.exercises.map((e) => e.supersetGroup)).toEqual([1, 1, null, null]);
    expect(r.exercises.flatMap((e) => e.sets).some((s) => s.logged)).toBe(false);
  });
});

describe('moving (SPEC 4.9)', () => {
  it('moving a superset moves all of it', () => {
    expect(order(moveCard(pushPull(), 'e1', 2))).toEqual(['e3', 'e4', 'e1', 'e2']);
    expect(order(moveCard(pushPull(), 'e2', 2))).toEqual(['e3', 'e4', 'e1', 'e2']);
  });

  it('never changes the workout it was given, so Undo restores the old order', () => {
    const before = pushPull();
    moveCard(before, 'e4', 0);
    expect(order(before)).toEqual(['e1', 'e2', 'e3', 'e4']);
  });

  it('Move up at the top and Move down at the bottom change nothing', () => {
    expect(order(moveUp(pushPull(), 'e1'))).toEqual(['e1', 'e2', 'e3', 'e4']);
    expect(order(moveDown(pushPull(), 'e4'))).toEqual(['e1', 'e2', 'e3', 'e4']);
  });

  it('joins a superset when dropped on its bracket, and leaves when dragged out', () => {
    const joined = joinSuperset(pushPull(), 'e3', 1);
    expect(joined.exercises.find((e) => e.id === 'e3')!.supersetGroup).toBe(1);
    const left = leaveSuperset(joined, 'e3');
    expect(left.exercises.find((e) => e.id === 'e3')!.supersetGroup).toBeNull();
  });
});

describe('saved workouts (SPEC 4.7)', () => {
  let n = 0;
  const ids = { workoutId: 'w9', now: '2026-12-17T18:00:00Z', newId: () => `id${++n}` };

  it('starting copies exercises, order, supersets, rest, targets and set kinds', () => {
    const w = startFromRoutine(upperA(), {}, ids);
    expect(w.routineId).toBe('r1');
    expect(w.exercises.map((e) => e.exerciseId)).toEqual(upperA().exercises.map((e) => e.exerciseId));
    expect(w.exercises.map((e) => e.supersetGroup)).toEqual([1, 1, null]);
    expect(w.exercises.map((e) => e.restS)).toEqual([150, 150, 60]);
    expect(w.exercises.map((e) => e.sets.length)).toEqual([3, 3, 2]);
    expect(w.exercises[2].sets[0].kind).toBe('drop');
  });

  it('changes during a workout do not touch the saved one until Update', () => {
    const routine = upperA();
    const w = startFromRoutine(routine, {}, ids);
    const moved = moveCard(w, w.exercises[2].id, 0);
    expect(changesFromRoutine(moved, routine).length).toBeGreaterThan(0);
    expect(routine.exercises[0].exerciseId).toBe('Barbell_Bench_Press_-_Medium_Grip');
    expect(updateRoutineFrom(routine, moved).exercises[0].exerciseId).toBe('Side_Lateral_Raise');
  });

  it('dragging an exercise in the editor puts it where it was dropped', () => {
    const r = upperA();
    const ids = (x: typeof r) => x.exercises.map((e) => e.exerciseId);
    expect(ids(moveRoutineExercise(r, 0, 2))).toEqual([...ids(r).slice(1), ids(r)[0]]);
    expect(ids(moveRoutineExercise(r, 2, 0))).toEqual([ids(r)[2], ...ids(r).slice(0, 2)]);
    expect(ids(moveRoutineExercise(r, 1, 1))).toEqual(ids(r));
    expect(ids(moveRoutineExercise(r, 0, 99))).toEqual([...ids(r).slice(1), ids(r)[0]]);
  });

  it('archive and Undo', () => {
    const archived = archiveRoutine([upperA()], 'r1');
    expect(archived[0].archived).toBe(true);
    expect(restoreRoutine(archived, 'r1')[0].archived).toBeFalsy();
  });

  it('"last done" is the latest finished workout started from it', () => {
    const done = (id: string, finishedAt: string | null): Workout => ({ id, routineId: 'r1', startedAt: '2026-12-01T18:00:00Z', finishedAt, exercises: [] });
    expect(lastDone('r1', [done('a', '2026-12-01T19:00:00Z'), done('b', '2026-12-08T19:00:00Z'), done('c', null)])).toBe('2026-12-08T19:00:00Z');
  });

  it('Save as workout keeps exercises, order, supersets, rest, top sets, rep range and set kind', () => {
    const w: Workout = {
      id: 'w', name: 'Push', startedAt: '2026-12-17T18:00:00Z', finishedAt: '2026-12-17T19:00:00Z',
      exercises: [
        { id: 'a', exerciseId: 'Bench', supersetGroup: 1, restS: 120, sets: [
          { id: 'a0', kind: 'normal', isWarmup: true, weightKg: 60, reps: 10, restAfterS: 60 },
          { id: 'a1', kind: 'normal', weightKg: 100, reps: 8, restAfterS: 180 },
          { id: 'a2', kind: 'normal', weightKg: 100, reps: 6 },
        ] },
        { id: 'b', exerciseId: 'Row', supersetGroup: 1, restS: null, sets: [{ id: 'b1', kind: 'normal', weightKg: 70, reps: 10 }] },
        { id: 'c', exerciseId: 'Raise', supersetGroup: null, restS: 60, sets: [
          { id: 'c1', kind: 'normal', weightKg: 14, reps: 12, toFailure: true },
          { id: 'c2', kind: 'drop', parentSetId: 'c1', weightKg: 10, reps: 8 },
        ] },
        { id: 'd', exerciseId: 'Curl', supersetGroup: null, restS: null, sets: [{ id: 'd1', kind: 'normal', weightKg: null, reps: null }] },
      ],
    };
    const r = routineFromWorkout(w, { id: 'r9', name: 'Push' });
    expect(r).toMatchObject({ id: 'r9', name: 'Push' });
    expect(r.exercises.map((e) => [e.exerciseId, e.supersetGroup, e.restS, e.targetSets, e.repMin, e.repMax, e.setKind])).toEqual([
      ['Bench', 1, 120, 2, 6, 8, 'normal'],
      ['Row', 1, null, 1, 10, 10, 'normal'],
      ['Raise', null, 60, 1, 12, 12, 'drop'],
      ['Curl', null, null, 1, 8, 12, 'normal'],
    ]);
    expect(r.exercises[0].restAfterS).toEqual([180, 120]);
    expect(r.exercises[1].restAfterS).toBeUndefined();
  });
});

describe('what is next (SPEC 4.1, 4.2)', () => {
  const logged = (w: Workout, ids: string[]): Workout => ({
    ...w,
    exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => (ids.includes(s.id) ? { ...s, logged: true } : s)) })),
  });

  it('goes round the superset: A1, then A2, then A1 again', () => {
    expect(nextUp(pushPull())).toEqual({ workoutExerciseId: 'e1', setIndex: 0 });
    expect(nextUp(logged(pushPull(), ['e1-s1']))).toEqual({ workoutExerciseId: 'e2', setIndex: 0 });
    expect(nextUp(logged(pushPull(), ['e1-s1', 'e2-s1']))).toEqual({ workoutExerciseId: 'e1', setIndex: 1 });
  });

  it('a set skipped earlier comes back first', () => {
    expect(nextUp(logged(pushPull(), ['e1-s1', 'e1-s2', 'e2-s2']))).toEqual({ workoutExerciseId: 'e2', setIndex: 0 });
  });

  it('nothing when every set is logged', () => {
    const w = pushPull();
    expect(nextUp(logged(w, w.exercises.flatMap((e) => e.sets.map((s) => s.id))))).toBeNull();
  });
});


describe('a workout left alone ends (SPEC 4.9)', () => {
  const hour = 3_600_000;
  const started = '2026-12-20T08:00:00.000Z';
  const at = (h: number) => Date.parse(started) + h * hour;
  const logged = (iso: string): Workout => {
    const w = pushPull();
    const [first] = w.exercises;
    return { ...w, startedAt: started, exercises: [{ ...first, sets: first.sets.map((s, i) => (i === 0 ? { ...s, logged: true, loggedAt: iso } : s)) }, ...w.exercises.slice(1)] };
  };

  it('keeps running within 4 hours of the last activity', () => {
    expect(idleEnd(logged('2026-12-20T09:00:00.000Z'), null, at(4.9))).toBeNull();
  });

  it('finishes at the last logged set after 4 hours without activity', () => {
    expect(idleEnd(logged('2026-12-20T09:00:00.000Z'), null, at(5.1))).toEqual({ finishAt: '2026-12-20T09:00:00.000Z' });
  });

  it('an edit after the last logged set counts as activity', () => {
    const w = logged('2026-12-20T09:00:00.000Z');
    expect(idleEnd(w, '2026-12-20T10:00:00.000Z', at(5.1))).toBeNull();
    expect(idleEnd(w, '2026-12-20T10:00:00.000Z', at(6.1))).toEqual({ finishAt: '2026-12-20T10:00:00.000Z' });
  });

  it('a workout with nothing logged is discarded instead', () => {
    expect(idleEnd({ ...pushPull(), startedAt: started }, null, at(4.1))).toEqual({ discard: true });
  });
});
