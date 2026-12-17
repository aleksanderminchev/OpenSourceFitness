import { byId, catalogue } from './catalogue';
import { e1rm, similarity, suggestWeight } from './estimate';
import type { SessionStat } from './types';

const bench = byId('Barbell_Bench_Press_-_Medium_Grip');
const machineBench = byId('Machine_Bench_Press');

// Your bench: 100 kg × 8 in each of the last three sessions (SPEC 4.3 worked example).
const benchHistory: SessionStat[] = ['2026-11-24', '2026-11-28', '2026-12-01'].map((date) => ({
  exerciseId: bench.id,
  date,
  workingSets: 3,
  avgReps: 8,
  avgWeightKg: 100,
  topWeightKg: 100,
  bestE1rmKg: 126.67,
  volumeKg: 2400,
}));

describe('e1rm (Epley)', () => {
  it('100 kg × 8 is about 126.7 kg', () => {
    expect(e1rm(100, 8)).toBeCloseTo(126.67, 1);
  });
  it('a single is the weight itself', () => {
    expect(e1rm(140, 1)).toBeCloseTo(140, 5);
  });
  it('is not worked out above 12 reps', () => {
    expect(e1rm(60, 15)).toBeNull();
  });
});

describe('suggested starting weight (SPEC 4.3)', () => {
  it('the worked example: bench 100 × 8 suggests machine bench 120 kg × 8', () => {
    const s = suggestWeight(machineBench, benchHistory, catalogue, { weightStepKg: 2.5 });
    expect(s).not.toBeNull();
    expect(s!.weightKg).toBe(120);
    expect(s!.reps).toBe(8);
    expect(s!.sources[0].exerciseId).toBe(bench.id);
    expect(s!.usedStartingGuess).toBe(true);
    expect(s!.quality).toBe('rough');
  });

  it('rounds down to the weight step', () => {
    const heavier = benchHistory.map((h) => ({ ...h, bestE1rmKg: 130 }));
    // 130 × 1.2 ÷ (1 + 8/30) = 123.2 → 122.5 with a 2.5 kg step, 120 with a 5 kg step
    expect(suggestWeight(machineBench, heavier, catalogue, { weightStepKg: 2.5 })!.weightKg).toBe(122.5);
    expect(suggestWeight(machineBench, heavier, catalogue, { weightStepKg: 5 })!.weightKg).toBe(120);
  });

  it('your own ratio replaces the starting guess', () => {
    const s = suggestWeight(machineBench, benchHistory, catalogue, {
      weightStepKg: 2.5,
      personalRatios: [{ from: 'barbell', to: 'machine', ratio: 1.1 }],
    });
    // 126.67 × 1.1 ÷ 1.2667 = 110
    expect(s!.weightKg).toBe(110);
    expect(s!.usedStartingGuess).toBe(false);
    expect(s!.quality).toBe('good');
  });

  it('gives nothing when no similar exercise has history', () => {
    const squat = byId('Barbell_Squat');
    expect(suggestWeight(squat, benchHistory, catalogue, { weightStepKg: 2.5 })).toBeNull();
  });

  it('gives nothing for a body-weight exercise', () => {
    const pushups = byId('Pushups');
    expect(suggestWeight(pushups, benchHistory, catalogue, { weightStepKg: 2.5 })).toBeNull();
  });
});

describe('similarity score (SPEC 4.3 step 1)', () => {
  it('bench and machine bench score 7: all muscles, mechanic and pattern, not resistance', () => {
    expect(similarity(bench, machineBench)).toBeCloseTo(7, 5);
  });
  it('push never matches pull', () => {
    expect(similarity(bench, byId('Bent_Over_Barbell_Row'))).toBe(0);
  });
});
