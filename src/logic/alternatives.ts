// Alternatives: same movement, same or other kind of resistance (SPEC 4.6).
import { similarity } from './estimate';
import type { Exercise, Resistance } from './types';

export interface Alternatives {
  /** Same movement pattern and kind of resistance, up to 5, best first. */
  sameKind: Exercise[];
  /** Same movement pattern, other equipment, up to 5, best first. */
  otherKind: Exercise[];
}

/** Kinds of resistance that say little about an exercise: matched by movement and muscles alone. */
const WEAK: Resistance[] = ['body weight', 'bands', 'other'];

const words = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
function sharedWords(a: Exercise, b: Exercise): number {
  const B = words(b.name);
  let n = 0;
  for (const w of words(a.name)) if (B.has(w)) n++;
  return n;
}

export function alternatives(target: Exercise, exercises: Exercise[]): Alternatives {
  const ranked = exercises
    .filter((e) => e.id !== target.id && !e.archived && e.pattern === target.pattern && target.pattern !== null)
    .map((e) => ({ e, score: similarity(target, e) }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || sharedWords(target, y.e) - sharedWords(target, x.e) || x.e.name.localeCompare(y.e.name))
    .map((x) => x.e);

  if (WEAK.includes(target.resistance)) {
    return { sameKind: ranked.slice(0, 5), otherKind: ranked.slice(5, 10) };
  }
  return {
    sameKind: ranked.filter((e) => e.resistance === target.resistance).slice(0, 5),
    otherKind: oneOfEachKindFirst(ranked.filter((e) => e.resistance !== target.resistance)).slice(0, 5),
  };
}

/** The best of each kind of resistance first, then the second best of each, and so on (barbell, dumbbell, cable…). */
function oneOfEachKindFirst(ranked: Exercise[]): Exercise[] {
  const groups = new Map<Resistance, Exercise[]>();
  for (const e of ranked) groups.set(e.resistance, [...(groups.get(e.resistance) ?? []), e]);
  const out: Exercise[] = [];
  for (let round = 0; out.length < ranked.length; round++) {
    for (const list of groups.values()) if (list[round]) out.push(list[round]);
  }
  return out;
}
