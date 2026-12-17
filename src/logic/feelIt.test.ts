import rules from '../../evals/feel-it.rules.json';
import { checkFeelIt, type FeelIt } from './feelIt';

const good: FeelIt = {
  feelWhere: 'Chest, mostly across the middle; not the front of the shoulders.',
  cues: ['Pin your shoulder blades back and down before you unrack.', 'Think of pushing your arms together, not the bar up.'],
  watchOut: 'Elbows flared to 90°: shoulders take over.',
};

describe('feel-it rules (SPEC 4.5, 8)', () => {
  it('a good text passes', () => {
    expect(checkFeelIt(good, ['chest'], rules)).toEqual({ ok: true, problems: [] });
  });

  it('"feel it in" must name a main muscle', () => {
    const r = checkFeelIt({ ...good, feelWhere: 'Mostly in the front of the shoulders.' }, ['chest'], rules);
    expect(r.ok).toBe(false);
  });

  it('2 to 4 cues, each under 120 characters', () => {
    expect(checkFeelIt({ ...good, cues: [good.cues[0]] }, ['chest'], rules).ok).toBe(false);
    expect(checkFeelIt({ ...good, cues: [...good.cues, ...good.cues, 'One more.'] }, ['chest'], rules).ok).toBe(false);
    expect(checkFeelIt({ ...good, cues: [good.cues[0], 'x'.repeat(120)] }, ['chest'], rules).ok).toBe(false);
  });

  it('needs a watch-out line', () => {
    expect(checkFeelIt({ ...good, watchOut: '' }, ['chest'], rules).ok).toBe(false);
  });

  it('refuses banned phrases, whatever the case', () => {
    const r = checkFeelIt({ ...good, cues: [good.cues[0], 'Push Through The Pain on the last rep.'] }, ['chest'], rules);
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/push through the pain/i);
  });

  it('everyday words count for catalogue muscles ("quads" for quadriceps)', () => {
    expect(checkFeelIt({ ...good, feelWhere: 'Quads, most at the bottom.' }, ['quadriceps'], rules).ok).toBe(true);
  });
});
