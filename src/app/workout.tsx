import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, EmptyState, RestTimerBar, T } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { lastTimeSets } from '@/db/workouts';
import { remainingS } from '@/logic/timers';
import { supersetLabels, type PlannedSet } from '@/logic/workout';
import * as A from '@/workout/actions';
import { volumeText } from '@/workout/format';
import { BreakSheet, EditSetSheet, ExercisePicker, MenuSheet, SubstituteSheet, type MenuItem } from '@/workout/ui/Sheets';
import { ExerciseCardView } from '@/workout/ui/ExerciseCardView';
import { clock, useWorkout } from '@/workout/WorkoutProvider';

const GAPS = [60, 90, 120, 180, 240];

function ask(title: string, message: string, buttons: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[]) {
  if (Platform.OS === 'web') {
    const ok = buttons.find((b) => b.style !== 'cancel');
    if (ok && window.confirm(`${title}\n\n${message}`)) ok.onPress?.();
    return;
  }
  Alert.alert(title, message, buttons);
}

// The active workout (SPEC 4, items 6–8, 13, 14; design system: ActiveWorkout).
export default function ActiveWorkoutScreen() {
  const { db, byId } = useDevice();
  const wk = useWorkout();
  const { workout, settings, timers, now } = wk;
  const unit = settings.weight;
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<{ cardId: string; set: PlannedSet } | null>(null);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ title: string; items: MenuItem[] } | null>(null);
  const [breakOpen, setBreakOpen] = useState(false);

  const lastByExercise = useMemo(() => {
    const out: Record<string, PlannedSet[]> = {};
    for (const e of workout?.exercises ?? []) out[e.exerciseId] ??= lastTimeSets(db, e.exerciseId);
    return out;
  }, [db, workout?.exercises]);

  if (!workout) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <EmptyState title="No workout running" action="Back" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }

  const labels = supersetLabels(workout);
  const totals = A.workoutTotals(workout);
  const elapsed = Math.max(0, Math.floor((now - Date.parse(workout.startedAt)) / 1000));
  const routine = workout.routineId ? wk.routines.find((r) => r.id === workout.routineId) ?? null : null;
  const restLeft = timers.rest ? remainingS(timers.rest, now) : 0;
  const breakLeft = timers.break ? (timers.break.endsAt ? remainingS({ endsAt: timers.break.endsAt, notificationId: null }, now) : Math.floor((now - timers.break.startedAt) / 1000)) : null;
  const swapCard = workout.exercises.find((e) => e.id === swapping);
  const step = unit === 'kg' ? settings.stepKg : settings.stepLb;

  const finish = () => {
    ask('Finish workout?', `${totals.setsLogged} sets logged.`, [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Finish',
        onPress: () => {
          const { routine: r, changes } = wk.finish();
          router.back();
          if (r && changes.length) {
            ask(`Update ${r.name}?`, 'This workout changed exercises, order, sets or rest.', [
              { text: 'Keep it as it was', style: 'cancel' },
              { text: 'Update', onPress: () => wk.updateRoutine(r) },
            ]);
          }
        },
      },
    ]);
  };

  const cardMenu = (cardId: string, name: string) => {
    const i = workout.exercises.findIndex((e) => e.id === cardId);
    const card = workout.exercises[i];
    const items: MenuItem[] = [
      { label: 'Swap', onPress: () => setSwapping(cardId) },
      card.supersetGroup !== null
        ? { label: 'Unlink the superset', onPress: () => wk.unlink(card.supersetGroup ?? 0) }
        : { label: 'Superset with the next exercise', onPress: () => wk.supersetWithNext(cardId) },
      { label: 'Move up', onPress: () => wk.moveCard(cardId, 'up') },
      { label: 'Move down', onPress: () => wk.moveCard(cardId, 'down') },
      { label: 'Rest 2:00 after every set', onPress: () => wk.edit((w) => A.setAllGapsRest(w, cardId, 120)) },
      { label: 'Remove from workout', danger: true, onPress: () => wk.edit((w) => A.removeExercise(w, cardId)) },
    ];
    setMenu({ title: name, items });
  };

  const gapMenu = (cardId: string, setId: string) =>
    setMenu({ title: 'Rest after this set', items: GAPS.map((g) => ({ label: clock(g), onPress: () => wk.edit((w) => A.setGapRest(w, cardId, setId, g)) })) });

  const removeLastSet = (cardId: string) => {
    const last = workout.exercises.find((e) => e.id === cardId)?.sets.at(-1);
    if (!last) return;
    const remove = () => wk.edit((w) => A.removeLastSet(w, cardId));
    if (!last.logged) { remove(); return; }
    ask('Remove the last set?', 'It is already logged.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: remove }]);
  };

  const cycleMark = (cardId: string, setId: string) =>
    wk.edit((w) => {
      const s = w.exercises.find((e) => e.id === cardId)?.sets.find((x) => x.id === setId);
      if (!s) return w;
      // normal → W → F → normal
      return !s.isWarmup && !s.toFailure ? A.toggleWarmup(w, cardId, setId) : A.toggleFailure(w, cardId, setId);
    });

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: space['4'], paddingVertical: space['2'], flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
        <Button kind="quiet" compact label="▾" accessibilityLabel="Minimise the workout" onPress={() => { wk.setMinimised(true); router.back(); }} />
        <View style={{ flex: 1 }}>
          <T variant="bodyStrong" numberOfLines={1}>{workout.name ?? 'Workout'}</T>
          <T variant="small" color="textMuted">
            {`Time ${clock(elapsed)}  Sets ${totals.setsLogged}  Volume ${volumeText(totals.volumeKg, unit)}${breakLeft !== null ? `  Break ${clock(breakLeft)}` : ''}`}
          </T>
        </View>
        <Button compact label="⏱" accessibilityLabel="Break timer" onPress={() => setBreakOpen(true)} />
        <Button kind="primary" label="Finish" onPress={finish} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: 120 }}>
        {workout.exercises.length === 0 ? <EmptyState title="No exercises yet" line="Add the first one." /> : null}
        {workout.exercises.map((card) => {
          const ex = byId(card.exerciseId);
          const name = ex?.name ?? card.exerciseId;
          return (
            <ExerciseCardView
              key={card.id}
              card={card}
              name={name}
              label={labels[card.id]}
              unit={unit}
              last={lastByExercise[card.exerciseId] ?? []}
              plannedRest={(setId) => A.restAfterLogging(workout, card.id, setId, { settings, lastTime: lastByExercise[card.exerciseId], routine }) || settings.supersetPauseS}
              onLog={(setId) => wk.log(card.id, setId)}
              onEditSet={(set) => setEditing({ cardId: card.id, set })}
              onMark={(setId) => cycleMark(card.id, setId)}
              onPartial={(setId, d) => wk.edit((w) => A.addPartial(w, card.id, setId, d))}
              onAddSet={() => wk.edit((w, ids) => A.addSet(w, card.id, ids.newId))}
              onRemoveLastSet={() => removeLastSet(card.id)}
              onAddDrop={(topId) => wk.edit((w, ids) => A.addDrop(w, card.id, topId, settings, ids.newId))}
              onAddMini={(topId) => wk.edit((w, ids) => A.addMiniSet(w, card.id, topId, ids.newId))}
              onGap={(setId) => gapMenu(card.id, setId)}
              onMenu={() => cardMenu(card.id, name)}
              onInfo={() => router.push({ pathname: '/exercise/[id]', params: { id: card.exerciseId } })}
            />
          );
        })}
        <Button label="Add exercise" wide onPress={() => setPicker(true)} />
        <Button kind="primary" label="Finish workout" wide onPress={finish} />
      </ScrollView>

      {timers.rest && restLeft > 0 ? (
        <View style={{ position: 'absolute', left: space['3'], right: space['3'], bottom: space['6'] }}>
          <RestTimerBar
            remaining={clock(restLeft)}
            fraction={restLeft / Math.max(1, timers.rest.totalS)}
            ending={restLeft <= 10}
            onMinus={() => wk.rest.adjust(-15)}
            onPlus={() => wk.rest.adjust(15)}
            onSkip={wk.rest.skip}
          />
        </View>
      ) : null}

      <ExercisePicker visible={picker} onClose={() => setPicker(false)} onPick={wk.addExercise} />
      {editing ? (
        <EditSetSheet
          key={editing.set.id}
          set={editing.set}
          unit={unit}
          step={step}
          onClose={() => setEditing(null)}
          onSave={(weightKg, reps) => wk.edit((w) => A.updateSet(w, editing.cardId, editing.set.id, { weightKg, reps }))}
          onDelete={() => wk.edit((w) => A.removeSet(w, editing.cardId, editing.set.id))}
        />
      ) : null}
      {swapCard ? (
        <SubstituteSheet
          target={byId(swapCard.exerciseId) ?? null}
          planSubstitutes={routine?.exercises.find((e) => e.exerciseId === swapCard.exerciseId)?.substitutes ?? []}
          inRoutine={!!routine}
          unit={unit}
          lastFor={(id) => lastTimeSets(db, id)[0]}
          onClose={() => setSwapping(null)}
          onSwap={(exerciseId, fromNowOn) => {
            const old = swapCard.exerciseId;
            wk.swap(swapCard.id, exerciseId);
            if (fromNowOn && routine) {
              wk.saveRoutineAs({
                ...routine,
                exercises: routine.exercises.map((e) => (e.exerciseId === old ? { ...e, exerciseId, substitutes: [old, ...(e.substitutes ?? []).filter((x) => x !== old && x !== exerciseId)] } : e)),
              });
            }
          }}
        />
      ) : null}
      <MenuSheet title={menu?.title ?? ''} items={menu?.items ?? null} onClose={() => setMenu(null)} />
      <BreakSheet visible={breakOpen} running={!!timers.break} onClose={() => setBreakOpen(false)} onStart={wk.breakTimer.start} onStop={wk.breakTimer.stop} />
    </SafeAreaView>
  );
}
