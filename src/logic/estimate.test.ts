import { byId, catalogue } from './catalogue';
import { e1rm, personalRatios, similarity, suggestWeight } from './estimate';
import type { SessionStat } from './types';

const bench = byId('Barbell_Bench_Press_-_Medium_Grip');
const machineBench = byId('Machine_Bench_Press');

// Your bench: 100 kg × 8 in each of the last three sessions (SPEC 4.3 worked example).
const sessions = (exerciseId: string, bestE1rmKg: number, dates = ['2026-11-24', '2026-11-28', '2026-12-01']): SessionStat[] =>
  dates.map((date) => ({ exerciseId, date, workingSets: 3, avgReps: 8, avgWeightKg: 100, topWeightKg: 100, bestE1rmKg, volumeKg: 2400 }));
const benchHistory = sessions(bench.id, 126.67);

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

describe('more on the suggestion (SPEC 4.3)', () => {
  it('names each source with the ratio it used, best first', () => {
    const s = suggestWeight(machineBench, benchHistory, catalogue, { weightStepKg: 2.5 });
    expect(s?.sources).toEqual([{ exerciseId: bench.id, date: '2026-12-01', ratio: 1.2, startingGuess: true }]);
  });

  it('a dumbbell press from the bench uses the weight of one dumbbell', () => {
    // 126.67 × 0.4 ÷ 1.2667 = 40
    expect(suggestWeight(byId('Dumbbell_Bench_Press'), benchHistory, catalogue, { weightStepKg: 2.5 })?.weightKg).toBe(40);
  });

  it('uses your own ratio the other way round too', () => {
    // From machine bench 139.34 (1.1 × the bench) back to the bench: 139.34 ÷ 1.1 ÷ 1.2667 = 100
    const s = suggestWeight(bench, sessions(machineBench.id, 139.34), catalogue, {
      weightStepKg: 2.5,
      personalRatios: [{ from: 'barbell', to: 'machine', ratio: 1.1 }],
    });
    expect(s?.weightKg).toBe(100);
    expect(s?.usedStartingGuess).toBe(false);
  });

  it('the same kind of resistance needs no factor and is not a guess', () => {
    const s = suggestWeight(byId('Barbell_Incline_Bench_Press_-_Medium_Grip'), benchHistory, catalogue, { weightStepKg: 2.5 });
    expect(s?.weightKg).toBe(100);
    expect(s?.usedStartingGuess).toBe(false);
    expect(s?.quality).toBe('good');
  });

  it('ties go to the one done most recently', () => {
    const decline = 'Decline_Barbell_Bench_Press';
    const history = [...sessions(bench.id, 126.67, ['2026-11-01']), ...sessions(decline, 126.67, ['2026-12-10'])];
    const s = suggestWeight(machineBench, history, catalogue, { weightStepKg: 2.5 });
    expect(s?.sources.map((x) => x.exerciseId)).toEqual([decline, bench.id]);
  });

  it('never uses the target exercise itself', () => {
    expect(suggestWeight(machineBench, sessions(machineBench.id, 150), catalogue, { weightStepKg: 2.5 })).toBeNull();
  });
});

describe('your own ratios (SPEC 4.3 step 3)', () => {
  it('the middle value of the ratios between similar exercises of two kinds', () => {
    const history = [
      ...benchHistory,
      ...sessions('Machine_Bench_Press', 139.33), // 1.1
      ...sessions('Leverage_Chest_Press', 152), // 1.2
      ...sessions('Leverage_Decline_Chest_Press', 177.33), // 1.4
    ];
    const ratios = personalRatios(history, catalogue);
    expect(ratios).toHaveLength(1);
    expect(ratios[0]).toMatchObject({ from: 'barbell', to: 'machine' });
    expect(ratios[0].ratio).toBeCloseTo(1.2, 2);
  });

  it('none until two kinds are logged', () => {
    expect(personalRatios(benchHistory, catalogue)).toEqual([]);
  });

  it('pairs that are not similar enough do not count', () => {
    // A bench press and a cable crossover share muscles but not pattern or mechanic
    expect(personalRatios([...benchHistory, ...sessions('Cable_Crossover', 40)], catalogue)).toEqual([]);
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
