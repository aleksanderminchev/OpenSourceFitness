import { catalogue } from './catalogue';

// The shipped catalogue mirrors the reference schema (SPEC 4.10; the pgTAP tests check the database itself).
describe('the shipped exercise catalogue', () => {
  it('has all 887 built-in exercises', () => {
    expect(catalogue).toHaveLength(887);
  });

  it('every exercise has a movement pattern and a body part', () => {
    expect(catalogue.filter((e) => !e.pattern).map((e) => e.id)).toEqual([]);
    expect(catalogue.filter((e) => e.bodyPart === 'other').map((e) => e.id)).toEqual([]);
  });

  it('Smith machines are their own kind of resistance', () => {
    expect(catalogue.filter((e) => /smith/i.test(e.name)).every((e) => e.resistance === 'smith')).toBe(true);
  });

  it('ids are unique', () => {
    expect(new Set(catalogue.map((e) => e.id)).size).toBe(catalogue.length);
  });
});
