import { router } from 'expo-router';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, EmptyState, PullDown, RestTimerBar, RestTimerFull, SupersetRail, T, Toast, supersetColour } from '@/design/components';
import { space, touch } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { exerciseHistory, lastTimeSets } from '@/db/workouts';
import { pauseRemainingS, pausing } from '@/logic/setKinds';
import { remainingS } from '@/logic/timers';
import { moveCard, nextUp, supersetLabels, type PlannedSet, type WorkoutExercise } from '@/logic/workout';
import * as A from '@/workout/actions';
import { volumeText } from '@/workout/format';
import { guidesFrom } from '@/workout/guide';
import { BreakSheet, EditSetSheet, ExercisePicker, MenuSheet, SubstituteSheet, type MenuItem } from '@/workout/ui/Sheets';
import { dropTarget, restIndexFor, type Rect } from '@/workout/gestures';
import { BreakPill } from '@/workout/ui/BreakPill';
import { ask } from '@/workout/platform';
import { DragBlock, DropLine } from '@/workout/ui/DragBlock';
import { ExerciseCardView } from '@/workout/ui/ExerciseCardView';
import { clock, useWorkout } from '@/workout/WorkoutProvider';

const GAPS = [60, 90, 120, 180, 240];

/** Cards in order, with each superset's members kept together for its rail. */
function blocksOf(cards: WorkoutExercise[]): WorkoutExercise[][] {
  const out: WorkoutExercise[][] = [];
  for (const c of cards) {
    const last = out.at(-1);
    if (last && c.supersetGroup !== null && last[0].supersetGroup === c.supersetGroup) last.push(c);
    else out.push([c]);
  }
  return out;
}

// The active workout (SPEC 4, items 6–8, 13, 14; design system: ActiveWorkout).
export default function ActiveWorkoutScreen() {
  const { db, byId, exercises } = useDevice();
  const wk = useWorkout();
  const { workout, settings, timers, now } = wk;
  const unit = settings.weight;
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<{ cardId: string; set: PlannedSet } | null>(null);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ title: string; items: MenuItem[] } | null>(null);
  const [breakOpen, setBreakOpen] = useState(false);
  // Dragging a card (SPEC 4.9): each block's place in the list, which block is held, and where it would land.
  const rects = useRef<Rect[]>([]);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const { undoMessage, dismissUndo } = wk;
  useEffect(() => {
    if (!undoMessage) return undefined;
    const t = setTimeout(dismissUndo, 5000);
    return () => clearTimeout(t);
  }, [undoMessage, dismissUndo]);

  const lastByExercise = useMemo(() => {
    const out: Record<string, PlannedSet[]> = {};
    for (const e of workout?.exercises ?? []) out[e.exerciseId] ??= lastTimeSets(db, e.exerciseId);
    return out;
  }, [db, workout?.exercises]);

  // Averages and suggestions (SPEC 4.3): history does not change while a workout runs.
  const guides = useMemo(() => guidesFrom(exerciseHistory(db), exercises, settings), [db, exercises, settings]);
  const guideOf = (exerciseId: string) => {
    const ex = byId(exerciseId);
    return ex ? guides(ex, wk.unitOf(exerciseId)) : null;
  };

  if (!workout) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <EmptyState title="No workout running" action="Back" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }

  const labels = supersetLabels(workout);
  const blocks = blocksOf(workout.exercises);
  const minimise = () => { wk.setMinimised(true); router.back(); };
  const groupIndex = (cardId: string) => (labels[cardId] ?? 'A').charCodeAt(0) - 65;
  const next = nextUp(workout);
  const nextCard = next ? workout.exercises.find((e) => e.id === next.workoutExerciseId) : undefined;
  const nextText = nextCard && next ? `${byId(nextCard.exerciseId)?.name ?? nextCard.exerciseId} · next set ${next.setIndex + 1}` : undefined;
  const totals = A.workoutTotals(workout);
  const elapsed = Math.max(0, Math.floor((now - Date.parse(workout.startedAt)) / 1000));
  const routine = workout.routineId ? wk.routines.find((r) => r.id === workout.routineId) ?? null : null;
  const restLeft = timers.rest ? remainingS(timers.rest, now) : 0;
  const breakLeft = timers.break ? (timers.break.endsAt ? remainingS({ endsAt: timers.break.endsAt, notificationId: null }, now) : Math.floor((now - timers.break.startedAt) / 1000)) : null;
  const swapCard = workout.exercises.find((e) => e.id === swapping);
  const editingExercise = workout.exercises.find((e) => e.id === editing?.cardId)?.exerciseId;
  const editUnit = editingExercise ? wk.unitOf(editingExercise) : unit;
  const editingGuide = editingExercise ? guideOf(editingExercise) : null;
  const editingSuggestion = editingGuide?.kind === 'suggestion' ? editingGuide : null;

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

  const pauseOf = (sets: PlannedSet[]) => {
    const p = pausing(sets);
    return p ? { afterSetId: p.afterSetId, leftS: pauseRemainingS(p.startedAt, settings.restPauseS, now) } : null;
  };

  // SPEC 4.16: two taps, so the unit never swaps by accident.
  const unitMenu = (exerciseId: string, name: string) => {
    const shown = wk.unitOf(exerciseId);
    const other = shown === 'kg' ? 'lb' : 'kg';
    const items: MenuItem[] = wk.hasOwnUnit(exerciseId)
      ? [
        { label: `Back to ${settings.weight} for this exercise`, onPress: () => wk.setUnitOf(exerciseId, null) },
        { label: `Show everything in ${shown}`, onPress: () => { wk.setUnitOf(exerciseId, null); wk.saveSettingsTo({ ...settings, weight: shown }); } },
      ]
      : [
        { label: `Show everything in ${other}`, onPress: () => wk.saveSettingsTo({ ...settings, weight: other }) },
        { label: `Only this exercise in ${other}`, onPress: () => wk.setUnitOf(exerciseId, other) },
      ];
    setMenu({ title: name, items });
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
      <PullDown onPull={minimise}>
      <View style={{ paddingHorizontal: space['4'], paddingVertical: space['2'], flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
        <Button kind="quiet" compact label="▾" accessibilityLabel="Minimise the workout" onPress={minimise} />
        <View style={{ flex: 1 }}>
          <T variant="bodyStrong" numberOfLines={1}>{workout.name ?? 'Workout'}</T>
          <T variant="small" color="textMuted">
            {`Time ${clock(elapsed)}  Sets ${totals.setsLogged}  Volume ${volumeText(totals.volumeKg, unit)}${breakLeft !== null ? `  Break ${clock(breakLeft)}` : ''}`}
          </T>
        </View>
        <Button compact label="⏱" accessibilityLabel="Break timer" onPress={() => setBreakOpen(true)} />
        <Button kind="primary" label="Finish" onPress={finish} />
      </View>
      </PullDown>

      <ScrollView scrollEnabled={!drag} contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: timers.rest && restLeft > 0 && wk.restFull ? 340 : 120 }}>
        {workout.exercises.length === 0 ? <EmptyState title="No exercises yet" line="Add the first one." /> : null}
        {blocks.map((block, bi) => {
          const cards = (handle: ReactNode) => block.map((card, ci) => {
            const ex = byId(card.exerciseId);
            const name = ex?.name ?? card.exerciseId;
            return (
              <ExerciseCardView
                key={card.id}
                card={card}
                name={name}
                label={labels[card.id]}
                handle={ci === 0 ? handle : null}
                onDeleteSet={(setId, mark) => wk.editUndoable(`Set ${mark} deleted`, (w) => A.removeSet(w, card.id, setId))}
                ring={card.supersetGroup !== null && next?.workoutExerciseId === card.id ? supersetColour(groupIndex(card.id)) : null}
                unit={wk.unitOf(card.exerciseId)}
                ownUnit={wk.hasOwnUnit(card.exerciseId)}
                pause={pauseOf(card.sets)}
                onUnit={() => unitMenu(card.exerciseId, name)}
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
          });
          const first = block[0];
          const name = byId(first.exerciseId)?.name ?? first.exerciseId;
          const others = drag ? bi - (bi > drag.from ? 1 : 0) : -1;
          return (
            <Fragment key={first.id}>
              {drag && bi !== drag.from && others === drag.to ? <DropLine /> : null}
              <DragBlock
                name={labels[first.id] ? `superset ${(labels[first.id] ?? 'A').charAt(0)}` : name}
                onRect={(r) => { rects.current[bi] = r; }}
                onDrag={(dy) => setDrag(dy === null ? null : { from: bi, to: dropTarget(rects.current.slice(0, blocks.length), bi, dy) })}
                onDrop={(dy) => {
                  const to = dropTarget(rects.current.slice(0, blocks.length), bi, dy);
                  if (to === bi) return;
                  wk.editUndoable('Moved', (w) => moveCard(w, first.id, restIndexFor(blocks.map((b) => b.length), bi, to)));
                }}>
                {(handle) => (first.supersetGroup !== null && block.length > 1
                  ? <SupersetRail letter={(labels[first.id] ?? 'A').charAt(0)} group={groupIndex(first.id)}>{cards(handle)}</SupersetRail>
                  : cards(handle))}
              </DragBlock>
              {drag && bi === blocks.length - 1 && drag.to === blocks.length - 1 && drag.from !== bi ? <DropLine /> : null}
            </Fragment>
          );
        })}
        <Button label="Add exercise" wide onPress={() => setPicker(true)} />
        <Button kind="primary" label="Finish workout" wide onPress={finish} />
        <Button kind="quiet" label="Save as workout" wide onPress={() => router.push({ pathname: '/routine/edit', params: { id: wk.saveAsRoutine(workout) } })} />
      </ScrollView>

      {timers.rest && restLeft > 0 ? (
        <View style={{ position: 'absolute', left: space['3'], right: space['3'], bottom: space['6'] }}>
          {wk.restFull ? (
            <RestTimerFull
              remaining={clock(restLeft)}
              total={clock(timers.rest.totalS)}
              fraction={restLeft / Math.max(1, timers.rest.totalS)}
              context={nextText}
              ending={restLeft <= 10}
              onMinus={() => wk.rest.adjust(-15)}
              onPlus={() => wk.rest.adjust(15)}
              onSkip={wk.rest.skip}
              onClose={() => wk.setRestFull(false)}
            />
          ) : (
            <RestTimerBar
              remaining={clock(restLeft)}
              fraction={restLeft / Math.max(1, timers.rest.totalS)}
              ending={restLeft <= 10}
              onMinus={() => wk.rest.adjust(-15)}
              onPlus={() => wk.rest.adjust(15)}
              onSkip={wk.rest.skip}
              onOpen={() => wk.setRestFull(true)}
            />
          )}
        </View>
      ) : null}
      <BreakPill bottom={timers.rest && restLeft > 0 ? (wk.restFull ? 300 : touch.min + space['6'] + space['3']) : space['6']} />

      <ExercisePicker
        visible={picker}
        onClose={() => setPicker(false)}
        onPick={wk.addExercise}
        lineFor={(e) => {
          const g = guideOf(e.id);
          return g ? (g.kind === 'averages' ? `Your average ${g.line}` : `${g.line} · ${g.quality}`) : undefined;
        }}
      />
      {editing ? (
        <EditSetSheet
          key={editing.set.id}
          set={editing.set}
          unit={editUnit}
          step={editUnit === 'kg' ? settings.stepKg : settings.stepLb}
          suggestion={editingSuggestion}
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
      {wk.undoMessage ? (
        <View style={{ position: 'absolute', left: space['3'], right: space['3'], top: space['6'] }}>
          <Toast message={wk.undoMessage} onUndo={wk.undo} />
        </View>
      ) : null}
      <BreakSheet visible={breakOpen} running={!!timers.break} onClose={() => setBreakOpen(false)} onStart={wk.breakTimer.start} onStop={wk.breakTimer.stop} />
    </SafeAreaView>
  );
}
