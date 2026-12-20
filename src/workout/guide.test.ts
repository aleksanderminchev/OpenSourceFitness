import { byId, catalogue } from '@/logic/catalogue';
import type { SessionStat } from '@/logic/types';

import { guideFor, sourceText } from './guide';

const steps = { stepKg: 2.5, stepLb: 5 };
const bench = byId('Barbell_Bench_Press_-_Medium_Grip');
const machineBench = byId('Machine_Bench_Press');
const benchHistory: SessionStat[] = ['2026-11-24', '2026-11-28', '2026-12-01'].map((date) => ({
  exerciseId: bench.id, date: `${date}T18:00:00Z`, workingSets: 3, avgReps: 8, avgWeightKg: 100, topWeightKg: 100, bestE1rmKg: 126.67, volumeKg: 2400,
}));

describe('what an exercise shows (SPEC 4.3)', () => {
  it('done before: your averages and best e1RM, in your unit', () => {
    const g = guideFor(bench, benchHistory, catalogue, steps, 'kg');
    expect(g).toMatchObject({ kind: 'averages', line: '3 sets · 100 kg × 8', detail: 'Best e1RM 126.7 kg · last 3 sessions' });
    expect(guideFor(bench, benchHistory, catalogue, steps, 'lb')).toMatchObject({ line: '3 sets · 220.5 lb × 8', detail: 'Best e1RM 279.3 lb · last 3 sessions' });
  });

  it('a body-weight exercise shows sets and reps without a weight', () => {
    const pushups = benchHistory.map((h) => ({ ...h, exerciseId: 'Pushups', avgWeightKg: 0, topWeightKg: 0, bestE1rmKg: null, avgReps: 20 }));
    expect(guideFor(byId('Pushups'), pushups, catalogue, steps, 'kg')).toMatchObject({ line: '3 sets × 20', detail: 'last 3 sessions' });
  });

  it('never done: the suggestion with where it came from', () => {
    const g = guideFor(machineBench, benchHistory, catalogue, steps, 'kg');
    expect(g).toMatchObject({
      kind: 'suggestion',
      line: '≈120 kg × 8',
      detail: 'from Barbell Bench Press - Medium Grip (1 Dec) · machine factor 1.2, starting guess',
      quality: 'rough',
      weight: 120,
      reps: 8,
    });
  });

  it('in lb the suggestion rounds down to the lb step', () => {
    // 120 kg = 264.6 lb, down to 260 with a 5 lb step
    expect(guideFor(machineBench, benchHistory, catalogue, steps, 'lb')).toMatchObject({ line: '≈260 lb × 8', weight: 260 });
  });

  it('nothing when there is nothing to go on', () => {
    expect(guideFor(byId('Barbell_Squat'), benchHistory, catalogue, steps, 'kg')).toBeNull();
    expect(guideFor(byId('Pushups'), benchHistory, catalogue, steps, 'kg')).toBeNull();
  });
});

describe('where a suggestion came from', () => {
  it('your own ratio is named as yours', () => {
    expect(sourceText({ exerciseId: bench.id, date: '2026-12-01', ratio: 1.1, startingGuess: false }, machineBench, catalogue)).toBe(
      'from Barbell Bench Press - Medium Grip (1 Dec) · your barbell to machine ratio 1.1',
    );
  });

  it('the same kind needs no factor', () => {
    expect(sourceText({ exerciseId: bench.id, date: '2026-12-01', ratio: 1, startingGuess: false }, byId('Barbell_Incline_Bench_Press_-_Medium_Grip'), catalogue)).toBe(
      'from Barbell Bench Press - Medium Grip (1 Dec)',
    );
  });

  it('a starting guess from a kind other than barbell names both factors', () => {
    const row = byId('Seated_Cable_Rows');
    expect(sourceText({ exerciseId: row.id, date: '2026-12-01', ratio: 1 / 0.7, startingGuess: true }, byId('Bent_Over_Barbell_Row'), catalogue)).toBe(
      'from Seated Cable Rows (1 Dec) · barbell factor 1 ÷ cable 0.7, starting guess',
    );
  });
});
