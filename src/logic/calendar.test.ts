import { dayKey, monthGrid, workoutsByDay } from './calendar';

describe('month grid (SPEC 4.4)', () => {
  it('December 2026 (starts on a Tuesday), Monday first: 30 Nov to 3 Jan, 5 weeks', () => {
    const g = monthGrid(2026, 12, 1);
    expect(g.length).toBe(5);
    expect(g[0][0]).toEqual({ date: '2026-11-30', inMonth: false });
    expect(g[0][1]).toEqual({ date: '2026-12-01', inMonth: true });
    expect(g[4][6]).toEqual({ date: '2027-01-03', inMonth: false });
  });

  it('December 2026, Sunday first: starts 29 Nov', () => {
    expect(monthGrid(2026, 12, 0)[0][0].date).toBe('2026-11-29');
  });

  it('June 2026 starts on a Monday: no padding with Monday first', () => {
    expect(monthGrid(2026, 6, 1)[0][0]).toEqual({ date: '2026-06-01', inMonth: true });
  });

  it('February 2026 with Sunday first is exactly 4 weeks', () => {
    expect(monthGrid(2026, 2, 0).length).toBe(4);
  });

  it('every week has 7 days', () => {
    for (const week of monthGrid(2026, 8, 1)) expect(week.length).toBe(7);
  });
});

describe('which day a workout lands on', () => {
  it('a workout started at 23:50 lands on its own day', () => {
    expect(dayKey('2026-12-01T21:50:00Z', 'Europe/Sofia')).toBe('2026-12-01'); // 23:50 in Sofia
    expect(dayKey('2026-12-01T23:50:00Z', 'Europe/London')).toBe('2026-12-01');
  });

  it('the summer time change (29 March 2026 in the UK)', () => {
    expect(dayKey('2026-03-29T00:30:00Z', 'Europe/London')).toBe('2026-03-29'); // 00:30 GMT
    expect(dayKey('2026-03-29T22:30:00Z', 'Europe/London')).toBe('2026-03-29'); // 23:30 BST
  });

  it('a month with no workouts gives no days', () => {
    expect(workoutsByDay([{ startedAt: '2026-11-03T18:00:00Z' }], 2026, 12, 'Europe/London')).toEqual({});
  });
});
