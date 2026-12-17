// Programs: blocks, weeks and days (SPEC 4.12).
import { notImplemented } from './notImplemented';

export interface ProgramDay {
  id: string;
  week: number;
  label: string;
  rest: boolean;
}

export interface Progress {
  /** Index into the program's days of the next day to do. */
  next: number;
  done: string[];
}

/** After finishing a day: the next workout day (rest days are passed over). */
export function afterFinish(days: ProgramDay[], progress: Progress, finishedDayId: string): Progress {
  return notImplemented('afterFinish', '4.12');
}

export function skipDay(days: ProgramDay[], progress: Progress): Progress {
  return notImplemented('skipDay', '4.12');
}

export function repeatDay(progress: Progress): Progress {
  return notImplemented('repeatDay', '4.12');
}

export function jumpTo(days: ProgramDay[], progress: Progress, dayId: string): Progress {
  return notImplemented('jumpTo', '4.12');
}

/** RIR = 10 − RPE; RPE 10 is failure (RIR 0). */
export function rpeToRir(rpe: number): number {
  return notImplemented('rpeToRir', '4.12');
}

export type Technique =
  | { kind: 'none' }
  | { kind: 'drop'; drops: number; percent: number | null }
  | { kind: 'rest_pause' }
  | { kind: 'partials' }
  | { kind: 'hold'; seconds: number }
  | { kind: 'text'; text: string };

/** A sheet's last-set technique as one of the app's set kinds; anything else is kept as text. */
export function parseTechnique(text: string): Technique {
  return notImplemented('parseTechnique', '4.12');
}
