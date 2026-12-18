// Rest timer, break timer and the minimised bar (SPEC 4.1, 4.9).

export interface GapContext {
  /** Set on this gap by you. */
  gapS?: number | null;
  /** The same gap the last time you did this exercise. */
  sameGapLastTimeS?: number | null;
  /** The same gap in the saved workout. */
  routineGapS?: number | null;
  afterWarmup: boolean;
  warmupRestS: number;
  exerciseRestS?: number | null;
  defaultRestS: number;
}

/** How long the rest after a set is: first match wins (SPEC 4.1). */
export function restForGap(ctx: GapContext): number {
  const first = [ctx.gapS, ctx.sameGapLastTimeS, ctx.routineGapS, ctx.afterWarmup ? ctx.warmupRestS : null, ctx.exerciseRestS];
  return first.find((x): x is number => x !== null && x !== undefined) ?? ctx.defaultRestS;
}

/** Rest actually taken between consecutive logged sets, in seconds. */
export function restTaken(loggedAt: string[]): number[] {
  return loggedAt.slice(1).map((t, i) => Math.round((Date.parse(t) - Date.parse(loggedAt[i])) / 1000));
}

export function setAllGaps(gapCount: number, seconds: number): number[] {
  return Array.from({ length: gapCount }, () => seconds);
}

export interface Timer {
  endsAt: number; // epoch ms: a fixed end time, so pausing the app does not upset it
  notificationId: string | null;
}

/** Schedules and cancels the "rest over" alert (expo-notifications on the phone). */
export interface AlertScheduler {
  schedule(at: number): string;
  cancel(id: string): void;
}

export function startRest(now: number, seconds: number, alerts: AlertScheduler): Timer {
  const endsAt = now + seconds * 1000;
  return { endsAt, notificationId: alerts.schedule(endsAt) };
}

export function remainingS(timer: Timer, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/** ±15 s: moves the end time and the alert; never below now. */
export function adjustRest(timer: Timer, deltaS: number, now: number, alerts: AlertScheduler): Timer {
  if (timer.notificationId) alerts.cancel(timer.notificationId);
  const endsAt = Math.max(now, timer.endsAt + deltaS * 1000);
  return { endsAt, notificationId: endsAt > now ? alerts.schedule(endsAt) : null };
}

/** Skip: the timer ends now and its alert is cancelled. */
export function skipRest(timer: Timer, alerts: AlertScheduler): null {
  if (timer.notificationId) alerts.cancel(timer.notificationId);
  return null;
}

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** Compact bar or full view; compact until you choose otherwise, then remembered. */
export function restViewMode(store: KeyValueStore): 'compact' | 'full' {
  return store.get('rest_view') === 'full' ? 'full' : 'compact';
}

export function setRestViewMode(store: KeyValueStore, mode: 'compact' | 'full'): void {
  store.set('rest_view', mode);
}

export interface AppTimers {
  rest: Timer | null;
  break: Timer | null;
  minimised: boolean;
  activeWorkoutId: string | null;
}

/** Shrinks the active workout to the bar; timers carry on untouched. */
export function minimise(state: AppTimers): AppTimers {
  return { ...state, minimised: true };
}

/** The one timer the minimised bar shows: the rest over the break (SPEC 4.9). */
export function barTimer(state: AppTimers, now: number): { label: 'REST' | 'BREAK'; remainingS: number } | null {
  if (state.rest && remainingS(state.rest, now) > 0) return { label: 'REST', remainingS: remainingS(state.rest, now) };
  if (state.break) return { label: 'BREAK', remainingS: remainingS(state.break, now) };
  return null;
}

/** The break timer's floating pill hides while the workout is minimised. */
export function breakPillVisible(state: AppTimers): boolean {
  return !state.minimised && state.break !== null;
}

/** Only one active workout at a time. */
export function canStartWorkout(state: AppTimers): boolean {
  return state.activeWorkoutId === null;
}
