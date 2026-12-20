// Averages and suggested starting weight (SPEC 4.3).
import type { Exercise, Resistance, SessionStat } from './types';

/** Starting factors per kind of resistance; your own ratios replace them (SPEC 4.3 step 3). */
export const STARTING_FACTORS: Partial<Record<Resistance, number>> = {
  barbell: 1.0,
  smith: 1.0,
  machine: 1.2,
  cable: 0.7,
  dumbbell: 0.4,
};

/** Where a kind's starting factor differs by movement pattern, e.g. one dumbbell overhead is half the barbell (SPEC 4.3 step 3). */
export const PATTERN_FACTORS: Partial<Record<Resistance, Record<string, number>>> = {
  dumbbell: { vertical_push: 0.5, elbow_flexion: 0.5 },
  cable: { horizontal_pull: 0.9 },
};

/** An isolation exercise moves this share of a compound one with the same muscles. */
export const ISOLATION_FACTOR = 0.45;

/** Exercises that move much more or less than others of their kind and pattern; 1 for the rest. */
export const LOAD_FACTORS: Record<string, number> = {
  Leg_Press: 1.5,
  Hack_Squat: 0.9,
  Incline_Dumbbell_Press: 0.8,
  Cable_Rope_Overhead_Triceps_Extension: 0.85,
};

/** Your own ratio between two kinds, e.g. { from: 'barbell', to: 'machine', ratio: 1.1 }. */
export interface PersonalRatio {
  from: Resistance;
  to: Resistance;
  ratio: number;
}

export interface Suggestion {
  weightKg: number;
  reps: number;
  quality: 'rough' | 'good';
  /**
   * The similar exercises it came from, best first, each with the whole ratio that converted it to the target, whether any
   * starting factor was in it, and whether its kind part was your own ratio.
   */
  sources: { exerciseId: string; date: string; ratio: number; startingGuess: boolean; ownRatio: boolean }[];
  usedStartingGuess: boolean;
}

/** Estimated one-rep max, Epley: weight × (1 + reps ÷ 30), from sets of 1 to 12 reps; null outside that. */
export function e1rm(weightKg: number, reps: number): number | null {
  if (!(weightKg > 0) || reps < 1 || reps > 12) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  const union = new Set([...A, ...B]).size;
  if (!union) return 0;
  let shared = 0;
  for (const x of A) if (B.has(x)) shared++;
  return shared / union;
}

/**
 * Similarity score between two exercises (SPEC 4.3 step 1): main muscles up to 3, other muscles up to 1,
 * same mechanic 1, same movement pattern 2, same kind of resistance 1. 0 when they cannot be compared:
 * they push or pull differently, or share no main muscle.
 */
export function similarity(a: Exercise, b: Exercise): number {
  if ((a.force ?? null) !== (b.force ?? null)) return 0;
  if (!a.primaryMuscles.some((m) => b.primaryMuscles.includes(m))) return 0;
  return (
    3 * jaccard(a.primaryMuscles, b.primaryMuscles) +
    jaccard(a.secondaryMuscles, b.secondaryMuscles) +
    (a.mechanic && a.mechanic === b.mechanic ? 1 : 0) +
    (a.pattern && a.pattern === b.pattern ? 2 : 0) +
    (a.resistance === b.resistance ? 1 : 0)
  );
}

/** An exercise's starting factor for its kind, by its movement pattern where that differs. */
export const kindFactor = (e: Exercise): number | undefined => PATTERN_FACTORS[e.resistance]?.[e.pattern ?? ''] ?? STARTING_FACTORS[e.resistance];
/** Everything in an exercise's factor beyond its kind: isolation and its own load factor. */
export const extraFactor = (e: Exercise): number => (e.mechanic === 'isolation' ? ISOLATION_FACTOR : 1) * (LOAD_FACTORS[e.id] ?? 1);

/** A pair scores at least this to set your own ratio, and the best match at least this for a "good" suggestion. */
const GOOD_SCORE = 5;
/** Kinds in a fixed order, so each pair of kinds has one direction. */
const KINDS = Object.keys(STARTING_FACTORS) as Resistance[];

const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

interface Strength {
  e1rmKg: number;
  reps: number;
  date: string;
}

/** Strength on one exercise: the average best e1RM and reps of its last 3 sessions with an e1RM (SPEC 4.3 step 2). */
function strengths(history: SessionStat[]): Map<string, Strength> {
  const sessions = new Map<string, SessionStat[]>();
  for (const s of history) if (s.bestE1rmKg !== null) sessions.set(s.exerciseId, [...(sessions.get(s.exerciseId) ?? []), s]);
  const out = new Map<string, Strength>();
  for (const [id, list] of sessions) {
    const recent = list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    out.set(id, { e1rmKg: mean(recent.map((s) => s.bestE1rmKg ?? 0)), reps: mean(recent.map((s) => s.avgReps)), date: recent[0].date });
  }
  return out;
}

/**
 * Your own ratios between kinds of resistance (SPEC 4.3 step 3): for every two exercises you have logged that are
 * of different kinds and score at least GOOD_SCORE together, the ratio of their strengths; the middle value per pair of kinds.
 */
export function personalRatios(history: SessionStat[], exercises: Exercise[]): PersonalRatio[] {
  const lookup = new Map(exercises.map((e) => [e.id, e]));
  const done = [...strengths(history)].flatMap(([id, strength]) => {
    const ex = lookup.get(id);
    return ex && KINDS.includes(ex.resistance) ? [{ ex, strength }] : [];
  });
  const ratios = new Map<string, { from: Resistance; to: Resistance; values: number[] }>();
  for (const a of done) {
    for (const b of done) {
      if (KINDS.indexOf(a.ex.resistance) >= KINDS.indexOf(b.ex.resistance) || similarity(a.ex, b.ex) < GOOD_SCORE) continue;
      const key = `${a.ex.resistance}>${b.ex.resistance}`;
      const entry = ratios.get(key) ?? { from: a.ex.resistance, to: b.ex.resistance, values: [] };
      entry.values.push((b.strength.e1rmKg / extraFactor(b.ex)) / (a.strength.e1rmKg / extraFactor(a.ex)));
      ratios.set(key, entry);
    }
  }
  return [...ratios.values()].map(({ from, to, values }) => ({ from, to, ratio: median(values) }));
}

/**
 * How strength on one exercise converts to another: the kind factor (your own ratio, either way round, beats the
 * starting factors; the same kind needs none) times the extra factors of isolation and load. Any starting factor is a guess.
 */
function conversion(from: Exercise, to: Exercise, personal: PersonalRatio[]): { ratio: number; startingGuess: boolean; ownRatio: boolean } | null {
  const extra = extraFactor(to) / extraFactor(from);
  const guessedExtra = extra !== 1;
  if (from.resistance === to.resistance) return { ratio: extra, startingGuess: guessedExtra, ownRatio: false };
  const mine = personal.find((p) => p.from === from.resistance && p.to === to.resistance);
  if (mine) return { ratio: mine.ratio * extra, startingGuess: guessedExtra, ownRatio: true };
  const reverse = personal.find((p) => p.from === to.resistance && p.to === from.resistance);
  if (reverse) return { ratio: extra / reverse.ratio, startingGuess: guessedExtra, ownRatio: true };
  const f = kindFactor(from);
  const t = kindFactor(to);
  return f && t ? { ratio: (t / f) * extra, startingGuess: true, ownRatio: false } : null;
}

/** A starting weight for an exercise you have not done, from similar ones you have (SPEC 4.3 steps 1–5); null if none qualifies. */
export function suggestWeight(
  target: Exercise,
  history: SessionStat[],
  exercises: Exercise[],
  options: { weightStepKg: number; personalRatios?: PersonalRatio[] },
): Suggestion | null {
  if (target.trackingType !== 'weight_reps' || !STARTING_FACTORS[target.resistance]) return null;
  const lookup = new Map(exercises.map((e) => [e.id, e]));
  const matches = [...strengths(history)]
    .flatMap(([id, strength]) => {
      const ex = lookup.get(id);
      if (!ex || id === target.id) return [];
      const score = similarity(target, ex);
      const conv = conversion(ex, target, options.personalRatios ?? []);
      return score > 0 && conv ? [{ id, score, strength, ...conv }] : [];
    })
    .sort((a, b) => b.score - a.score || b.strength.date.localeCompare(a.strength.date))
    .slice(0, 3);
  if (!matches.length) return null;

  const totalScore = matches.reduce((a, m) => a + m.score, 0);
  const e1rmKg = matches.reduce((a, m) => a + m.score * m.strength.e1rmKg * m.ratio, 0) / totalScore;
  const reps = Math.min(12, Math.max(1, Math.round(mean(matches.map((m) => m.strength.reps)))));
  const raw = reps === 1 ? e1rmKg : e1rmKg / (1 + reps / 30);
  const weightKg = Math.round(Math.floor(raw / options.weightStepKg + 1e-9) * options.weightStepKg * 100) / 100;
  if (weightKg <= 0) return null;

  const usedStartingGuess = matches.some((m) => m.startingGuess);
  return {
    weightKg,
    reps,
    quality: usedStartingGuess || matches[0].score < GOOD_SCORE ? 'rough' : 'good',
    sources: matches.map((m) => ({ exerciseId: m.id, date: m.strength.date, ratio: m.ratio, startingGuess: m.startingGuess, ownRatio: m.ownRatio })),
    usedStartingGuess,
  };
}
