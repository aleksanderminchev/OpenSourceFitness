// Device ID and backups (SPEC 2 "Device ID", 6 "Saving and backups").
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';

export interface KeyValue {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/** The random installation ID: made once on first start, then kept. Never a hardware ID. */
export function deviceId(store: KeyValue, randomUuid: () => string): string {
  const existing = store.get('device_id');
  if (existing) return existing;
  const id = randomUuid();
  store.set('device_id', id);
  return id;
}

export interface Row {
  id: string;
  deviceId: string;
  [field: string]: unknown;
}

/** Everything on the device, by table. */
export interface DeviceData {
  version: number;
  deviceId: string;
  exportedAt: string;
  tables: Record<string, Row[]>;
}

export function makeBackup(data: Omit<DeviceData, 'exportedAt'>, now: string): Uint8Array {
  return gzipSync(strToU8(JSON.stringify({ ...data, exportedAt: now })));
}

export function readBackup(bytes: Uint8Array): DeviceData {
  const data = JSON.parse(strFromU8(gunzipSync(bytes))) as DeviceData;
  if (typeof data.version !== 'number' || typeof data.deviceId !== 'string' || typeof data.tables !== 'object') {
    throw new Error('This is not a FitnessTracker backup');
  }
  return data;
}

/** Restore: merge by id. Restoring twice adds nothing; another device's rows are added alongside. */
export function mergeBackup(current: DeviceData, backup: DeviceData): DeviceData {
  const tables: Record<string, Row[]> = {};
  for (const name of new Set([...Object.keys(current.tables), ...Object.keys(backup.tables)])) {
    const mine = current.tables[name] ?? [];
    const have = new Set(mine.map((r) => r.id));
    tables[name] = [...mine, ...(backup.tables[name] ?? []).filter((r) => !have.has(r.id))];
  }
  return { ...current, version: Math.max(current.version, backup.version), tables };
}
