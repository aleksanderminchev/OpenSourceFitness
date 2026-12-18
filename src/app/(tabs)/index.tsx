import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, EmptyState, T, Wordmark } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { finishedWorkouts } from '@/db/workouts';
import { lastDone } from '@/logic/workout';
import { useWorkout } from '@/workout/WorkoutProvider';

// The Workout tab (SPEC 4.7): your saved workouts first, so a normal gym day is one tap.
export default function WorkoutTab() {
  const { db, byId } = useDevice();
  const wk = useWorkout();
  const done = finishedWorkouts(db);
  const open = () => { wk.setMinimised(false); router.push('/workout'); };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: 120 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark />
          <Button kind="quiet" compact label="⚙" accessibilityLabel="Settings" onPress={() => router.push('/settings')} />
        </View>

        {wk.workout ? (
          <Card accessibilityLabel="Workout running">
            <T variant="small" color="textMuted">RUNNING</T>
            <T variant="title">{wk.workout.name ?? 'Workout'}</T>
            <Button kind="primary" wide label="Open workout" onPress={open} />
          </Card>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T variant="title">Saved workouts</T>
          <Button kind="quiet" label="+ New" accessibilityLabel="New saved workout" onPress={() => router.push('/routine/edit')} />
        </View>
        {wk.routines.length === 0 ? (
          <Card><EmptyState title="No saved workouts yet" line="Make one with + New, or save a finished workout as one." /></Card>
        ) : (
          wk.routines.map((r) => {
            const names = r.exercises.map((e) => byId(e.exerciseId)?.name ?? e.exerciseId);
            const last = lastDone(r.id, done);
            return (
              <Card key={r.id} accessibilityLabel={r.name}>
                <T variant="title">{r.name}</T>
                <T variant="small" color="textMuted">
                  {names.slice(0, 3).join(' · ')}{names.length > 3 ? ` +${names.length - 3}` : ''}
                  {last ? `\nLast done ${new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}
                </T>
                <View style={{ flexDirection: 'row', gap: space['2'] }}>
                  <Button kind="primary" label="Start" disabled={!!wk.workout} onPress={() => { wk.start(r); router.push('/workout'); }} style={{ flex: 1 }} />
                  <Button label="Edit" onPress={() => router.push({ pathname: '/routine/edit', params: { id: r.id } })} />
                </View>
              </Card>
            );
          })
        )}

        <Button label="Start empty workout" wide disabled={!!wk.workout} onPress={() => { wk.start(); router.push('/workout'); }} />
      </ScrollView>
    </SafeAreaView>
  );
}
