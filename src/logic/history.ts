// Session summaries and averages from finished workouts (SPEC 4.3, 6 exercise_session_stats).
import { exerciseStats } from './setKinds';
import type { SessionStat } from './types';
import type { Workout } from './workout';

/** One row per exercise per finished workout, from its logged sets; exercises with nothing logged are left out. */
export function sessionStats(workouts: Workout[]): SessionStat[] {
  return workouts.flatMap((w) =>
    w.finishedAt
      ? w.exercises.flatMap((e) => {
          const sets = e.sets.filter((s) => s.logged);
          if (!sets.length) return [];
          return [{ exerciseId: e.exerciseId, date: w.startedAt, ...exerciseStats(sets) }];
        })
      : [],
  );
}

/** Sessions of one exercise, newest first. */
export function sessionsOf(stats: SessionStat[], exerciseId: string): SessionStat[] {
  return stats.filter((s) => s.exerciseId === exerciseId).sort((a, b) => b.date.localeCompare(a.date));
}

export interface Averages {
  sessions: number;
  avgSets: number;
  avgReps: number;
  avgWeightKg: number;
  /** The best of every session, not only the last five. */
  bestE1rmKg: number | null;
  lastDate: string;
}

const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;

/** The average of the last `last` sessions with working sets, and the best e1RM ever; null if never done. */
export function averages(stats: SessionStat[], exerciseId: string, last = 5): Averages | null {
  const all = sessionsOf(stats, exerciseId).filter((s) => s.workingSets > 0);
  if (!all.length) return null;
  const recent = all.slice(0, last);
  const e1rms = all.map((s) => s.bestE1rmKg).filter((x): x is number => x !== null);
  return {
    sessions: recent.length,
    avgSets: mean(recent.map((s) => s.workingSets)),
    avgReps: mean(recent.map((s) => s.avgReps)),
    avgWeightKg: mean(recent.map((s) => s.avgWeightKg)),
    bestE1rmKg: e1rms.length ? Math.max(...e1rms) : null,
    lastDate: all[0].date,
  };
}
