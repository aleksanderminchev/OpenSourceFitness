// History calendar (SPEC 4.4).
import { notImplemented } from './notImplemented';

export interface DayCell {
  date: string; // YYYY-MM-DD
  inMonth: boolean;
}

/** The weeks of a month (1–12), padded with days of the months around it. */
export function monthGrid(year: number, month: number, weekStartsOn: 0 | 1): DayCell[][] {
  return notImplemented('monthGrid', '4.4');
}

/** The calendar day a workout belongs to: its start time in the phone's time zone. */
export function dayKey(startedAt: string, timeZone: string): string {
  return notImplemented('dayKey', '4.4');
}

/** Workouts grouped by day for one month; days without workouts are absent. */
export function workoutsByDay<T extends { startedAt: string }>(
  workouts: T[],
  year: number,
  month: number,
  timeZone: string,
): Record<string, T[]> {
  return notImplemented('workoutsByDay', '4.4');
}
