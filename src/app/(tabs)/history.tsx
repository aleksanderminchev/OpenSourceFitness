import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, EmptyState, List, ListRow, T } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { finishedWorkouts } from '@/db/workouts';
import type { Workout } from '@/logic/workout';
import { workoutTotals } from '@/workout/actions';
import { volumeText } from '@/workout/format';
import { MenuSheet } from '@/workout/ui/Sheets';
import { clock, useWorkout } from '@/workout/WorkoutProvider';

// The History tab: finished workouts, newest first. The month calendar arrives in M5 (SPEC 4.4).
export default function HistoryTab() {
  const { db } = useDevice();
  const { settings, saveAsRoutine } = useWorkout();
  const [open, setOpen] = useState<Workout | null>(null);
  const done = finishedWorkouts(db);
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: 120 }}>
        <T variant="title">History</T>
        {done.length === 0 ? (
          <Card>
            <EmptyState title="No workouts yet" line="Finished workouts show here." />
          </Card>
        ) : (
          <List>
            {done.map((w, i) => {
              const t = workoutTotals(w);
              const seconds = w.finishedAt ? Math.round((Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 1000) : 0;
              const day = new Date(w.startedAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
              return <ListRow key={w.id} title={w.name ?? 'Workout'} line={`${day} · ${clock(seconds)}`} side={`${t.setsLogged} sets · ${volumeText(t.volumeKg, settings.weight)}`} last={i === done.length - 1} onPress={() => setOpen(w)} />;
            })}
          </List>
        )}
      </ScrollView>
      <MenuSheet
        title={open?.name ?? 'Workout'}
        items={open ? [{ label: 'Save as workout', onPress: () => router.push({ pathname: '/routine/edit', params: { id: saveAsRoutine(open) } }) }] : null}
        onClose={() => setOpen(null)}
      />
    </SafeAreaView>
  );
}
