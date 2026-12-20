import { averages, sessionStats } from './history';
import type { PlannedSet, Workout } from './workout';

const set = (id: string, weightKg: number, reps: number, extra: Partial<PlannedSet> = {}): PlannedSet => ({ id, kind: 'normal', weightKg, reps, logged: true, ...extra });

function workout(id: string, day: string, sets: PlannedSet[], finished = true): Workout {
  return {
    id,
    startedAt: `${day}T18:00:00Z`,
    finishedAt: finished ? `${day}T19:00:00Z` : null,
    exercises: [{ id: `${id}-e`, exerciseId: 'bench', supersetGroup: null, restS: null, sets }],
  };
}

describe('session summaries (SPEC 4.3, 6)', () => {
  it('one row per exercise per finished workout, from logged working sets only', () => {
    const w = workout('a', '2026-12-01', [
      set('w', 40, 10, { isWarmup: true }),
      set('1', 100, 8),
      set('2', 100, 6),
      set('3', 120, 5, { logged: false }),
    ]);
    expect(sessionStats([w])).toEqual([
      { exerciseId: 'bench', date: '2026-12-01T18:00:00Z', workingSets: 2, avgReps: 7, avgWeightKg: 100, topWeightKg: 100, bestE1rmKg: 100 * (1 + 8 / 30), volumeKg: 1400 },
    ]);
  });

  it('leaves out unfinished workouts and exercises with nothing logged', () => {
    const running = workout('b', '2026-12-02', [set('1', 100, 8)], false);
    const nothing = workout('c', '2026-12-03', [set('1', 100, 8, { logged: false })]);
    expect(sessionStats([running, nothing])).toEqual([]);
  });

  it('a set logged without reps is not a working set', () => {
    const w = workout('e', '2026-12-05', [set('1', 100, 8), { id: '2', kind: 'normal', weightKg: null, reps: null, logged: true }]);
    expect(sessionStats([w])[0]).toMatchObject({ workingSets: 1, avgReps: 8, avgWeightKg: 100 });
  });

  it('a drop set adds volume but not working sets', () => {
    const w = workout('d', '2026-12-04', [set('t', 100, 8), set('d1', 75, 6, { kind: 'drop', parentSetId: 't' })]);
    const [s] = sessionStats([w]);
    expect(s.workingSets).toBe(1);
    expect(s.volumeKg).toBe(800 + 450);
  });
});

describe('averages on an exercise (SPEC 4.3)', () => {
  const days = ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06'];
  const stats = sessionStats(days.map((d, i) => workout(`w${i}`, d, [set(`${i}a`, 80 + i * 4, 8), set(`${i}b`, 80 + i * 4, 6)])));

  it('averages the last 5 sessions, newest first, and keeps the best e1RM of all', () => {
    const a = averages(stats, 'bench');
    expect(a).not.toBeNull();
    expect(a?.sessions).toBe(5);
    expect(a?.avgSets).toBe(2);
    expect(a?.avgReps).toBe(7);
    expect(a?.avgWeightKg).toBe(92); // 84, 88, 92, 96, 100
    expect(a?.bestE1rmKg).toBeCloseTo(100 * (1 + 8 / 30), 5);
    expect(a?.lastDate).toBe('2026-12-06T18:00:00Z');
  });

  it('is null for an exercise never done', () => {
    expect(averages(stats, 'squat')).toBeNull();
  });
});
