import {
  adjustRest,
  barTimer,
  breakPillVisible,
  canStartWorkout,
  minimise,
  remainingS,
  restForGap,
  restTaken,
  restViewMode,
  setAllGaps,
  setRestViewMode,
  skipRest,
  startRest,
  type AlertScheduler,
  type AppTimers,
  type GapContext,
  type KeyValueStore,
} from './timers';

const base: GapContext = { afterWarmup: false, warmupRestS: 60, exerciseRestS: 120, defaultRestS: 90 };

function fakeAlerts() {
  const scheduled = new Map<string, number>();
  let n = 0;
  const alerts: AlertScheduler = {
    schedule: (at) => { const id = `n${++n}`; scheduled.set(id, at); return id; },
    cancel: (id) => { scheduled.delete(id); },
  };
  return { alerts, scheduled };
}

function memoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } };
}

describe('rest length per gap (SPEC 4.1), first match wins', () => {
  it('the value set on the gap', () => {
    expect(restForGap({ ...base, gapS: 180, sameGapLastTimeS: 150, routineGapS: 140 })).toBe(180);
  });
  it('then the same gap last time', () => {
    expect(restForGap({ ...base, sameGapLastTimeS: 150, routineGapS: 140 })).toBe(150);
  });
  it('then the same gap in the saved workout', () => {
    expect(restForGap({ ...base, routineGapS: 140 })).toBe(140);
  });
  it('then the warm-up rest after a warm-up', () => {
    expect(restForGap({ ...base, afterWarmup: true })).toBe(60);
  });
  it("then the exercise's rest", () => {
    expect(restForGap(base)).toBe(120);
  });
  it('then your default', () => {
    expect(restForGap({ ...base, exerciseRestS: null })).toBe(90);
  });
});

describe('gaps', () => {
  it('Set all gaps gives every gap the same rest', () => {
    expect(setAllGaps(3, 150)).toEqual([150, 150, 150]);
  });
  it('rest taken comes from the times sets were logged', () => {
    expect(restTaken(['2026-12-17T18:00:00Z', '2026-12-17T18:01:05Z', '2026-12-17T18:03:35Z'])).toEqual([65, 150]);
  });
});

describe('the running rest timer', () => {
  const t0 = Date.parse('2026-12-17T18:00:00Z');

  it('counts to a fixed end time, so a paused app does not upset it', () => {
    const { alerts } = fakeAlerts();
    const timer = startRest(t0, 90, alerts);
    expect(remainingS(timer, t0 + 30_000)).toBe(60);
    expect(remainingS(timer, t0 + 10 * 60_000)).toBe(0); // app was in the background for 10 minutes
  });

  it('±15 s moves the end and the alert, never below now', () => {
    const { alerts, scheduled } = fakeAlerts();
    let timer = startRest(t0, 90, alerts);
    timer = adjustRest(timer, 15, t0, alerts);
    expect(remainingS(timer, t0)).toBe(105);
    expect([...scheduled.values()]).toEqual([t0 + 105_000]);
    timer = adjustRest(timer, -15 * 10, t0, alerts);
    expect(remainingS(timer, t0)).toBe(0);
  });

  it('Skip cancels the notification', () => {
    const { alerts, scheduled } = fakeAlerts();
    const timer = startRest(t0, 90, alerts);
    expect(scheduled.size).toBe(1);
    skipRest(timer, alerts);
    expect(scheduled.size).toBe(0);
  });

  it('compact by default, and the choice is remembered', () => {
    const store = memoryStore();
    expect(restViewMode(store)).toBe('compact');
    setRestViewMode(store, 'full');
    expect(restViewMode(store)).toBe('full');
  });
});

describe('minimising (SPEC 4.9)', () => {
  const t0 = Date.parse('2026-12-17T18:00:00Z');
  const running: AppTimers = {
    rest: { endsAt: t0 + 84_000, notificationId: 'n1' },
    break: { endsAt: t0 + 161_000, notificationId: 'n2' },
    minimised: false,
    activeWorkoutId: 'w1',
  };

  it('keeps timers running', () => {
    const m = minimise(running);
    expect(m.minimised).toBe(true);
    expect(m.rest).toEqual(running.rest);
    expect(m.break).toEqual(running.break);
  });

  it('the bar shows the rest over the break, then the break once the rest ends', () => {
    const m = minimise(running);
    expect(barTimer(m, t0)).toEqual({ label: 'REST', remainingS: 84 });
    expect(barTimer({ ...m, rest: null }, t0)).toEqual({ label: 'BREAK', remainingS: 161 });
  });

  it('hides the break pill while minimised', () => {
    expect(breakPillVisible(minimise(running))).toBe(false);
  });

  it('a second workout cannot start', () => {
    expect(canStartWorkout(running)).toBe(false);
    expect(canStartWorkout({ ...running, activeWorkoutId: null })).toBe(true);
  });
});
