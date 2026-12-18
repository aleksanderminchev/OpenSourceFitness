// What a drag or swipe means, as plain numbers in and a decision out (SPEC 4.1, 4.9). The gesture code only measures.

export interface Rect { top: number; height: number }

/** Where a dragged block lands among the others: after every block whose middle it passed. */
export function dropTarget(rects: Rect[], from: number, dy: number): number {
  const dragged = rects[from];
  if (!dragged) return from;
  const middle = dragged.top + dragged.height / 2 + dy;
  return rects.filter((r, i) => i !== from && r.top + r.height / 2 < middle).length;
}

/** The card index moveCard takes for moving block `from` to block position `to` (blocks counted without the moved one). */
export function restIndexFor(blockSizes: number[], from: number, to: number): number {
  return blockSizes.filter((_, i) => i !== from).slice(0, to).reduce((a, b) => a + b, 0);
}

/** A set row swiped left far enough (40 % of its width) or flicked deletes the set. */
export function swipeDeletes(dx: number, vx: number, width: number): boolean {
  return dx < -width * 0.4 || (dx < -40 && vx < -800);
}

/** The workout header pulled down far enough, or quickly, minimises the workout. */
export function pullsDown(dy: number, vy: number): boolean {
  return dy > 80 || (dy > 30 && vy > 800);
}

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** The corner nearest to where the break pill was let go. */
export function nearestCorner(x: number, y: number, width: number, height: number): Corner {
  return `${y < height / 2 ? 'top' : 'bottom'}-${x < width / 2 ? 'left' : 'right'}`;
}

const corners: readonly Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/** A stored corner, or bottom right when there is none or it is not one. */
export const asCorner = (v: string | null): Corner => corners.find((c) => c === v) ?? 'bottom-right';

