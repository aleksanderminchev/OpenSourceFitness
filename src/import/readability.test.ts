import { readabilityScore, readabilityVerdict } from './readability';

const ok = { exerciseRows: 12, hasSetsOrReps: true };

describe('readability (SPEC 4.13)', () => {
  it('is the share of non-empty cells understood', () => {
    expect(readabilityScore({ understood: 46, nonEmpty: 50 })).toBeCloseTo(0.92, 5);
  });

  it('a sheet of nothing but notes scores 0', () => {
    expect(readabilityScore({ understood: 0, nonEmpty: 0 })).toBe(0);
  });

  it('under 10 % is refused, with reasons', () => {
    const v = readabilityVerdict(0.06, { ...ok, reasons: ['No header row found'] });
    expect(v).toEqual({ kind: 'refused', reasons: ['No header row found'] });
  });

  it('no exercise rows, or no sets/reps column, is refused at any score', () => {
    expect(readabilityVerdict(0.95, { exerciseRows: 0, hasSetsOrReps: true }).kind).toBe('refused');
    expect(readabilityVerdict(0.95, { exerciseRows: 12, hasSetsOrReps: false }).kind).toBe('refused');
  });

  it('10 % to 60 % opens the raw grid; 60 % and over the normal preview', () => {
    expect(readabilityVerdict(0.1, ok).kind).toBe('raw-grid');
    expect(readabilityVerdict(0.59, ok).kind).toBe('raw-grid');
    expect(readabilityVerdict(0.6, ok).kind).toBe('preview');
  });

  it.todo('the plan template reads 100 % (the whole importer, M6)');
  it.todo('a sheet of random text is refused under 10 % (M6)');
});

describe('import pipeline (SPEC 4.13, written at the start of M6)', () => {
  it.todo('XLSX: shared and inline strings, merged cells, dates read back by format, numbers like 2.0');
  it.todo('layout: stacked headers, repeated week headers, carried-down day names, rest days, block and week rows');
  it.todo('name matching: abbreviations (DB, BB, EZ, RDL, 1-Arm), brackets, never a different pattern without asking');
  it.todo('streaming: a generated 50 MB CSV and 50 MB XLSX parse with peak memory under 50 MB');
  it.todo('progress only goes up; Cancel stops within one chunk and saves nothing; files over the limits are refused early');
});
