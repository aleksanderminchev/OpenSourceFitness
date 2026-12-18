import { formatWeight, prefillWeight, showDistance, showWeight, startingUnits, toStoredKg, unitFor, type UnitSettings } from './units';

const metric: UnitSettings = { weight: 'kg', distance: 'km', stepKg: 2.5, stepLb: 5 };
const imperial: UnitSettings = { ...metric, weight: 'lb', distance: 'mi' };

describe('metric and imperial (SPEC 4.16)', () => {
  it('185 lb shows back as 185 lb after storing', () => {
    expect(toStoredKg(185, 'lb')).toBe(83.91);
    expect(showWeight(toStoredKg(185, 'lb'), 'lb')).toBe(185);
  });

  it('every 0.5 lb step from 0.5 to 2,000 lb round-trips', () => {
    for (let lb = 0.5; lb <= 2000; lb += 0.5) expect(showWeight(toStoredKg(lb, 'lb'), 'lb')).toBe(lb);
  });

  it('kg is stored as typed', () => {
    expect(toStoredKg(82.5, 'kg')).toBe(82.5);
    expect(showWeight(82.5, 'kg')).toBe(82.5);
  });

  it('history shows exact conversions; pre-filled weights round to the step', () => {
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
    expect(formatWeight(100, 'kg')).toBe('100 kg');
    expect(prefillWeight(100, 'lb', imperial)).toBe(220);
    expect(prefillWeight(83.91, 'kg', metric)).toBe(85);
  });

  it('swapping and swapping back shows identical numbers, and stored values never change', () => {
    const stored = [100, 83.91, 61.23, 7.5];
    const copy = [...stored];
    const before = stored.map((kg) => showWeight(kg, 'kg'));
    stored.map((kg) => showWeight(kg, 'lb'));
    expect(stored.map((kg) => showWeight(kg, 'kg'))).toEqual(before);
    expect(stored).toEqual(copy);
    expect(before).toEqual([100, 83.9, 61.2, 7.5]); // one decimal (SPEC 4.16)
  });

  it('each unit keeps its own step', () => {
    expect(prefillWeight(100, 'kg', { ...metric, stepKg: 5 })).toBe(100);
    expect(prefillWeight(100, 'lb', { ...imperial, stepLb: 2.5 })).toBe(220);
  });

  it("a per-exercise unit beats the app's", () => {
    expect(unitFor(metric, 'lb')).toBe('lb');
    expect(unitFor(metric, null)).toBe('kg');
  });

  it('weight and distance can be set separately', () => {
    expect(showDistance(5000, 'km')).toBe(5);
    expect(showDistance(5000, 'mi')).toBe(3.11);
  });

  it('starting units: the phone first, then the web region, else metric', () => {
    expect(startingUnits({ measurementSystem: 'us' })).toEqual({ weight: 'lb', distance: 'mi' });
    expect(startingUnits({ measurementSystem: 'metric', languageTag: 'en-US' })).toEqual({ weight: 'kg', distance: 'km' });
    expect(startingUnits({ measurementSystem: null, languageTag: 'en-US' })).toEqual({ weight: 'lb', distance: 'mi' });
    expect(startingUnits({ measurementSystem: null, languageTag: 'en-GB' })).toEqual({ weight: 'kg', distance: 'km' });
    expect(startingUnits({ measurementSystem: null, languageTag: 'my-MM' })).toEqual({ weight: 'lb', distance: 'mi' });
    expect(startingUnits({})).toEqual({ weight: 'kg', distance: 'km' });
  });
});
