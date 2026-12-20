// What an exercise shows when you add it or open its page: your averages, a suggested start, or nothing (SPEC 4.3).
import { personalRatios, STARTING_FACTORS, suggestWeight, type Suggestion } from '@/logic/estimate';
import { averages } from '@/logic/history';
import type { Exercise, SessionStat } from '@/logic/types';
import { LB_PER_KG, showWeight, type WeightUnit } from '@/logic/units';

export type Guide =
  | { kind: 'averages'; line: string; detail: string }
  | { kind: 'suggestion'; line: string; detail: string; quality: Suggestion['quality']; weight: number; reps: number };

const num = (x: number) => String(Math.round(x * 100) / 100);

/** "1 Dec", on the day the workout started where you are. */
function shortDate(iso: string): string {
  return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Where a suggestion came from: the exercise, its day, and how it was converted to the target's kind. */
export function sourceText(source: Suggestion['sources'][number], target: Exercise, exercises: Exercise[]): string {
  const from = exercises.find((e) => e.id === source.exerciseId);
  const head = `from ${from?.name ?? source.exerciseId} (${shortDate(source.date)})`;
  if (!from || from.resistance === target.resistance) return head;
  if (!source.startingGuess) return `${head} · your ${from.resistance} to ${target.resistance} ratio ${num(source.ratio)}`;
  const fromFactor = STARTING_FACTORS[from.resistance] ?? 1;
  const factor = `${target.resistance} factor ${num(STARTING_FACTORS[target.resistance] ?? 1)}`;
  return `${head} · ${fromFactor === 1 ? factor : `${factor} ÷ ${from.resistance} ${num(fromFactor)}`}, starting guess`;
}

/**
 * Averages if you have done an exercise, else a suggestion from similar ones, in `unit`; null if neither.
 * Your own ratios are worked out once, and each answer is kept, so a long list can ask on every render.
 */
export function guidesFrom(stats: SessionStat[], exercises: Exercise[], steps: { stepKg: number; stepLb: number }) {
  const ratios = personalRatios(stats, exercises);
  const cache = new Map<string, Guide | null>();
  const work = (ex: Exercise, unit: WeightUnit): Guide | null => {
    const a = averages(stats, ex.id);
    if (a) {
      const e1rm = a.bestE1rmKg === null ? null : `Best e1RM ${showWeight(a.bestE1rmKg, unit)} ${unit}`;
      const span = `last ${a.sessions} ${a.sessions === 1 ? 'session' : 'sessions'}`;
      return {
        kind: 'averages',
        line: `${Math.round(a.avgSets)} sets${a.avgWeightKg > 0 ? ` · ${showWeight(a.avgWeightKg, unit)} ${unit}` : ''} × ${Math.round(a.avgReps)}`,
        detail: [e1rm, span].filter(Boolean).join(' · '),
      };
    }
    const weightStepKg = unit === 'kg' ? steps.stepKg : steps.stepLb / LB_PER_KG;
    const s = suggestWeight(ex, stats, exercises, { weightStepKg, personalRatios: ratios });
    if (!s) return null;
    const weight = showWeight(s.weightKg, unit);
    return { kind: 'suggestion', line: `≈${weight} ${unit} × ${s.reps}`, detail: sourceText(s.sources[0], ex, exercises), quality: s.quality, weight, reps: s.reps };
  };
  return (ex: Exercise, unit: WeightUnit): Guide | null => {
    const key = `${ex.id}:${unit}`;
    if (!cache.has(key)) cache.set(key, work(ex, unit));
    return cache.get(key) ?? null;
  };
}

export function guideFor(ex: Exercise, stats: SessionStat[], exercises: Exercise[], steps: { stepKg: number; stepLb: number }, unit: WeightUnit): Guide | null {
  return guidesFrom(stats, exercises, steps)(ex, unit);
}
