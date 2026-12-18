// Numbers on screen in your unit (SPEC 4.16): stored kg in, text out.
import { showWeight, type WeightUnit } from '@/logic/units';
import type { PlannedSet } from '@/logic/workout';

export const weightText = (kg: number | null | undefined, unit: WeightUnit) => (kg == null ? '—' : String(showWeight(kg, unit)));
export const repsText = (reps: number | null | undefined) => (reps == null ? '—' : String(reps));
export const previousText = (s: PlannedSet | undefined, unit: WeightUnit) => (s && s.weightKg != null && s.reps != null ? `${weightText(s.weightKg, unit)} × ${s.reps}` : '—');

/** Tonnes above 1,000 kg ("6.2 t"), else kg; in lb as plain pounds. */
export function volumeText(kg: number, unit: WeightUnit): string {
  if (unit === 'lb') return `${Math.round(showWeight(kg, 'lb')).toLocaleString('en')} lb`;
  return kg >= 1000 ? `${(kg / 1000).toFixed(1)} t` : `${Math.round(kg)} kg`;
}
