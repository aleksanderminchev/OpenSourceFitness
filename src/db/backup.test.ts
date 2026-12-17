import { deviceId, makeBackup, mergeBackup, readBackup, type DeviceData, type KeyValue } from './backup';

function memory(): KeyValue {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } };
}

const phoneA: DeviceData = {
  version: 1,
  deviceId: 'dev-a',
  exportedAt: '2026-12-17T10:00:00Z',
  tables: {
    workouts: [{ id: 'w1', deviceId: 'dev-a', startedAt: '2026-12-15T18:00:00Z' }],
    sets: [{ id: 's1', deviceId: 'dev-a', reps: 8, weightKg: 100 }],
  },
};

const empty = (id: string): DeviceData => ({ version: 1, deviceId: id, exportedAt: '', tables: { workouts: [], sets: [] } });

describe('device ID (SPEC 2)', () => {
  it('is made once and kept', () => {
    const store = memory();
    let n = 0;
    const uuid = () => `uuid-${++n}`;
    const first = deviceId(store, uuid);
    expect(deviceId(store, uuid)).toBe(first);
    expect(n).toBe(1);
  });
});

describe('backup and restore (SPEC 6)', () => {
  it('a backup file restores exactly', () => {
    const restored = readBackup(makeBackup(phoneA, phoneA.exportedAt));
    expect(restored).toEqual(phoneA);
  });

  it('restoring twice adds nothing', () => {
    const once = mergeBackup(empty('dev-b'), phoneA);
    const twice = mergeBackup(once, phoneA);
    expect(twice.tables).toEqual(once.tables);
  });

  it('a backup from another device merges by id, keeping this device its own ID', () => {
    const b: DeviceData = { ...empty('dev-b'), tables: { workouts: [{ id: 'w2', deviceId: 'dev-b', startedAt: '2026-12-16T18:00:00Z' }], sets: [] } };
    const merged = mergeBackup(b, phoneA);
    expect(merged.deviceId).toBe('dev-b');
    expect(merged.tables.workouts.map((w) => w.id).sort()).toEqual(['w1', 'w2']);
    expect(merged.tables.workouts.find((w) => w.id === 'w1')!.deviceId).toBe('dev-a');
  });

  it.todo('migrations run in order, once (src/db with node:sqlite, M2)');
  it.todo('an interrupted restore changes nothing (one transaction, M3)');
  it.todo('last time ignores unfinished workouts (M3)');
});
