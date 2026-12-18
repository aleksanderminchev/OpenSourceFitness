import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { contrastRatio, durations, hue } from './contrast';
import tokens from './tokens.json';

type Theme = 'dark' | 'colourblind';
const themes: Theme[] = ['dark', 'colourblind'];

function colour(name: string, theme: Theme): string {
  const t = tokens.color.tokens.find((c) => c.name === name);
  if (!t) throw new Error(`no colour token ${name}`);
  const v = (t.value as Record<string, string>)[theme] ?? (t.value as Record<string, string>).dark;
  return v.startsWith('{') ? colour(v.slice(1, -1), theme) : v;
}

const grounds = ['bg', 'surface', 'surface-raised'];
const textColours = ['text', 'text-muted', 'accent', 'done', 'rest', 'warning', 'danger', 'failure'];
const marks = ['superset-a', 'superset-b', 'superset-c', 'calendar-dot', 'divider'];

describe('design tokens (SPEC 9)', () => {
  for (const theme of themes) {
    describe(theme, () => {
      it('text colours reach 4.5 : 1 on every ground', () => {
        for (const fg of textColours) {
          for (const bg of grounds) {
            expect({ pair: `${fg} on ${bg}`, ok: contrastRatio(colour(fg, theme), colour(bg, theme)) >= 4.5 }).toEqual({ pair: `${fg} on ${bg}`, ok: true });
          }
        }
      });

      it('text on filled buttons reaches 4.5 : 1', () => {
        expect(contrastRatio(colour('on-accent', theme), colour('accent', theme))).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(colour('on-warning', theme), colour('warning', theme))).toBeGreaterThanOrEqual(4.5);
      });

      it('marks reach 3 : 1 on surfaces', () => {
        for (const m of marks.filter((x) => x !== 'divider')) {
          expect(contrastRatio(colour(m, theme), colour('surface', theme))).toBeGreaterThanOrEqual(3);
        }
      });
    });
  }

  it('done and danger differ in hue family in the colour-blind theme', () => {
    const d = Math.abs(hue(colour('done', 'colourblind')) - hue(colour('danger', 'colourblind')));
    expect(Math.min(d, 360 - d)).toBeGreaterThanOrEqual(60);
  });

  it('with Reduce Motion every duration is 0', () => {
    const all = durations(tokens.duration.tokens, true);
    expect(Object.values(all).length).toBeGreaterThan(0);
    expect(Object.values(all).every((v) => v === 0)).toBe(true);
    expect(durations(tokens.duration.tokens, false)['duration-base']).toBe(200);
  });

  it('no colour codes outside the tokens file', () => {
    const root = join(__dirname, '..');
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) { if (name !== 'data') walk(p); continue; }
        if (!/\.(ts|tsx|css)$/.test(name) || /\.test\.tsx?$/.test(name)) continue;
        if (relative(root, p).replace(/\\/g, '/') === 'design/tokens.ts') continue; // generated from tokens.json
        if (/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/.test(readFileSync(p, 'utf8'))) offenders.push(relative(root, p));
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });

});
