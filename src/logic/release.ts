// The APK's own update check against GitHub Releases (SPEC 4.15).
import { notImplemented } from './notImplemented';

/** -1, 0 or 1, comparing "1.2.10" with "v1.2.9" numerically, part by part. */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  return notImplemented('compareVersions', '4.15');
}
