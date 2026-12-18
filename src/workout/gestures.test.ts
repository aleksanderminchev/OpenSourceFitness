import { asCorner, dropTarget, nearestCorner, pullsDown, restIndexFor, swipeDeletes } from './gestures';

// Four blocks stacked 100 points tall with 16 between them.
const rects = [0, 116, 232, 348].map((top) => ({ top, height: 100 }));

describe('dragging a card (SPEC 4.9)', () => {
  it('stays put for a small move', () => {
    expect(dropTarget(rects, 1, 20)).toBe(1);
  });

  it('lands after the blocks whose middle it passed', () => {
    expect(dropTarget(rects, 0, 130)).toBe(1);
    expect(dropTarget(rects, 0, 400)).toBe(3);
    expect(dropTarget(rects, 3, -360)).toBe(0);
  });

  it('turns a block position into the index moveCard takes', () => {
    // Blocks of 2 (a superset), 1, 1: moving the first block to the end puts it after the other two cards.
    expect(restIndexFor([2, 1, 1], 0, 2)).toBe(2);
    expect(restIndexFor([2, 1, 1], 2, 0)).toBe(0);
    expect(restIndexFor([2, 1, 1], 2, 1)).toBe(2);
  });
});

describe('swiping a set row left (SPEC 4.9, set rows)', () => {
  it('deletes past 40 % of the row, or on a quick flick', () => {
    expect(swipeDeletes(-150, 0, 350)).toBe(true);
    expect(swipeDeletes(-100, 0, 350)).toBe(false);
    expect(swipeDeletes(-60, -1200, 350)).toBe(true);
    expect(swipeDeletes(-20, -1200, 350)).toBe(false);
    expect(swipeDeletes(200, 0, 350)).toBe(false);
  });
});

describe('swiping the workout header down (SPEC 4.9)', () => {
  it('minimises past 80 points, or on a quick pull', () => {
    expect(pullsDown(90, 0)).toBe(true);
    expect(pullsDown(40, 0)).toBe(false);
    expect(pullsDown(40, 1000)).toBe(true);
    expect(pullsDown(-90, 0)).toBe(false);
  });
});

describe('dragging the break pill (SPEC 4.1)', () => {
  it('snaps to the nearest corner', () => {
    expect(nearestCorner(50, 700, 390, 844)).toBe('bottom-left');
    expect(nearestCorner(340, 120, 390, 844)).toBe('top-right');
    expect(nearestCorner(200, 500, 390, 844)).toBe('bottom-right');
  });
  it('a stored corner is read back; anything else is bottom right', () => {
    expect(asCorner('top-left')).toBe('top-left');
    expect(asCorner(null)).toBe('bottom-right');
    expect(asCorner('middle')).toBe('bottom-right');
  });
});
