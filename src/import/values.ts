// Reading the values found in plan spreadsheets (SPEC 4.13).
import { notImplemented } from '@/logic/notImplemented';

export interface Range {
  min: number;
  max: number;
}

/** "3-5 min", "2–3 min", "90 s", "1:30" → seconds. Null for "N/A", "-" or empty. */
export function parseRest(text: string): Range | null {
  return notImplemented('parseRest', '4.13');
}

export type Reps =
  | { kind: 'range'; min: number; max: number; perSide: boolean }
  | { kind: 'amrap' }
  | { kind: 'time'; seconds: number };

/** "8-10", "8–10", "10/side", "AMRAP", "30 sec". */
export function parseReps(text: string): Reps | null {
  return notImplemented('parseReps', '4.13');
}

/** "2.0" → 2, "2,5" → 2.5 (decimal comma), "N/A" → null. */
export function parseNumber(text: string): number | null {
  return notImplemented('parseNumber', '4.13');
}

/** RIR: "1", "~1", "0-1"; or RPE "@8" / "RPE 8" turned into RIR. */
export function parseRir(text: string): Range | null {
  return notImplemented('parseRir', '4.13');
}

/** A range Excel turned into a date, read back as its number format displays it: 8 June with `m\-d` → "6-8". */
export function rangeFromExcelDate(date: Date, numberFormat: string): string | null {
  return notImplemented('rangeFromExcelDate', '4.13');
}

export interface Weight {
  value: number;
  unit: 'kg' | 'lb' | null;
}

/** "185 lb", "80kg", "82.5", "135 lbs". */
export function parseWeight(text: string): Weight | null {
  return notImplemented('parseWeight', '4.13');
}

/** A weight from a file in the person's unit: converted when the units differ (lb → kg to 0.5 kg, kg → lb to 1 lb). */
export function importWeight(w: Weight, fileUnit: 'kg' | 'lb' | null, setting: 'kg' | 'lb'): number {
  return notImplemented('importWeight', '4.13');
}
