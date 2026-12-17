import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, EmptyState, ListRow, SearchField, T } from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, space } from '@/design/tokens';
import { catalogue } from '@/logic/catalogue';
import type { BodyPart } from '@/logic/types';

const parts: BodyPart[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'full body', 'cardio', 'neck'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// The Exercises tab: the shipped catalogue, grouped by body part, with search (SPEC 4.10; details come in M2).
export default function ExercisesTab() {
  const { c } = useTheme();
  const [query, setQuery] = useState('');
  const [part, setPart] = useState<BodyPart | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogue
      .filter((e) => (!part || e.bodyPart === part) && (!q || e.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [query, part]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ padding: space['4'], gap: space['3'] }}>
        <T variant="title">Exercises</T>
        <SearchField value={query} onChangeText={setQuery} placeholder={`Search ${catalogue.length} exercises`} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space['2'] }}>
          {parts.map((p) => (
            <Chip key={p} label={cap(p)} on={part === p} onPress={() => setPart(part === p ? null : p)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(e) => e.id}
        style={{ marginHorizontal: space['4'], borderRadius: radius.lg, backgroundColor: c.surface }}
        initialNumToRender={20}
        ListEmptyComponent={<EmptyState title="No exercise found" line="Try fewer letters, or another body part." />}
        renderItem={({ item, index }) => (
          <ListRow title={item.name} line={`${item.bodyPart} · ${item.resistance}`} last={index === rows.length - 1} />
        )}
      />
    </SafeAreaView>
  );
}
