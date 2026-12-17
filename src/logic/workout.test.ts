import { card, pushPull, upperA } from './fixtures';
import {
  archiveRoutine,
  changesFromRoutine,
  joinSuperset,
  lastDone,
  leaveSuperset,
  linkSuperset,
  moveCard,
  moveDown,
  moveUp,
  repeatWorkout,
  restoreRoutine,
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

  it('archive and Undo', () => {
    const archived = archiveRoutine([upperA()], 'r1');
    expect(archived[0].archived).toBe(true);
    expect(restoreRoutine(archived, 'r1')[0].archived).toBeFalsy();
  });

  it('"last done" is the latest finished workout started from it', () => {
    const done = (id: string, finishedAt: string | null): Workout => ({ id, routineId: 'r1', startedAt: '2026-12-01T18:00:00Z', finishedAt, exercises: [] });
    expect(lastDone('r1', [done('a', '2026-12-01T19:00:00Z'), done('b', '2026-12-08T19:00:00Z'), done('c', null)])).toBe('2026-12-08T19:00:00Z');
  });
});
