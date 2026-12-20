// Phone-specific pieces behind small interfaces, with web fallbacks (SPEC 4.15): alerts, haptics, backup files.
import { randomUUID } from 'expo-crypto';
import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { shareAsync } from 'expo-sharing';
import { Alert, Platform } from 'react-native';

import type { AlertScheduler } from '@/logic/timers';

const web = Platform.OS === 'web';

if (!web) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

let asked = false;
async function askOnce() {
  if (asked || web) return;
  asked = true;
  await Notifications.requestPermissionsAsync().catch(() => {});
}

/**
 * "Rest over" alerts. On the phone: a local notification at the end time, so it arrives with the phone locked.
 * On the web app there is none (SPEC 4.15): the rest bar turns yellow in its last 10 seconds instead.
 */
export function alertScheduler(title: string): AlertScheduler {
  return {
    schedule(at) {
      const id = randomUUID();
      if (!web) {
        void askOnce().then(() =>
          Notifications.scheduleNotificationAsync({
            identifier: id,
            content: { title, body: 'Time for the next set', sound: true },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
          }).catch(() => {}),
        );
      }
      return id;
    },
    cancel(id) {
      if (!web) void Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    },
  };
}

export const haptics = {
  logged: () => (web ? undefined : void impactAsync(ImpactFeedbackStyle.Medium).catch(() => {})),
  restOver: () => (web ? undefined : void notificationAsync(NotificationFeedbackType.Success).catch(() => {})),
};

/** Shares a backup file (Files, iCloud Drive, Google Drive, email); on the web, downloads it. */
export async function shareBackup(bytes: Uint8Array, name: string): Promise<void> {
  if (web) {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/gzip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(bytes);
  await shareAsync(file.uri, { mimeType: 'application/gzip', dialogTitle: 'Save your backup' });
}

/** Lets you pick a backup file; null if you cancel. */
export async function pickBackup(): Promise<Uint8Array | null> {
  const r = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, base64: false });
  if (r.canceled) return null;
  const asset = r.assets[0];
  if (web && asset.file) return new Uint8Array(await asset.file.arrayBuffer());
  return new File(asset.uri).bytes();
}

/** A question with buttons: the system alert on the phone, the browser's confirm on the web. */
export function ask(title: string, message: string, buttons: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[]): void {
  if (web) {
    const ok = buttons.find((b) => b.style !== 'cancel');
    if (ok && window.confirm(`${title}\n\n${message}`)) ok.onPress?.();
    return;
  }
  Alert.alert(title, message, buttons);
}
