import { importWeight, parseNumber, parseReps, parseRest, parseRir, parseWeight, rangeFromExcelDate } from './values';

describe('values in plan sheets (SPEC 4.13)', () => {
  it('rest', () => {
    expect(parseRest('3-5 min')).toEqual({ min: 180, max: 300 });
    expect(parseRest('2–3 min')).toEqual({ min: 120, max: 180 });
    expect(parseRest('90 s')).toEqual({ min: 90, max: 90 });
    expect(parseRest('1:30')).toEqual({ min: 90, max: 90 });
    expect(parseRest('N/A')).toBeNull();
  });

  it('reps', () => {
    expect(parseReps('8-10')).toEqual({ kind: 'range', min: 8, max: 10, perSide: false });
    expect(parseReps('8–10')).toEqual({ kind: 'range', min: 8, max: 10, perSide: false });
    expect(parseReps('10/side')).toEqual({ kind: 'range', min: 10, max: 10, perSide: true });
    expect(parseReps('AMRAP')).toEqual({ kind: 'amrap' });
    expect(parseReps('30 sec')).toEqual({ kind: 'time', seconds: 30 });
    expect(parseReps('-')).toBeNull();
  });

  it('numbers', () => {
    expect(parseNumber('2.0')).toBe(2);
    expect(parseNumber('2,5')).toBe(2.5);
    expect(parseNumber('N/A')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });

  it('RIR and RPE', () => {
    expect(parseRir('1')).toEqual({ min: 1, max: 1 });
    expect(parseRir('~1')).toEqual({ min: 1, max: 1 });
    expect(parseRir('0-1')).toEqual({ min: 0, max: 1 });
    expect(parseRir('RPE 8')).toEqual({ min: 2, max: 2 });
    expect(parseRir('@9')).toEqual({ min: 1, max: 1 });
  });

  it('ranges Excel turned into dates are read back from their format', () => {
    expect(rangeFromExcelDate(new Date(Date.UTC(2025, 5, 8)), 'm\\-d')).toBe('6-8');
    expect(rangeFromExcelDate(new Date(Date.UTC(2025, 7, 10)), 'm\\-d')).toBe('8-10');
    expect(rangeFromExcelDate(new Date(Date.UTC(2025, 1, 4)), 'm-d')).toBe('2-4');
    expect(rangeFromExcelDate(new Date(Date.UTC(2025, 0, 12)), 'd/m')).toBe('12/1');
    expect(rangeFromExcelDate(new Date(Date.UTC(2025, 0, 12)), 'yyyy-mm-dd')).toBeNull(); // a real date
  });

  it('weights and units', () => {
    expect(parseWeight('185 lb')).toEqual({ value: 185, unit: 'lb' });
    expect(parseWeight('135 lbs')).toEqual({ value: 135, unit: 'lb' });
    expect(parseWeight('80kg')).toEqual({ value: 80, unit: 'kg' });
    expect(parseWeight('82.5')).toEqual({ value: 82.5, unit: null });
  });

  it('lb → kg for metric (0.5 kg), lb kept for imperial, kg → lb for imperial (1 lb), unit-less follows the file', () => {
    expect(importWeight({ value: 185, unit: 'lb' }, null, 'kg')).toBe(84);
    expect(importWeight({ value: 185, unit: 'lb' }, null, 'lb')).toBe(185);
    expect(importWeight({ value: 100, unit: 'kg' }, null, 'lb')).toBe(220);
    expect(importWeight({ value: 185, unit: null }, 'lb', 'kg')).toBe(84);
    expect(importWeight({ value: 80, unit: null }, null, 'kg')).toBe(80);
  });
});
