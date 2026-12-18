import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, EmptyState, ListRow, OptionList, SearchField, Sheet, T } from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { MUSCLES, patternLabel } from '@/logic/categories';
import type { BodyPart, Exercise } from '@/logic/types';

const parts: BodyPart[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'full body', 'cardio', 'neck'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type FilterKey = 'pattern' | 'resistance' | 'muscle';
const filterNames: Record<FilterKey, string> = { pattern: 'Movement', resistance: 'Equipment', muscle: 'Muscle' };

function matches(e: Exercise, key: FilterKey, value: string) {
  if (key === 'pattern') return e.pattern === value;
  if (key === 'resistance') return e.resistance === value;
  return e.primaryMuscles.includes(value) || e.secondaryMuscles.includes(value);
}

// The Exercises tab (SPEC 4, item 2): grouped by body part; search; filters for movement, equipment, muscle.
export default function ExercisesTab() {
  const { c } = useTheme();
  const { exercises } = useDevice();
  const [query, setQuery] = useState('');
  const [part, setPart] = useState<BodyPart | null>(null);
  const [filters, setFilters] = useState<Partial<Record<FilterKey, string>>>({});
  const [open, setOpen] = useState<FilterKey | null>(null);

  const active = useMemo(() => exercises.filter((e) => !e.archived), [exercises]);
  const options = useMemo(() => {
    const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
    return {
      pattern: uniq(active.map((e) => e.pattern)).map((v) => ({ value: v, label: cap(patternLabel(v)) })),
      resistance: uniq(active.map((e) => e.resistance)).map((v) => ({ value: v, label: cap(v) })),
      muscle: MUSCLES.map((v) => ({ value: v, label: cap(v) })),
    };
  }, [active]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return active
      .filter((e) => (!part || e.bodyPart === part) && (!q || e.name.toLowerCase().includes(q)))
      .filter((e) => (Object.entries(filters) as [FilterKey, string][]).every(([k, v]) => matches(e, k, v)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [active, query, part, filters]);

  const pick = (key: FilterKey, value: string) => {
    setFilters((f) => (f[key] === value ? { ...f, [key]: undefined } : { ...f, [key]: value }));
    setOpen(null);
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ padding: space['4'], gap: space['3'] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T variant="title">Exercises</T>
          <Button kind="quiet" label="+ New" accessibilityLabel="New custom exercise" onPress={() => router.push('/exercise/edit')} />
        </View>
        <SearchField value={query} onChangeText={setQuery} placeholder={`Search ${active.length} exercises`} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space['2'] }}>
          {parts.map((p) => (
            <Chip key={p} label={cap(p)} on={part === p} onPress={() => setPart(part === p ? null : p)} />
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: space['2'], flexWrap: 'wrap' }}>
          {(Object.keys(filterNames) as FilterKey[]).map((k) => {
            const value = filters[k];
            const shown = value && (k === 'pattern' ? patternLabel(value) : value);
            return <Chip key={k} label={shown ? `${filterNames[k]}: ${shown}` : `${filterNames[k]} ▾`} on={!!value} onPress={() => setOpen(k)} />;
          })}
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(e) => e.id}
        style={{ marginHorizontal: space['4'], borderRadius: radius.lg, backgroundColor: c.surface }}
        initialNumToRender={20}
        ListEmptyComponent={<EmptyState title="No exercise found" line="Try fewer letters, or clear a filter." />}
        renderItem={({ item, index }) => (
          <ListRow
            title={item.name}
            line={`${item.bodyPart} · ${item.resistance}${item.custom ? ' · yours' : ''}`}
            last={index === rows.length - 1}
            onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
          />
        )}
      />
      <Sheet visible={open !== null} title={open ? filterNames[open] : ''} onClose={() => setOpen(null)}>
        {open ? <OptionList options={options[open]} selected={[filters[open]].filter((v): v is string => !!v)} onSelect={(v) => pick(open, v)} /> : null}
      </Sheet>
    </SafeAreaView>
  );
}
