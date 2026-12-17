import { compareVersions } from './release';

describe('APK update check (SPEC 4.15)', () => {
  it('compares versions part by part, as numbers', () => {
    expect(compareVersions('1.2.10', '1.2.9')).toBe(1);
    expect(compareVersions('v1.2.9', '1.2.10')).toBe(-1);
    expect(compareVersions('1.0', '1.0.0')).toBe(0);
    expect(compareVersions('2.0.0', '10.0.0')).toBe(-1);
  });
});

describe('web app and APK (SPEC 4.15, M1 and M9)', () => {
  it.todo('the web build loads with the network off after one visit');
  it.todo('the storage interface passes the same tests on expo-sqlite and the web store');
  it.todo('the rest alert falls back to sound with the screen kept awake on the web');
});
