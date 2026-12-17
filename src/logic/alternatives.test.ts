import { alternatives } from './alternatives';
import { byId, catalogue } from './catalogue';
import type { Exercise } from './types';

const machineBench = byId('Machine_Bench_Press');
const all = (a: { sameKind: Exercise[]; otherKind: Exercise[] }) => [...a.sameKind, ...a.otherKind];

describe('alternatives (SPEC 4.6)', () => {
  it('push never matches pull', () => {
    for (const e of all(alternatives(machineBench, catalogue))) expect(e.force).not.toBe('pull');
  });

  it('every alternative shares at least one main muscle', () => {
    for (const e of all(alternatives(machineBench, catalogue))) {
      expect(e.primaryMuscles.some((m) => machineBench.primaryMuscles.includes(m))).toBe(true);
    }
  });

  it('the same-resistance list holds only that kind, the other list none of it', () => {
    const a = alternatives(machineBench, catalogue);
    expect(a.sameKind.length).toBeGreaterThan(0);
    for (const e of a.sameKind) expect(e.resistance).toBe('machine');
    for (const e of a.otherKind) expect(e.resistance).not.toBe('machine');
  });

  it('machine bench gives the leverage chest presses first', () => {
    const ids = alternatives(machineBench, catalogue).sameKind.map((e) => e.id);
    expect(ids.slice(0, 3)).toEqual(
      expect.arrayContaining(['Leverage_Chest_Press', 'Leverage_Incline_Chest_Press', 'Leverage_Decline_Chest_Press']),
    );
  });

  it('other equipment shows the best of each kind first', () => {
    const kinds = alternatives(machineBench, catalogue).otherKind.slice(0, 3).map((e) => e.resistance);
    expect(new Set(kinds).size).toBe(3);
  });

  it('at most 5 in each list', () => {
    const a = alternatives(byId('Barbell_Bench_Press_-_Medium_Grip'), catalogue);
    expect(a.sameKind.length).toBeLessThanOrEqual(5);
    expect(a.otherKind.length).toBeLessThanOrEqual(5);
  });

  it('leaves out archived exercises and the exercise itself', () => {
    const archived = { ...byId('Leverage_Chest_Press'), archived: true };
    const list = catalogue.map((e) => (e.id === archived.id ? archived : e));
    const ids = all(alternatives(machineBench, list)).map((e) => e.id);
    expect(ids).not.toContain('Leverage_Chest_Press');
    expect(ids).not.toContain(machineBench.id);
  });

  it('includes your custom exercises', () => {
    const custom: Exercise = { ...byId('Leverage_Chest_Press'), id: 'custom-1', name: 'Hammer Chest Press', custom: true };
    const ids = alternatives(machineBench, [...catalogue, custom]).sameKind.map((e) => e.id);
    expect(ids).toContain('custom-1');
  });

  it('body-weight exercises get alternatives by movement and muscles alone', () => {
    const a = alternatives(byId('Pushups'), catalogue);
    expect(all(a).length).toBeGreaterThan(0);
    for (const e of all(a)) expect(e.pattern).toBe('horizontal_push');
  });
});
