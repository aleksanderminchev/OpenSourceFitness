import { byId, catalogue } from './catalogue';
import { card } from './fixtures';
import { choiceDefault, substituteOffers, swapFromNowOn, swapInWorkout, type ProgramWeekDay } from './substitution';
import type { Workout } from './workout';

const machineBench = byId('Machine_Bench_Press');

describe('substitution (SPEC 4.11)', () => {
  it('offers in order: plan, used, same movement and kind, other equipment', () => {
    const offers = substituteOffers({
      target: machineBench,
      planSubstitutes: ['Dumbbell_Bench_Press', 'Smith_Machine_Bench_Press'],
      pastSwaps: [{ exerciseId: 'Cable_Chest_Press', count: 3 }],
      exercises: catalogue,
    });
    expect(offers.sections.map((s) => s.key)).toEqual(['plan', 'used', 'sameKind', 'otherKind']);
    expect(offers.sections[0].exercises.map((e) => e.id)).toEqual(['Dumbbell_Bench_Press', 'Smith_Machine_Bench_Press']);
    expect(offers.sections[1].exercises.map((e) => e.id)).toEqual(['Cable_Chest_Press']);
  });

  it('never offers an exercise twice, nor the exercise itself', () => {
    const offers = substituteOffers({ target: machineBench, planSubstitutes: ['Leverage_Chest_Press'], pastSwaps: [], exercises: catalogue });
    const ids = offers.sections.flatMap((s) => s.exercises.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(machineBench.id);
  });

  it('leaves out empty sections', () => {
    const offers = substituteOffers({ target: machineBench, planSubstitutes: [], pastSwaps: [], exercises: catalogue });
    expect(offers.sections.map((s) => s.key)).toEqual(['sameKind', 'otherKind']);
  });

  it('this workout only: logged sets stay with the old exercise, the rest move', () => {
    const c = card('e1', 'Machine_Bench_Press', 3);
    c.sets[0].logged = true;
    c.sets[1].logged = true;
    const w: Workout = { id: 'w1', startedAt: '2026-12-17T18:00:00Z', exercises: [c] };
    const after = swapInWorkout(w, 'e1', 'Leverage_Chest_Press', 'e9');
    expect(after.exercises.map((e) => [e.exerciseId, e.sets.length])).toEqual([
      ['Machine_Bench_Press', 2],
      ['Leverage_Chest_Press', 1],
    ]);
    expect(after.exercises[1].substitutedFor).toBe('Machine_Bench_Press');
    expect(w.exercises).toHaveLength(1); // the input is untouched
  });

  it('from now on: only the remaining weeks change, and the old exercise becomes the first substitute', () => {
    const days: ProgramWeekDay[] = [1, 2, 3].map((week) => ({
      week,
      label: 'Upper A',
      exercises: [{ exerciseId: 'Machine_Bench_Press', substitutes: ['Dumbbell_Bench_Press'] }],
    }));
    const after = swapFromNowOn(days, 2, 'Upper A', 'Machine_Bench_Press', 'Leverage_Chest_Press');
    expect(after.map((d) => d.exercises[0].exerciseId)).toEqual(['Machine_Bench_Press', 'Leverage_Chest_Press', 'Leverage_Chest_Press']);
    expect(after[1].exercises[0].substitutes).toEqual(['Machine_Bench_Press', 'Dumbbell_Bench_Press']);
  });

  it('a choice slot remembers the answer', () => {
    expect(choiceDefault(['Barbell_Squat', 'Leg_Press'], 'Leg_Press')).toBe('Leg_Press');
    expect(choiceDefault(['Barbell_Squat', 'Leg_Press'], null)).toBe('Barbell_Squat');
  });

  it.todo('averages never mix two exercises (needs the device database, M3)');
});
