// Alternatives: same movement, same or other kind of resistance (SPEC 4.6).
import { notImplemented } from './notImplemented';
import type { Exercise } from './types';

export interface Alternatives {
  /** Same movement pattern and kind of resistance, up to 5, best first. */
  sameKind: Exercise[];
  /** Same movement pattern, other equipment, up to 5, best first. */
  otherKind: Exercise[];
}

export function alternatives(target: Exercise, exercises: Exercise[]): Alternatives {
  return notImplemented('alternatives', '4.6');
}
