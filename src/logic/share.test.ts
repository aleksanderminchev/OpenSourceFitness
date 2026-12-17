import { byId } from './catalogue';
import { MAX_LINK_CHARS, readSharedFile, readSharedLink, sharePlan, type SharedPlan } from './share';

const custom = { ...byId('Leverage_Chest_Press'), id: 'custom-hammer', name: 'Hammer Chest Press', custom: true };

const plan: SharedPlan = {
  kind: 'routine',
  name: 'Upper A',
  days: [
    {
      label: 'Upper A',
      exercises: [
        { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', supersetGroup: 1, restS: 150, targetSets: 3, repMin: 6, repMax: 8, setKind: 'normal', substitutes: ['Dumbbell_Bench_Press'] },
        { exerciseId: 'custom-hammer', supersetGroup: null, restS: 90, targetSets: 3, repMin: 8, repMax: 12, setKind: 'drop', note: 'Seat on 4' },
      ],
    },
  ],
  customExercises: [custom],
};

/** Deterministic text that does not compress well, to make a plan too big for a link. */
function noise(seed: number) {
  let x = seed * 2654435761 % 4294967296;
  let out = '';
  for (let i = 0; i < 160; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    out += String.fromCharCode(33 + (x % 90));
  }
  return out;
}

describe('share a copy (SPEC 4.14)', () => {
  it('a link round-trips the plan exactly', () => {
    const r = sharePlan(plan, 'https://app.example/');
    expect(r.kind).toBe('link');
    if (r.kind === 'link') expect(readSharedLink(r.url)).toEqual(plan);
  });

  it('the plan is only after "#", so nothing reaches a server', () => {
    const r = sharePlan(plan, 'https://app.example/');
    if (r.kind !== 'link') throw new Error('expected a link');
    const [beforeHash] = r.url.split('#');
    expect(beforeHash).toBe('https://app.example/s');
    expect(beforeHash).not.toContain('Upper');
  });

  it('too large for a link falls back to a file, which round-trips too', () => {
    const big: SharedPlan = { ...plan, kind: 'program', days: Array.from({ length: 400 }, (_, i) => ({ ...plan.days[0], week: i + 1, label: `Day ${i} ${noise(i)}` })) };
    const r = sharePlan(big, 'https://app.example/');
    expect(r.kind).toBe('file');
    if (r.kind === 'file') expect(readSharedFile(r.bytes)).toEqual(big);
    expect(MAX_LINK_CHARS).toBe(50_000);
  });

  it('custom exercises travel with the plan', () => {
    const r = sharePlan(plan, 'https://app.example/');
    if (r.kind === 'link') expect(readSharedLink(r.url).customExercises.map((e) => e.id)).toEqual(['custom-hammer']);
  });

  it('logged numbers never travel with a plan', () => {
    const withLogs = { ...plan, days: [{ ...plan.days[0], exercises: plan.days[0].exercises.map((e) => ({ ...e, loggedSets: [{ weightKg: 100, reps: 8 }] })) }] };
    const r = sharePlan(withLogs as SharedPlan, 'https://app.example/');
    if (r.kind === 'link') expect(JSON.stringify(readSharedLink(r.url))).not.toContain('loggedSets');
  });
});
