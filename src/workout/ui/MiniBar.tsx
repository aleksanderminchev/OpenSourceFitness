// The minimised active workout: one plain bar above the tab bar with the name, elapsed time and the one running timer (SPEC 4.9).
import { router } from 'expo-router';
import { View } from 'react-native';

import { Press, T } from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, shadow, space, touch } from '@/design/tokens';
import { barTimer } from '@/logic/timers';

import { clock, useWorkout } from '../WorkoutProvider';

export function MiniBar() {
  const { c } = useTheme();
  const wk = useWorkout();
  if (!wk.workout) return null;
  const elapsed = Math.max(0, Math.floor((wk.now - Date.parse(wk.workout.startedAt)) / 1000));
  const brk = wk.timers.break;
  const timer = barTimer(
    { rest: wk.timers.rest, break: brk?.endsAt ? { endsAt: brk.endsAt, notificationId: null } : null, minimised: true, activeWorkoutId: wk.workout.id },
    wk.now,
  );
  const label = timer ? `${timer.label} ${clock(timer.remainingS)}` : null;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`${wk.workout.name ?? 'Workout'}, ${clock(elapsed)}${label ? `, ${label}` : ''}. Open workout`}
      onPress={() => { wk.setMinimised(false); router.push('/workout'); }}
      style={{ marginHorizontal: space['3'], marginBottom: space['2'], minHeight: touch.min, paddingHorizontal: space['4'], borderRadius: radius.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.divider, flexDirection: 'row', alignItems: 'center', gap: space['3'], boxShadow: shadow.elevation2 }}>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong" numberOfLines={1}>{wk.workout.name ?? 'Workout'}</T>
        <T variant="small" color="textMuted">{clock(elapsed)}</T>
      </View>
      {timer ? <T variant="rowNumber" color={timer.label === 'REST' ? (timer.remainingS <= 10 ? 'warning' : 'rest') : 'text'}>{label}</T> : null}
      <T variant="rowNumber" color="textMuted">▴</T>
    </Press>
  );
}
