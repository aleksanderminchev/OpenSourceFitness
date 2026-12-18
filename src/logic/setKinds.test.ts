import { dropWeights, exerciseStats, pastFailure, pauseRemainingS, pausing, restAfter } from './setKinds';
import type { LoggedSet } from './types';
import type { PlannedSet } from './workout';

// A lateral raise: top set to failure, two drops, plus 3 partials on the top set.
const dropSet: LoggedSet[] = [
  { id: 't', kind: 'normal', weightKg: 14, reps: 10, toFailure: true, partialReps: 3 },
  { id: 'd1', kind: 'drop', parentSetId: 't', weightKg: 10, reps: 8 },
  { id: 'd2', kind: 'drop', parentSetId: 't', weightKg: 7.5, reps: 6 },
];

describe('drop sets (SPEC 4.8)', () => {
  it('drops 25 %, rounded down to 2.5 kg: 14 → 10 → 7.5', () => {
    expect(dropWeights(14, 25, 2.5, 2)).toEqual([10, 7.5]);
  });
  it('drops 20 %: 14 → 10 → 7.5', () => {
    expect(dropWeights(14, 20, 2.5, 2)).toEqual([10, 7.5]);
  });
  it('drops 30 %: 14 → 7.5 → 5', () => {
    expect(dropWeights(14, 30, 2.5, 2)).toEqual([7.5, 5]);
  });
  it('no rest timer between drops, one after the last', () => {
    expect([0, 1, 2].map((i) => restAfter(dropSet, i))).toEqual([false, false, true]);
  });
});

describe('rest-pause sets (SPEC 4.8)', () => {
  const t0 = Date.parse('2026-12-17T18:00:00Z');
  it('the pause counts down from 15 s', () => {
    expect(pauseRemainingS(t0, 15, t0 + 6_000)).toBe(9);
    expect(pauseRemainingS(t0, 15, t0 + 20_000)).toBe(0);
  });
  it('never shows more than the pause, even when the clock lags the logged time', () => {
    expect(pauseRemainingS(t0, 15, t0 - 400)).toBe(15);
  });
  it('the pause runs after a logged set whose next row is its unlogged mini-set', () => {
    const rp: PlannedSet[] = [
      { id: 't', kind: 'normal', weightKg: 40, reps: 12, toFailure: true, logged: true, loggedAt: '2026-12-17T18:00:00Z' },
      { id: 'm1', kind: 'rest_pause', parentSetId: 't', weightKg: 40, reps: null },
      { id: 'm2', kind: 'rest_pause', parentSetId: 't', weightKg: 40, reps: null },
      { id: 'n', kind: 'normal', weightKg: 40, reps: 12 },
    ];
    expect(pausing(rp)).toEqual({ afterSetId: 't', startedAt: t0 });
    rp[1] = { ...rp[1], logged: true, loggedAt: '2026-12-17T18:00:30Z' };
    expect(pausing(rp)).toEqual({ afterSetId: 'm1', startedAt: t0 + 30_000 });
    rp[2] = { ...rp[2], logged: true, loggedAt: '2026-12-17T18:01:00Z' };
    expect(pausing(rp)).toBeNull();
  });
  it('no pause before a drop, or before a mini-set of another set', () => {
    expect(pausing([
      { id: 't', kind: 'normal', weightKg: 14, reps: 10, logged: true, loggedAt: '2026-12-17T18:00:00Z' },
      { id: 'd1', kind: 'drop', parentSetId: 't', weightKg: 10, reps: 8 },
    ])).toBeNull();
    expect(pausing([{ id: 't', kind: 'normal', weightKg: 40, reps: 12 }, { id: 'm1', kind: 'rest_pause', parentSetId: 't', weightKg: 40, reps: null }])).toBeNull();
  });
  it('no rest timer between mini-sets, one after the last', () => {
    const rp: LoggedSet[] = [
      { id: 't', kind: 'normal', weightKg: 40, reps: 12, toFailure: true },
      { id: 'm1', kind: 'rest_pause', parentSetId: 't', weightKg: 40, reps: 4 },
      { id: 'm2', kind: 'rest_pause', parentSetId: 't', weightKg: 40, reps: 3 },
    ];
    expect([0, 1, 2].map((i) => restAfter(rp, i))).toEqual([false, false, true]);
  });
});

describe('past failure and statistics (SPEC 4.8)', () => {
  it('past failure = drop reps + mini-set reps + partials', () => {
    expect(pastFailure(dropSet)).toEqual({ drops: 14, miniSets: 0, partials: 3, total: 17 });
  });

  it('averages and e1RM use top sets only; volume counts all', () => {
    const s = exerciseStats(dropSet);
    expect(s.workingSets).toBe(1);
    expect(s.avgReps).toBe(10);
    expect(s.topWeightKg).toBe(14);
    expect(s.bestE1rmKg).toBeCloseTo(14 * (1 + 10 / 30), 5);
    expect(s.volumeKg).toBe(14 * 10 + 10 * 8 + 7.5 * 6);
  });

  it('warm-ups are left out of everything but nothing else', () => {
    const s = exerciseStats([{ id: 'w', kind: 'normal', weightKg: 6, reps: 15, isWarmup: true }, ...dropSet]);
    expect(s.workingSets).toBe(1);
  });
});
