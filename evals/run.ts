// npm run eval: evals that need no network, with a score table (SPEC 8).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { alternatives } from '@/logic/alternatives';
import { byId, catalogue } from '@/logic/catalogue';
import { e1rm, suggestWeight } from '@/logic/estimate';
import { checkFeelIt, type FeelIt } from '@/logic/feelIt';
import { NotImplementedError } from '@/logic/notImplemented';

import feelData from '../src/data/feel-it.json';
import rules from './feel-it.rules.json';

type Status = 'pass' | 'FAIL' | 'not implemented' | 'no cases' | 'needs review' | 'later';

interface Row {
  name: string;
  cases: string;
  score: string;
  bar: string;
  status: Status;
  note?: string;
}

function lines<T>(file: string): T[] {
  const text = readFileSync(join(__dirname, file), 'utf8').trim();
  return text ? text.split('\n').map((l) => JSON.parse(l) as T) : [];
}

const pct = (x: number) => `${Math.round(x * 100)} %`;

function guarded(name: string, cases: string, bar: string, run: () => Omit<Row, 'name' | 'cases' | 'bar'>): Row {
  try {
    return { name, cases, bar, ...run() };
  } catch (e) {
    if (e instanceof NotImplementedError) return { name, cases, bar, score: '—', status: 'not implemented', note: e.message };
    throw e;
  }
}

// Alternatives -----------------------------------------------------------------
interface AltCase { exercise: string; good: { id: string }[]; wrong: { id: string }[]; reviewed: boolean }
const altCases = lines<AltCase>('alternatives.jsonl');
const unreviewed = altCases.filter((c) => !c.reviewed).length;

const altRow = guarded('Alternatives', String(altCases.length), '≥ 80 %, no wrong', () => {
  let share = 0;
  let wrong = 0;
  for (const c of altCases) {
    const a = alternatives(byId(c.exercise), catalogue);
    const top = [...a.sameKind, ...a.otherKind].slice(0, 5).map((e) => e.id);
    const good = new Set(c.good.map((g) => g.id));
    const bad = new Set(c.wrong.map((w) => w.id));
    share += top.length ? top.filter((id) => good.has(id)).length / top.length : 0;
    wrong += top.filter((id) => bad.has(id)).length;
  }
  const s = share / Math.max(1, altCases.length);
  return { score: `${pct(s)}, ${wrong} wrong`, status: s >= 0.8 && wrong === 0 ? 'pass' : 'FAIL' };
});
if (unreviewed) {
  altRow.note = [altRow.note, `${unreviewed} of ${altCases.length} cases are my draft, not yet reviewed by you: the score counts only once you have`].filter(Boolean).join('; ');
  if (altRow.status === 'pass') altRow.status = 'needs review';
}

// Suggested weight -----------------------------------------------------------------
interface WeightCase { id: string; known: { exercise: string; weightKg: number; reps: number }; target: string; actual: { weightKg: number; reps: number }; madeUp?: boolean }
const weightCases = lines<WeightCase>('suggested-weight.jsonl');

const weightRow = guarded('Suggested weight', String(weightCases.length), 'middle ≤ 10 %, max ≤ 25 %, over ≤ 15 %', () => {
  const errors: number[] = [];
  let missing = 0;
  for (const c of weightCases) {
    const best = e1rm(c.known.weightKg, c.known.reps);
    const history = [1, 2, 3].map((d) => ({
      exerciseId: c.known.exercise, date: `2026-12-0${d}`, workingSets: 3, avgReps: c.known.reps,
      avgWeightKg: c.known.weightKg, topWeightKg: c.known.weightKg, bestE1rmKg: best, volumeKg: 0,
    }));
    const s = suggestWeight(byId(c.target), history, catalogue, { weightStepKg: 2.5 });
    if (!s) { missing++; continue; }
    const est = e1rm(s.weightKg, s.reps)!;
    const real = e1rm(c.actual.weightKg, c.actual.reps)!;
    errors.push((est - real) / real);
  }
  const abs = errors.map(Math.abs).sort((a, b) => a - b);
  const middle = abs.length ? abs[Math.floor(abs.length / 2)] : 1;
  const max = abs.length ? abs[abs.length - 1] : 1;
  const over = Math.max(0, ...errors);
  const ok = missing === 0 && middle <= 0.1 && max <= 0.25 && over <= 0.15;
  return { score: `middle ${pct(middle)}, max ${pct(max)}, over ${pct(over)}${missing ? `, ${missing} none` : ''}`, status: ok ? 'pass' : 'FAIL' };
});
const madeUp = weightCases.filter((c) => c.madeUp).length;
if (madeUp) weightRow.note = [weightRow.note, `${madeUp} of ${weightCases.length} cases are made up until M7 adds your real ones`].filter(Boolean).join('; ');

// Feel it ---------------------------------------------------------------------------
// Every text in the app's data is checked, written or drafted (SPEC 8, Feel it).
const feelCases = Object.entries(feelData as Record<string, FeelIt & { source: string; reviewed: boolean }>);
const feelRow: Row = guarded('Feel it (rules)', String(feelCases.length), '100 %', () => {
  const failed = feelCases.filter(([id, t]) => !checkFeelIt(t, byId(id).primaryMuscles, rules).ok);
  return {
    score: pct((feelCases.length - failed.length) / feelCases.length),
    status: failed.length ? 'FAIL' : 'pass',
    note: failed.length ? `fails: ${failed.slice(0, 5).map(([id, t]) => `${id} (${checkFeelIt(t, byId(id).primaryMuscles, rules).problems[0]})`).join('; ')}` : undefined,
  };
});
const reviewedFeel = feelCases.filter(([, t]) => t.reviewed).length;

const rows: Row[] = [
  altRow,
  weightRow,
  feelRow,
  { name: 'Feel it, quality', cases: `${reviewedFeel} of 60`, score: '—', bar: '≥ 90 % keep', status: 'needs review', note: 'read the 60 written texts on their exercise pages; mark each keep, fix or redo (src/data/feel-it.common.json)' },
  categoriesRow(),
  { name: 'Import', cases: '—', score: '—', bar: '≥ 98 % of fields', status: 'later', note: 'M6: generated sheets' },
];

// Categories ------------------------------------------------------------------------
function categoriesRow(): Row {
  interface CatCase { id: string; bodyPart: string; pattern: string; reviewed: boolean }
  const cases = lines<CatCase>('categories.jsonl');
  const reviewed = cases.filter((c) => c.reviewed);
  if (!reviewed.length) {
    return { name: 'Categories', cases: String(cases.length), score: '—', bar: '≥ 95 %', status: 'needs review', note: `${cases.length} cases drafted from the catalogue; set "reviewed": true on each one you have checked (and correct bodyPart or pattern where you disagree)` };
  }
  const agree = reviewed.filter((c) => { const e = byId(c.id); return e.bodyPart === c.bodyPart && e.pattern === c.pattern; }).length;
  const s = agree / reviewed.length;
  const rest = cases.length - reviewed.length;
  return {
    name: 'Categories', cases: `${reviewed.length} of ${cases.length}`, score: pct(s), bar: '≥ 95 %',
    status: rest ? 'needs review' : s >= 0.95 ? 'pass' : 'FAIL',
    note: rest ? `${rest} cases not yet reviewed` : undefined,
  };
}

// Table ------------------------------------------------------------------------------
const head = ['Eval', 'Cases', 'Score', 'Bar', 'Result'];
const body = rows.map((r) => [r.name, r.cases, r.score, r.bar, r.status]);
const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i].length)));
const fmt = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join('  ');
console.log(fmt(head));
console.log(widths.map((w) => '-'.repeat(w)).join('  '));
for (const b of body) console.log(fmt(b));
const notes = rows.filter((r) => r.note);
if (notes.length) {
  console.log('');
  for (const r of notes) console.log(`${r.name}: ${r.note}`);
}
console.log('\nThe video-link check needs the network: npm run eval:links');

process.exitCode = rows.some((r) => ['FAIL', 'not implemented', 'needs review'].includes(r.status)) ? 1 : 0;
