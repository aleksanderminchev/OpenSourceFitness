// Device ID and backups (SPEC 2 "Device ID", 6 "Saving and backups").
import { notImplemented } from '@/logic/notImplemented';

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
  return notImplemented('makeBackup', '6');
}

export function readBackup(bytes: Uint8Array): DeviceData {
  return notImplemented('readBackup', '6');
}

/** Restore: merge by id. Restoring twice adds nothing; another device's rows are added alongside. */
export function mergeBackup(current: DeviceData, backup: DeviceData): DeviceData {
  return notImplemented('mergeBackup', '6');
}
