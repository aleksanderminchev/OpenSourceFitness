import { afterFinish, jumpTo, parseTechnique, repeatDay, rpeToRir, skipDay, type ProgramDay } from './programs';

const days: ProgramDay[] = [
  { id: 'w1-upper', week: 1, label: 'Upper A', rest: false },
  { id: 'w1-lower', week: 1, label: 'Lower A', rest: false },
  { id: 'w1-rest', week: 1, label: 'Rest', rest: true },
  { id: 'w1-upper-b', week: 1, label: 'Upper B', rest: false },
  { id: 'w2-upper', week: 2, label: 'Upper A', rest: false },
];

describe('programs (SPEC 4.12)', () => {
  it('finishing a day moves to the next one', () => {
    expect(afterFinish(days, { next: 0, done: [] }, 'w1-upper')).toEqual({ next: 1, done: ['w1-upper'] });
  });

  it('rest days are passed over', () => {
    expect(afterFinish(days, { next: 1, done: ['w1-upper'] }, 'w1-lower').next).toBe(3);
  });

  it('skip, repeat and jump', () => {
    expect(skipDay(days, { next: 0, done: [] }).next).toBe(1);
    expect(repeatDay({ next: 3, done: ['w1-upper'] }).next).toBe(3);
    expect(jumpTo(days, { next: 0, done: [] }, 'w2-upper').next).toBe(4);
  });

  it('RPE becomes RIR', () => {
    expect(rpeToRir(8)).toBe(2);
    expect(rpeToRir(10)).toBe(0);
    expect(rpeToRir(7.5)).toBe(2.5);
  });

  it('each technique becomes the right set kind', () => {
    expect(parseTechnique('2 drop sets (25%)')).toEqual({ kind: 'drop', drops: 2, percent: 25 });
    expect(parseTechnique('Drop set')).toEqual({ kind: 'drop', drops: 1, percent: null });
    expect(parseTechnique('Myo-reps')).toEqual({ kind: 'rest_pause' });
    expect(parseTechnique('rest-pause')).toEqual({ kind: 'rest_pause' });
    expect(parseTechnique('Lengthened partials')).toEqual({ kind: 'partials' });
    expect(parseTechnique('Static hold 30 s')).toEqual({ kind: 'hold', seconds: 30 });
    expect(parseTechnique('N/A')).toEqual({ kind: 'none' });
    expect(parseTechnique('Tempo 3-1-1')).toEqual({ kind: 'text', text: 'Tempo 3-1-1' });
  });
});
