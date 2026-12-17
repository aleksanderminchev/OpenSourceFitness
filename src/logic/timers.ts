// Rest timer, break timer and the minimised bar (SPEC 4.1, 4.9).
import { notImplemented } from './notImplemented';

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
  return notImplemented('restForGap', '4.1');
}

/** Rest actually taken between consecutive logged sets, in seconds. */
export function restTaken(loggedAt: string[]): number[] {
  return notImplemented('restTaken', '4.1');
}

/** Gives every gap of an exercise the same rest. */
export function setAllGaps(gapCount: number, seconds: number): number[] {
  return notImplemented('setAllGaps', '4.1');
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
  return notImplemented('startRest', '4.1');
}

export function remainingS(timer: Timer, now: number): number {
  return notImplemented('remainingS', '4.1');
}

/** ±15 s: moves the end time and the alert; never below now. */
export function adjustRest(timer: Timer, deltaS: number, now: number, alerts: AlertScheduler): Timer {
  return notImplemented('adjustRest', '4.1');
}

/** Skip: the timer ends now and its alert is cancelled. */
export function skipRest(timer: Timer, alerts: AlertScheduler): null {
  return notImplemented('skipRest', '4.1');
}

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** Compact bar or full view; compact until you choose otherwise, then remembered. */
export function restViewMode(store: KeyValueStore): 'compact' | 'full' {
  return notImplemented('restViewMode', '4.1');
}

export function setRestViewMode(store: KeyValueStore, mode: 'compact' | 'full'): void {
  return notImplemented('setRestViewMode', '4.1');
}

export interface AppTimers {
  rest: Timer | null;
  break: Timer | null;
  minimised: boolean;
  activeWorkoutId: string | null;
}

/** Shrinks the active workout to the bar; timers carry on untouched. */
export function minimise(state: AppTimers): AppTimers {
  return notImplemented('minimise', '4.9');
}

/** The one timer the minimised bar shows: the rest over the break (SPEC 4.9). */
export function barTimer(state: AppTimers, now: number): { label: 'REST' | 'BREAK'; remainingS: number } | null {
  return notImplemented('barTimer', '4.9');
}

/** The break timer's floating pill hides while the workout is minimised. */
export function breakPillVisible(state: AppTimers): boolean {
  return notImplemented('breakPillVisible', '4.9');
}

/** Only one active workout at a time. */
export function canStartWorkout(state: AppTimers): boolean {
  return notImplemented('canStartWorkout', '4.9');
}
