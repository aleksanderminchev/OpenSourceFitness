// What an exercise shows when you add it or open its page: your averages, a suggested start, or nothing (SPEC 4.3).
import { extraFactor, ISOLATION_FACTOR, kindFactor, LOAD_FACTORS, personalRatios, suggestWeight, type Suggestion } from '@/logic/estimate';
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

/** An exercise's factors beyond its kind, as words: "isolation 0.45", "Leg Press load 1.5". */
function extras(e: Exercise): string[] {
  const load = LOAD_FACTORS[e.id];
  return [e.mechanic === 'isolation' ? `isolation ${num(ISOLATION_FACTOR)}` : null, load ? `${e.name} load ${num(load)}` : null].filter((x): x is string => x !== null);
}

/** Where a suggestion came from: the exercise, its day, and each factor that converted it to the target (SPEC 4.3). */
export function sourceText(source: Suggestion['sources'][number], target: Exercise, exercises: Exercise[]): string {
  const from = exercises.find((e) => e.id === source.exerciseId);
  const head = `from ${from?.name ?? source.exerciseId} (${shortDate(source.date)})`;
  if (!from) return head;
  const toExtras = extras(target);
  const fromExtras = extras(from);
  const shared = toExtras.filter((x) => fromExtras.includes(x));
  const parts: string[] = [];
  if (from.resistance !== target.resistance) {
    const fromFactor = kindFactor(from) ?? 1;
    const ownRatio = source.ratio / (extraFactor(target) / extraFactor(from));
    parts.push(source.ownRatio
      ? `your ${from.resistance} to ${target.resistance} ratio ${num(ownRatio)}`
      : `${target.resistance} factor ${num(kindFactor(target) ?? 1)}${fromFactor === 1 ? '' : ` ÷ ${from.resistance} ${num(fromFactor)}`}`);
  }
  parts.push(...toExtras.filter((x) => !shared.includes(x)), ...fromExtras.filter((x) => !shared.includes(x)).map((x) => `÷ ${x}`));
  if (source.startingGuess) parts.push('starting guess');
  return parts.length ? `${head} · ${parts.join(', ')}` : head;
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
