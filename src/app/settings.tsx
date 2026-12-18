import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Card, Chip, NumberField, T } from '@/design/components';
import { useTheme } from '@/design/theme';
import { space } from '@/design/tokens';
import { makeBackup, readBackup } from '@/db/backup';
import { useDevice } from '@/db/DeviceProvider';
import { migrations } from '@/db/migrations';
import { exportAll, restoreAll, type Settings } from '@/db/workouts';
import { pickBackup, shareBackup } from '@/workout/platform';
import { clock, useWorkout } from '@/workout/WorkoutProvider';

// Settings (SPEC 5): backup, units (4.16), rest, drops and rest-pause, theme.
export default function SettingsScreen() {
  const { db, deviceId, refresh } = useDevice();
  const { setTheme } = useTheme();
  const wk = useWorkout();
  const s = wk.settings;
  const [msg, setMsg] = useState<string | null>(null);
  const set = (patch: Partial<Settings>) => wk.saveSettingsTo({ ...s, ...patch });

  const backup = async () => {
    const day = new Date().toISOString().slice(0, 10);
    await shareBackup(makeBackup(exportAll(db, deviceId, migrations.length), new Date().toISOString()), `fitnesstracker-${day}.ftbackup`);
    setMsg('Backup made. Keep the file somewhere safe, such as iCloud Drive or Google Drive.');
  };
  const restore = async () => {
    try {
      const bytes = await pickBackup();
      if (!bytes) return;
      const added = restoreAll(db, readBackup(bytes));
      refresh();
      setMsg(added ? `Restored: ${added} records added. Restart the app to see them everywhere.` : 'Nothing new in that backup.');
    } catch (e) {
      setMsg(`That file could not be restored: ${(e as Error).message}`);
    }
  };

  const stepper = (label: string, value: number, text: string, delta: number, min: number, max: number, key: keyof Settings) => (
    <NumberField label={label} value={text} onMinus={() => set({ [key]: Math.max(min, value - delta) } as Partial<Settings>)} onPlus={() => set({ [key]: Math.min(max, value + delta) } as Partial<Settings>)} />
  );

  return (
    <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: space['6'] }}>
      <Card>
        <T variant="bodyStrong">Backup</T>
        <T color="textMuted">Everything stays on this phone. A backup file is how you keep it safe and move to a new phone.</T>
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Button kind="primary" label="Make a backup" onPress={() => void backup()} />
          <Button label="Restore" onPress={() => void restore()} />
        </View>
        {msg ? <T variant="small" color="done">{msg}</T> : null}
      </Card>

      <Card>
        <T variant="bodyStrong">Units</T>
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="Metric · kg, km" on={s.weight === 'kg' && s.distance === 'km'} onPress={() => set({ weight: 'kg', distance: 'km' })} />
          <Chip label="Imperial · lb, mi" on={s.weight === 'lb' && s.distance === 'mi'} onPress={() => set({ weight: 'lb', distance: 'mi' })} />
        </View>
        <T variant="small" color="textMuted">Set separately</T>
        <View style={{ flexDirection: 'row', gap: space['2'], flexWrap: 'wrap' }}>
          <Chip label="kg" on={s.weight === 'kg'} onPress={() => set({ weight: 'kg' })} />
          <Chip label="lb" on={s.weight === 'lb'} onPress={() => set({ weight: 'lb' })} />
          <Chip label="km" on={s.distance === 'km'} onPress={() => set({ distance: 'km' })} />
          <Chip label="mi" on={s.distance === 'mi'} onPress={() => set({ distance: 'mi' })} />
        </View>
        {stepper('Weight step in kg', s.stepKg, `${s.stepKg} kg`, 0.5, 0.5, 10, 'stepKg')}
        {stepper('Weight step in lb', s.stepLb, `${s.stepLb} lb`, 1, 1, 20, 'stepLb')}
      </Card>

      <Card>
        <T variant="bodyStrong">Rest</T>
        {stepper('Default rest', s.defaultRestS, clock(s.defaultRestS), 15, 0, 1800, 'defaultRestS')}
        {stepper('Rest after a warm-up', s.warmupRestS, clock(s.warmupRestS), 15, 0, 1800, 'warmupRestS')}
        {stepper('Pause inside a superset', s.supersetPauseS, clock(s.supersetPauseS), 5, 0, 120, 'supersetPauseS')}
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="Rest timer starts by itself" on={s.autoStartRest} onPress={() => set({ autoStartRest: !s.autoStartRest })} />
        </View>
      </Card>

      <Card>
        <T variant="bodyStrong">Drop sets and rest-pause</T>
        {stepper('Drop step', s.dropPercent, `${s.dropPercent} %`, 1, 20, 30, 'dropPercent')}
        {stepper('Rest-pause pause', s.restPauseS, `${s.restPauseS} s`, 1, 10, 20, 'restPauseS')}
      </Card>

      <Card>
        <T variant="bodyStrong">Colours</T>
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="Dark" on={s.theme === 'dark'} onPress={() => { set({ theme: 'dark' }); setTheme('dark'); }} />
          <Chip label="Colour-blind safe" on={s.theme === 'colourblind'} onPress={() => { set({ theme: 'colourblind' }); setTheme('colourblind'); }} />
        </View>
      </Card>
    </ScrollView>
  );
}
