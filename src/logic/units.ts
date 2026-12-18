// Metric and imperial swap (SPEC 4.16, section 5 Units). Stored: kg and metres. Shown: your unit.

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';

export const LB_PER_KG = 1 / 0.45359237;

const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;

export interface UnitSettings {
  weight: WeightUnit;
  distance: DistanceUnit;
  stepKg: number; // 2.5 to start
  stepLb: number; // 5 to start
}

/** A weight typed in `unit`, as stored: kg to two decimals. */
export function toStoredKg(value: number, unit: WeightUnit): number {
  return round(unit === 'kg' ? value : value / LB_PER_KG, 2);
}

/** A stored weight in `unit`, exact to one decimal (history, Previous, averages). */
export function showWeight(kg: number, unit: WeightUnit): number {
  return round(unit === 'kg' ? kg : kg * LB_PER_KG, 1);
}

/** Text for a weight: one decimal, no trailing ".0" ("220.5 lb", "100 kg"). */
export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${showWeight(kg, unit)} ${unit}`;
}

/** A planned weight pre-filled from last time or a suggestion: nearest step in `unit`. */
export function prefillWeight(kg: number, unit: WeightUnit, settings: UnitSettings): number {
  const step = unit === 'kg' ? settings.stepKg : settings.stepLb;
  const value = unit === 'kg' ? kg : kg * LB_PER_KG;
  return round(Math.round(value / step) * step, 2);
}

/** The unit an exercise shows in: its own if set, else the app's. */
export function unitFor(settings: UnitSettings, exerciseUnit?: WeightUnit | null): WeightUnit {
  return exerciseUnit ?? settings.weight;
}

/** A distance in metres, shown in km or mi to two decimals. */
export function showDistance(metres: number, unit: DistanceUnit): number {
  return round(unit === 'km' ? metres / 1000 : metres / 1609.344, 2);
}

/**
 * The starting units, with no question asked: the phone's measurement system if known,
 * else the region of the language tag (US, Liberia, Myanmar imperial), else metric.
 */
export function startingUnits(input: { measurementSystem?: 'metric' | 'us' | 'uk' | null; languageTag?: string | null }): {
  weight: WeightUnit;
  distance: DistanceUnit;
} {
  const imperial = { weight: 'lb', distance: 'mi' } as const;
  const metric = { weight: 'kg', distance: 'km' } as const;
  if (input.measurementSystem === 'us') return imperial;
  if (input.measurementSystem === 'metric' || input.measurementSystem === 'uk') return metric;
  const region = input.languageTag?.split(/[-_]/).pop()?.toUpperCase();
  return region && ['US', 'LR', 'MM'].includes(region) ? imperial : metric;
}
