import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Card, Chip, Field, NumberField, T } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import type { SetKind } from '@/logic/types';
import { moveRoutineExercise, type Routine, type RoutineExercise } from '@/logic/workout';
import { dropTarget, type Rect } from '@/workout/gestures';
import { ask } from '@/workout/platform';
import { DragBlock, DropLine } from '@/workout/ui/DragBlock';
import { ExercisePicker } from '@/workout/ui/Sheets';
import { clock, useWorkout } from '@/workout/WorkoutProvider';

const kinds: { value: SetKind; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'drop', label: 'Drop set' },
  { value: 'rest_pause', label: 'Rest-pause' },
];

// Making and changing a saved workout (SPEC 4.7): name, exercises in order (drag, 4.9), sets, rep range, rest, set kind.
export default function EditRoutine() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { byId, newId } = useDevice();
  const wk = useWorkout();
  const existing = id ? wk.routines.find((r) => r.id === id) : undefined;
  const [r, setR] = useState<Routine>(() => existing ?? { id: newId(), name: '', exercises: [] });
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setEx = (i: number, patch: Partial<RoutineExercise>) => setR({ ...r, exercises: r.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const rects = useRef<Rect[]>([]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const landing = (from: number, dy: number) => dropTarget(rects.current.slice(0, r.exercises.length), from, dy);
  const keys = r.exercises.map((e, i) => `${e.exerciseId}-${r.exercises.slice(0, i).filter((o) => o.exerciseId === e.exerciseId).length}`);
  const save = () => {
    try {
      wk.saveRoutineAs(r);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = (routine: Routine) => ask(`Delete ${routine.name}?`, 'Workouts you did from it stay in History.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { wk.saveRoutineAs({ ...routine, archived: true }); router.back(); } },
  ]);

  return (
    <ScrollView scrollEnabled={!drag} contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: space['6'] }} keyboardShouldPersistTaps="handled">
      <Field label="Name" value={r.name} onChangeText={(name) => setR({ ...r, name })} placeholder="Upper A" maxLength={80} />
      {r.exercises.map((e, i) => {
        const name = byId(e.exerciseId)?.name ?? e.exerciseId;
        const others = drag ? i - (i > drag.from ? 1 : 0) : -1;
        const last = r.exercises.length - 1;
        return (
          <Fragment key={keys[i]}>
            {drag && i !== drag.from && others === drag.to ? <DropLine /> : null}
            <DragBlock
              name={name}
              onRect={(rect) => { rects.current[i] = rect; }}
              onDrag={(dy) => setDrag(dy === null ? null : { from: i, to: landing(i, dy) })}
              onDrop={(dy) => setR(moveRoutineExercise(r, i, landing(i, dy)))}>
              {(handle) => (
                <Card accessibilityLabel={name}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
                    {handle}
                    <T variant="bodyStrong" style={{ flex: 1 }}>{name}</T>
                  </View>
                  <NumberField label="Sets" value={String(e.targetSets)} onMinus={() => setEx(i, { targetSets: Math.max(1, e.targetSets - 1) })} onPlus={() => setEx(i, { targetSets: Math.min(20, e.targetSets + 1) })} />
                  <NumberField label="Reps from" value={String(e.repMin)} onMinus={() => setEx(i, { repMin: Math.max(0, e.repMin - 1) })} onPlus={() => setEx(i, { repMin: e.repMin + 1, repMax: Math.max(e.repMax, e.repMin + 1) })} />
                  <NumberField label="Reps to" value={String(e.repMax)} onMinus={() => setEx(i, { repMax: Math.max(e.repMin, e.repMax - 1) })} onPlus={() => setEx(i, { repMax: e.repMax + 1 })} />
                  <NumberField label="Rest" value={clock(e.restS ?? 90)} onMinus={() => setEx(i, { restS: Math.max(0, (e.restS ?? 90) - 15) })} onPlus={() => setEx(i, { restS: Math.min(1800, (e.restS ?? 90) + 15) })} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }}>
                    {kinds.map((k) => <Chip key={k.value} label={k.label} on={e.setKind === k.value} onPress={() => setEx(i, { setKind: k.value })} />)}
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <Button compact kind="danger" label="Remove" onPress={() => setR({ ...r, exercises: r.exercises.filter((_, j) => j !== i) })} />
                  </View>
                </Card>
              )}
            </DragBlock>
            {drag && i === last && drag.to === last && drag.from !== i ? <DropLine /> : null}
          </Fragment>
        );
      })}
      <Button label="Add exercise" wide onPress={() => setPicker(true)} />
      {error ? <T color="danger">{error}</T> : null}
      <Button kind="primary" wide label="Save" onPress={save} />
      {existing ? (
        <Button kind="danger" wide label="Delete" onPress={() => remove(existing)} />
      ) : null}
      <ExercisePicker
        visible={picker}
        onClose={() => setPicker(false)}
        onPick={(exerciseId) => setR({ ...r, exercises: [...r.exercises, { exerciseId, supersetGroup: null, restS: 90, targetSets: 3, repMin: 8, repMax: 12, setKind: 'normal' }] })}
      />
    </ScrollView>
  );
}
