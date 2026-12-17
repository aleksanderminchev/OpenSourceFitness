// Share a copy by link or file (SPEC 4.14). The plan travels after "#", which browsers never send to a server.
import { notImplemented } from './notImplemented';
import type { Exercise } from './types';

export interface SharedExercise {
  exerciseId: string;
  supersetGroup: number | null;
  restS: number | null;
  targetSets: number;
  repMin: number;
  repMax: number;
  setKind: string;
  substitutes?: string[];
  note?: string;
}

export interface SharedPlan {
  kind: 'routine' | 'program';
  name: string;
  days: { week?: number; label: string; rest?: boolean; exercises: SharedExercise[] }[];
  /** Custom exercises used by the plan, so they arrive as custom exercises on the other side. */
  customExercises: Exercise[];
}

/** Links above this many characters are offered as a file instead (about 50 KB compressed). */
export const MAX_LINK_CHARS = 50_000;

export type ShareResult = { kind: 'link'; url: string } | { kind: 'file'; name: string; bytes: Uint8Array };

/** Never includes logged numbers: anything beyond the SharedPlan fields is dropped. */
export function sharePlan(plan: SharedPlan, webAppUrl: string): ShareResult {
  return notImplemented('sharePlan', '4.14');
}

export function readSharedLink(url: string): SharedPlan {
  return notImplemented('readSharedLink', '4.14');
}

export function readSharedFile(bytes: Uint8Array): SharedPlan {
  return notImplemented('readSharedFile', '4.14');
}
