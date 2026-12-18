import { card, pushPull } from '@/logic/fixtures';
import type { PlannedSet, Workout } from '@/logic/workout';

import {
  addDrop, addExercise, addMiniSet, addPartial, addSet, logSet, removeLastSet, removeSet, restAfterLogging, setAllGapsRest, setGapRest, toggleFailure,
  workoutTotals, type RestSettings,
} from './actions';

let n = 0;
const newId = () => `n${++n}`;
const settings: RestSettings = { defaultRestS: 90, warmupRestS: 60, supersetPauseS: 0, dropPercent: 25, stepKg: 2.5 };
const single = (): Workout => ({ id: 'w', startedAt: '2026-12-17T18:00:00Z', exercises: [card('lat', 'Side_Lateral_Raise', 3)] });

describe('adding and editing (SPEC 4, item 6)', () => {
  it('a new exercise is pre-filled from last time, one row per set', () => {
    const last: PlannedSet[] = [
      { id: 'a', kind: 'normal', weightKg: 100, reps: 8 },
      { id: 'b', kind: 'normal', weightKg: 100, reps: 6 },
      { id: 'c', kind: 'drop', parentSetId: 'b', weightKg: 75, reps: 6 },
    ];
    const w = addExercise(single(), 'Barbell_Bench_Press_-_Medium_Grip', last, newId);
    expect(w.exercises[1].sets.map((s) => [s.weightKg, s.reps])).toEqual([[100, 8], [100, 6]]);
  });

  it('never done before: three empty rows', () => {
    expect(addExercise(single(), 'Leg_Press', [], newId).exercises[1].sets.map((s) => s.weightKg)).toEqual([null, null, null]);
  });

  it('+ Set copies the last planned numbers; removing a top set removes its drops', () => {
    let w = addSet(single(), 'lat', newId);
    expect(w.exercises[0].sets).toHaveLength(4);
    w = addDrop(w, 'lat', 'lat-s1', settings, newId);
    w = removeSet(w, 'lat', 'lat-s1');
    expect(w.exercises[0].sets.some((s) => s.parentSetId === 'lat-s1')).toBe(false);
  });

  it('− Set removes the last set with its drops and mini-sets, and leaves the others', () => {
    let w = addDrop(single(), 'lat', 'lat-s3', settings, newId);
    w = addMiniSet(w, 'lat', 'lat-s3', newId);
    w = removeLastSet(w, 'lat');
    expect(w.exercises[0].sets.map((s) => s.id)).toEqual(['lat-s1', 'lat-s2']);
    w = removeLastSet(removeLastSet(w, 'lat'), 'lat');
    expect(w.exercises[0].sets).toEqual([]);
    expect(removeLastSet(w, 'lat')).toEqual(w);
  });

  it('the tick logs and un-logs a set', () => {
    const w = logSet(single(), 'lat', 'lat-s1', '2026-12-17T18:05:00Z');
    expect(w.exercises[0].sets[0]).toMatchObject({ logged: true, loggedAt: '2026-12-17T18:05:00Z' });
    expect(logSet(w, 'lat', 'lat-s1', 'x').exercises[0].sets[0].logged).toBe(false);
  });
});

describe('drop sets, rest-pause, past failure (SPEC 4.8)', () => {
  it('drops at 25 % below the previous weight: 14 → 10 → 7.5', () => {
    let w = updateWeight(single(), 14);
    w = addDrop(w, 'lat', 'lat-s1', settings, newId);
    w = addDrop(w, 'lat', 'lat-s1', settings, newId);
    expect(w.exercises[0].sets.slice(0, 3).map((s) => [s.kind, s.weightKg])).toEqual([['normal', 14], ['drop', 10], ['drop', 7.5]]);
  });

  it('a mini-set keeps the weight and sits right after its chain', () => {
    let w = updateWeight(single(), 40);
    w = addMiniSet(w, 'lat', 'lat-s1', newId);
    expect(w.exercises[0].sets[1]).toMatchObject({ kind: 'rest_pause', parentSetId: 'lat-s1', weightKg: 40 });
    expect(w.exercises[0].sets[2].id).toBe('lat-s2');
  });

  it('no rest timer between drops, one after the last', () => {
    let w = updateWeight(single(), 14);
    w = addDrop(w, 'lat', 'lat-s1', settings, newId);
    const ids = w.exercises[0].sets.map((s) => s.id);
    expect(restAfterLogging(w, 'lat', ids[0], { settings })).toBe(0);
    expect(restAfterLogging(w, 'lat', ids[1], { settings })).toBe(120); // the exercise's own rest
  });

  it('F and the +1 rep counter add up past failure', () => {
    let w = toggleFailure(single(), 'lat', 'lat-s1');
    w = addPartial(addPartial(w, 'lat', 'lat-s1', 1), 'lat', 'lat-s1', 1);
    w = logSet(w, 'lat', 'lat-s1', 'now');
    expect(w.exercises[0].sets[0].toFailure).toBe(true);
    expect(workoutTotals(w).pastFailure).toBe(2);
  });
});

describe('rest after a set (SPEC 4.1, 4.2)', () => {
  it('inside a superset round only the superset pause; after the round the rest', () => {
    const w = pushPull();
    expect(restAfterLogging(w, 'e1', 'e1-s1', { settings })).toBe(0);
    expect(restAfterLogging(w, 'e2', 'e2-s1', { settings })).toBe(120);
  });

  it("a gap's own rest beats the exercise's; Set all gaps sets every gap", () => {
    let w = setGapRest(single(), 'lat', 'lat-s1', 45);
    expect(restAfterLogging(w, 'lat', 'lat-s1', { settings })).toBe(45);
    w = setAllGapsRest(w, 'lat', 75);
    expect(w.exercises[0].sets.map((s) => s.restAfterS)).toEqual([75, 75, 75]);
  });

  it('after a warm-up, the warm-up rest', () => {
    let w = single();
    w = { ...w, exercises: [{ ...w.exercises[0], restS: null, sets: w.exercises[0].sets.map((s, i) => (i === 0 ? { ...s, isWarmup: true } : s)) }] };
    expect(restAfterLogging(w, 'lat', 'lat-s1', { settings })).toBe(60);
  });
});

function updateWeight(w: Workout, kg: number): Workout {
  return { ...w, exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, weightKg: kg })) })) };
}
