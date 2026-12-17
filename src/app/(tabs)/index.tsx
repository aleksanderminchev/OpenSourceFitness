import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, EmptyState, T, Wordmark } from '@/design/components';
import { space } from '@/design/tokens';

// The Workout tab. Saved workouts and logging arrive in M3 (SPEC 4.7, 10).
export default function WorkoutTab() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'] }}>
        <View style={{ paddingVertical: space['2'] }}>
          <Wordmark />
        </View>
        <T variant="title">Workout</T>
        <Card>
          <EmptyState title="Nothing to log yet" line="Saved workouts and logging come in milestone 3. Your data will stay on this phone." />
        </Card>
        <Button kind="quiet" label="Design system" accessibilityLabel="Open the design system showcase" onPress={() => router.push('/design')} />
      </ScrollView>
    </SafeAreaView>
  );
}
