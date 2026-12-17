// Readability: refuse very bad layouts (SPEC 4.13).
import { notImplemented } from '@/logic/notImplemented';

export type Verdict =
  | { kind: 'refused'; reasons: string[] }
  | { kind: 'raw-grid' }
  | { kind: 'preview' };

/** Share of non-empty cells understood (notes rows count on neither side); 0 when nothing but notes. */
export function readabilityScore(cells: { understood: number; nonEmpty: number }): number {
  return notImplemented('readabilityScore', '4.13');
}

/** Under 10 % refused; also refused with no exercise rows or no sets/reps column; 10–60 % raw grid; else preview. */
export function readabilityVerdict(
  score: number,
  found: { exerciseRows: number; hasSetsOrReps: boolean; reasons?: string[] },
): Verdict {
  return notImplemented('readabilityVerdict', '4.13');
}
