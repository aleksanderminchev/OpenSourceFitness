// Metric and imperial swap (SPEC 4.16, section 5 Units). Stored: kg and metres. Shown: your unit.
import { notImplemented } from './notImplemented';

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';

export const LB_PER_KG = 1 / 0.45359237;

export interface UnitSettings {
  weight: WeightUnit;
  distance: DistanceUnit;
  stepKg: number; // 2.5 to start
  stepLb: number; // 5 to start
}

/** A weight typed in `unit`, as stored: kg to two decimals. */
export function toStoredKg(value: number, unit: WeightUnit): number {
  return notImplemented('toStoredKg', '4.16');
}

/** A stored weight in `unit`, exact to one decimal (history, Previous, averages). */
export function showWeight(kg: number, unit: WeightUnit): number {
  return notImplemented('showWeight', '4.16');
}

/** Text for a weight: one decimal, no trailing ".0" ("220.5 lb", "100 kg"). */
export function formatWeight(kg: number, unit: WeightUnit): string {
  return notImplemented('formatWeight', '4.16');
}

/** A planned weight pre-filled from last time or a suggestion: nearest step in `unit`. */
export function prefillWeight(kg: number, unit: WeightUnit, settings: UnitSettings): number {
  return notImplemented('prefillWeight', '4.16');
}

/** The unit an exercise shows in: its own if set, else the app's. */
export function unitFor(settings: UnitSettings, exerciseUnit?: WeightUnit | null): WeightUnit {
  return notImplemented('unitFor', '4.16');
}

/** A distance in metres, shown in km or mi to two decimals. */
export function showDistance(metres: number, unit: DistanceUnit): number {
  return notImplemented('showDistance', '4.16');
}

/**
 * The starting units, with no question asked: the phone's measurement system if known,
 * else the region of the language tag (US, Liberia, Myanmar imperial), else metric.
 */
export function startingUnits(input: { measurementSystem?: 'metric' | 'us' | 'uk' | null; languageTag?: string | null }): {
  weight: WeightUnit;
  distance: DistanceUnit;
} {
  return notImplemented('startingUnits', '4.16');
}
