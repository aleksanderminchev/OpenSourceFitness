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
    expect(s?.sources).toEqual([{ exerciseId: bench.id, date: '2026-12-01', ratio: 1.2, startingGuess: true, ownRatio: false }]);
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

describe('factors beyond the kind of resistance (SPEC 4.3 step 3)', () => {
  const step = { weightStepKg: 2.5 };

  it('an isolation exercise from a compound one is scaled by 0.45, as a guess', () => {
    // Pec deck from bench: 126.67 × 1.2 × 0.45 = 68.4; ÷ 1.2667 = 54 → 52.5
    const s = suggestWeight(byId('Butterfly'), benchHistory, catalogue, step);
    expect(s?.weightKg).toBe(52.5);
    expect(s?.quality).toBe('rough');
  });

  it('dumbbells on an overhead press take 0.5 of the barbell, not 0.4', () => {
    // 72 × 0.5 ÷ 1.2667 = 28.4 → 27.5
    expect(suggestWeight(byId('Dumbbell_Shoulder_Press'), sessions('Standing_Military_Press', 72), catalogue, step)?.weightKg).toBe(27.5);
  });

  it('a cable row is 0.9 of a barbell row', () => {
    // 93.33 ÷ 0.9 ÷ 1.2667 = 81.9 → 80
    expect(suggestWeight(byId('Bent_Over_Barbell_Row'), sessions('Seated_Cable_Rows', 93.33), catalogue, step)?.weightKg).toBe(80);
  });

  it('an exercise with its own load factor: leg press 1.5, hack squat 0.9', () => {
    const squat = sessions('Barbell_Squat', 126.67);
    // 126.67 × 1.2 × 1.5 ÷ 1.2667 = 180; × 1.2 × 0.9 ÷ 1.2667 = 108 → 107.5
    expect(suggestWeight(byId('Leg_Press'), squat, catalogue, step)?.weightKg).toBe(180);
    expect(suggestWeight(byId('Hack_Squat'), squat, catalogue, step)?.weightKg).toBe(107.5);
  });

  it('a load factor is a guess even within the same kind', () => {
    const s = suggestWeight(byId('Incline_Dumbbell_Press'), sessions('Dumbbell_Bench_Press', 50.67), catalogue, step);
    // 50.67 × 0.8 ÷ 1.2667 = 32 → 30
    expect(s?.weightKg).toBe(30);
    expect(s?.usedStartingGuess).toBe(true);
  });

  it('your own ratio replaces only the kind factor; the load factor stays', () => {
    // 126.67 × 1.1 × 1.5 ÷ 1.2667 = 165
    const s = suggestWeight(byId('Leg_Press'), sessions('Barbell_Squat', 126.67), catalogue, { ...step, personalRatios: [{ from: 'barbell', to: 'machine', ratio: 1.1 }] });
    expect(s?.weightKg).toBe(165);
  });

  it('your own ratio leaves the load factors out', () => {
    // Squat 126.67 and leg press 228 (1.5 × 1.2 × the squat): the barbell-to-machine ratio is 1.2
    const ratios = personalRatios([...sessions('Barbell_Squat', 126.67), ...sessions('Leg_Press', 228)], catalogue);
    expect(ratios).toHaveLength(1);
    expect(ratios[0].ratio).toBeCloseTo(1.2, 2);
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
