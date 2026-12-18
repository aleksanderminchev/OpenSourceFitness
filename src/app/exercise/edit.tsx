import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Chip, Field, T } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { addCustomExercise, updateCustomExercise, type NewExercise } from '@/db/store';
import { bodyPartOf, EQUIPMENT, MUSCLES, PATTERNS, patternLabel, resistanceOf } from '@/logic/categories';
import type { TrackingType } from '@/logic/types';

const tracking: { value: TrackingType; label: string }[] = [
  { value: 'weight_reps', label: 'Weight and reps' },
  { value: 'reps', label: 'Reps' },
  { value: 'duration', label: 'Time' },
  { value: 'weight_duration', label: 'Weight and time' },
  { value: 'distance_duration', label: 'Distance and time' },
];
const forces = ['push', 'pull', 'static'] as const;

function Choices<V extends string>({ title, values, label = (v) => v, selected, onPick }: { title: string; values: readonly V[]; label?: (v: V) => string; selected: (v: V) => boolean; onPick: (v: V) => void }) {
  return (
    <View style={{ gap: space['2'] }}>
      <T variant="small" color="textMuted">{title}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }}>
        {values.map((v) => <Chip key={v} label={label(v)} on={selected(v)} onPress={() => onPick(v)} />)}
      </View>
    </View>
  );
}

// New or edited custom exercise (SPEC 4, item 5; 4.10: you pick the movement pattern).
export default function EditExercise() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, byId, deviceId, newId, now, refresh } = useDevice();
  const existing = id ? byId(id) : undefined;
  const [form, setForm] = useState<NewExercise>(() => existing
    ? { name: existing.name, equipment: existing.equipment, force: existing.force, mechanic: existing.mechanic, primaryMuscles: existing.primaryMuscles, secondaryMuscles: existing.secondaryMuscles, pattern: existing.pattern, trackingType: existing.trackingType, category: existing.category }
    : { name: '', equipment: 'machine', force: 'push', mechanic: 'compound', primaryMuscles: [], pattern: null, trackingType: 'weight_reps' });
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<NewExercise>) => setForm((f) => ({ ...f, ...patch }));
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const save = () => {
    try {
      const saved = existing ? updateCustomExercise(db, existing.id, form) : addCustomExercise(db, form, { id: newId(), deviceId, now: now() });
      refresh();
      router.replace({ pathname: '/exercise/[id]', params: { id: saved.id } });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const toggleMuscle = (m: string) => set({ primaryMuscles: form.primaryMuscles.includes(m) ? form.primaryMuscles.filter((x) => x !== m) : [...form.primaryMuscles, m] });
  const summary = form.primaryMuscles.length
    ? `${bodyPartOf({ category: form.category ?? 'strength', primaryMuscles: form.primaryMuscles })} · ${resistanceOf({ name: form.name, equipment: form.equipment })}`
    : 'Pick a main muscle';

  return (
    <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: space['6'] }} keyboardShouldPersistTaps="handled">
      <Field label="Name" value={form.name} onChangeText={(name) => set({ name })} placeholder="Hammer Strength Chest Press" maxLength={120} />
      <Choices title="Main muscles (first one sets the body part)" values={MUSCLES} label={cap} selected={(m) => form.primaryMuscles.includes(m)} onPick={toggleMuscle} />
      <Choices title="Equipment" values={EQUIPMENT} label={cap} selected={(v) => form.equipment === v} onPick={(equipment) => set({ equipment })} />
      <Choices title="Movement" values={PATTERNS} label={(p) => cap(patternLabel(p))} selected={(p) => form.pattern === p} onPick={(pattern) => set({ pattern })} />
      <Choices title="Push or pull" values={forces} label={cap} selected={(f) => form.force === f} onPick={(force) => set({ force })} />
      <Choices title="What you log" values={tracking.map((t) => t.value)} label={(v) => tracking.find((t) => t.value === v)?.label ?? v} selected={(v) => form.trackingType === v} onPick={(trackingType) => set({ trackingType })} />
      <T variant="small" color="textMuted">Files under: {summary}</T>
      {error ? <T color="danger">{error}</T> : null}
      <Button kind="primary" wide label={existing ? 'Save changes' : 'Add exercise'} onPress={save} />
    </ScrollView>
  );
}
