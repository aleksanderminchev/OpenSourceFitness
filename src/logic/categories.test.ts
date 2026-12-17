import { catalogue } from './catalogue';
import { bodyPartOf, patternLabel, PATTERNS, resistanceOf } from './categories';

describe('categories on the device match the reference schema (SPEC 4.10)', () => {
  it('body part, for every built-in exercise', () => {
    const wrong = catalogue.filter((e) => bodyPartOf(e) !== e.bodyPart).map((e) => e.id);
    expect(wrong).toEqual([]);
  });

  it('kind of resistance, for every built-in exercise', () => {
    const wrong = catalogue.filter((e) => resistanceOf(e) !== e.resistance).map((e) => e.id);
    expect(wrong).toEqual([]);
  });

  it('every built-in pattern is a known one', () => {
    expect(catalogue.filter((e) => !PATTERNS.includes(e.pattern as never)).map((e) => e.id)).toEqual([]);
  });

  it('a custom exercise gets them too', () => {
    expect(bodyPartOf({ category: 'strength', primaryMuscles: ['traps'] })).toBe('back');
    expect(resistanceOf({ name: 'Kelso Shrug', equipment: 'dumbbell' })).toBe('dumbbell');
    expect(resistanceOf({ name: 'Smith Kelso Shrug', equipment: 'machine' })).toBe('smith');
  });

  it('pattern labels read as words', () => {
    expect(patternLabel('horizontal_push')).toBe('horizontal push');
  });
});
