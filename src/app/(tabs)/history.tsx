import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, EmptyState, T } from '@/design/components';
import { space } from '@/design/tokens';

// The History tab. The month calendar arrives in M5 (SPEC 4.4).
export default function HistoryTab() {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'] }}>
        <T variant="title">History</T>
        <Card>
          <EmptyState title="No workouts yet" line="Finished workouts show here on a month calendar." />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
