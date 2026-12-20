// Drop sets, rest-pause sets and the past-failure counter (SPEC 4.8).
import { e1rm } from './estimate';
import type { LoggedSet } from './types';
import type { PlannedSet } from './workout';

/** Suggested drop weights: each one `percent` below the previous, rounded down to the step. */
export function dropWeights(topKg: number, percent: number, stepKg: number, count: number): number[] {
  const out: number[] = [];
  let w = topKg;
  for (let i = 0; i < count; i++) {
    w = Math.round(Math.floor((w * (1 - percent / 100)) / stepKg + 1e-9) * stepKg * 100) / 100;
    out.push(w);
  }
  return out;
}

/** Whether the rest timer runs after this set: not between drops or mini-sets, only after the last. */
export function restAfter(sets: LoggedSet[], index: number): boolean {
  const next = sets[index + 1];
  if (!next) return true;
  const chain = sets[index].parentSetId ?? sets[index].id;
  return !(next.kind !== 'normal' && next.parentSetId === chain);
}

export function pauseRemainingS(startedAt: number, pauseS: number, now: number): number {
  return Math.min(pauseS, Math.max(0, Math.ceil(pauseS - (now - startedAt) / 1000)));
}

/**
 * The rest-pause pause that is running (SPEC 4.8): after a logged set whose next row is its own unlogged mini-set.
 * Counted from that set's logged time, so it survives the app being closed.
 */
export function pausing(sets: PlannedSet[]): { afterSetId: string; startedAt: number } | null {
  for (let i = 0; i < sets.length - 1; i++) {
    const s = sets[i];
    const next = sets[i + 1];
    if (!s.logged || !s.loggedAt || next.logged || next.kind !== 'rest_pause') continue;
    if (next.parentSetId === (s.parentSetId ?? s.id)) return { afterSetId: s.id, startedAt: Date.parse(s.loggedAt) };
  }
  return null;
}

export interface PastFailure {
  drops: number;
  miniSets: number;
  partials: number;
  total: number;
}

/** Reps past failure: drop reps + mini-set reps + partials. */
export function pastFailure(sets: LoggedSet[]): PastFailure {
  const sum = (xs: LoggedSet[]) => xs.reduce((a, s) => a + (s.reps ?? 0), 0);
  const drops = sum(sets.filter((s) => s.kind === 'drop'));
  const miniSets = sum(sets.filter((s) => s.kind === 'rest_pause'));
  const partials = sets.reduce((a, s) => a + (s.partialReps ?? 0), 0);
  return { drops, miniSets, partials, total: drops + miniSets + partials };
}

export interface ExerciseStats {
  workingSets: number;
  avgReps: number;
  avgWeightKg: number;
  topWeightKg: number;
  bestE1rmKg: number | null;
  volumeKg: number;
}

/** Averages and e1RM from top sets with reps only; volume counts every drop and mini-set; warm-ups left out. */
export function exerciseStats(sets: LoggedSet[]): ExerciseStats {
  const work = sets.filter((s) => !s.isWarmup);
  const top = work.filter((s) => s.kind === 'normal' && (s.reps ?? 0) > 0);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
  const e1rms = top.map((s) => (s.weightKg != null && s.reps != null ? e1rm(s.weightKg, s.reps) : null)).filter((x): x is number => x !== null);
  return {
    workingSets: top.length,
    avgReps: mean(top.map((s) => s.reps ?? 0)),
    avgWeightKg: mean(top.map((s) => s.weightKg ?? 0)),
    topWeightKg: Math.max(0, ...top.map((s) => s.weightKg ?? 0)),
    bestE1rmKg: e1rms.length ? Math.max(...e1rms) : null,
    volumeKg: work.reduce((a, s) => a + (s.weightKg ?? 0) * (s.reps ?? 0), 0),
  };
}
