// One exercise in the active workout: header, set columns, rows with rest chips, drops and mini-sets (SPEC 4.1, 4.2, 4.8).
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button, Card, Press, RestGap, SetColumns, SetRow, SwipeRow, T, Tag } from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, space, type ColorName } from '@/design/tokens';
import { pastFailure } from '@/logic/setKinds';
import { restTaken } from '@/logic/timers';
import type { WeightUnit } from '@/logic/units';
import type { PlannedSet, WorkoutExercise } from '@/logic/workout';

import { clock } from '../WorkoutProvider';
import { previousText, repsText, weightText } from '../format';

function marks(sets: PlannedSet[]): string[] {
  let n = 0;
  const chain: Record<string, number> = {};
  return sets.map((s) => {
    if (s.kind === 'drop' || s.kind === 'rest_pause') {
      const k = (chain[s.parentSetId ?? ''] = (chain[s.parentSetId ?? ''] ?? 0) + 1);
      return s.kind === 'drop' ? `↓${k}` : `+${k}`;
    }
    if (s.isWarmup) return 'W';
    n++;
    return s.toFailure ? 'F' : String(n);
  });
}

export function ExerciseCardView({
  card, name, label, ring, handle, unit, ownUnit, pause, last, plannedRest, onUnit, onLog, onDeleteSet, onEditSet, onMark, onPartial, onAddSet, onRemoveLastSet, onAddDrop, onAddMini, onGap, onMenu, onInfo,
}: {
  card: WorkoutExercise; name: string; label?: string;
  /** The superset colour ringing the exercise that is next in the round. */
  ring?: ColorName | null;
  /** The ≡ drag handle, given by the screen that can move cards (SPEC 4.9). */
  handle?: ReactNode; unit: WeightUnit; ownUnit: boolean; last: PlannedSet[];
  /** The rest-pause pause running after one of this card's sets, in seconds left. */
  pause: { afterSetId: string; leftS: number } | null;
  plannedRest: (setId: string) => number; onUnit: () => void;
  onLog: (setId: string) => void; onDeleteSet: (setId: string, mark: string) => void; onEditSet: (set: PlannedSet) => void; onMark: (setId: string) => void; onPartial: (setId: string, d: 1 | -1) => void;
  onAddSet: () => void; onRemoveLastSet: () => void; onAddDrop: (topId: string) => void; onAddMini: (topId: string) => void; onGap: (setId: string) => void; onMenu: () => void; onInfo: () => void;
}) {
  const { c } = useTheme();
  const m = marks(card.sets);
  const lastTop = [...card.sets].reverse().find((s) => s.kind === 'normal' && !s.isWarmup);
  const failure = pastFailure(card.sets.filter((s) => s.logged));

  return (
    <Card accessibilityLabel={`${label ? `${label} ` : ''}${name}${ring ? ', next' : ''}`} style={ring ? { borderWidth: 2, borderColor: c[ring] } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
        {handle}
        {label ? <T variant="bodyStrong" color="supersetA">{label}</T> : null}
        <Press accessibilityRole="button" accessibilityLabel={`How to do ${name}`} onPress={onInfo} style={{ flex: 1 }}>
          <T variant="title" numberOfLines={2}>{name}</T>
        </Press>
        {ownUnit ? <Tag kind={unit} /> : null}
        <Button kind="quiet" compact label="⋯" accessibilityLabel={`Menu for ${name}`} onPress={onMenu} />
      </View>
      <SetColumns unit={unit} onUnit={onUnit} />
      {card.sets.map((s, i) => {
        const next = card.sets[i + 1];
        const inChain = next && next.kind !== 'normal' && next.parentSetId === (s.parentSetId ?? s.id);
        const took = s.loggedAt && next?.loggedAt ? restTaken([s.loggedAt, next.loggedAt])[0] : null;
        const nextUp = s.logged && !next?.logged;
        return (
          <View key={s.id} style={{ gap: space['1'] }}>
            <SwipeRow label={`Set ${m[i]}`} onDelete={() => onDeleteSet(s.id, m[i])}>
              <Press accessibilityRole="button" accessibilityLabel={`Edit set ${m[i]}`} onPress={() => onEditSet(s)} onLongPress={() => onMark(s.id)}>
                <SetRow mark={m[i]} previous={previousText(last[i], unit)} weight={weightText(s.weightKg, unit)} reps={repsText(s.reps)} unit={unit} done={!!s.logged} onLog={() => onLog(s.id)} />
              </Press>
            </SwipeRow>
            {s.toFailure ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingLeft: space['3'] }}>
                <T variant="small" color="failure">Past failure: {s.partialReps ?? 0} partial</T>
                <Button compact label="−" accessibilityLabel="One partial rep less" onPress={() => onPartial(s.id, -1)} />
                <Button compact kind="primary" label="+1 rep" accessibilityLabel="One partial rep more" onPress={() => onPartial(s.id, 1)} />
              </View>
            ) : null}
            {inChain && pause?.afterSetId === s.id ? <RestGap label={clock(pause.leftS)} state="pause" /> : null}
            {next && !inChain ? (
              <RestGap
                label={took !== null ? clock(took) : clock(plannedRest(s.id))}
                state={took !== null ? 'took' : nextUp ? 'next' : s.restAfterS != null ? 'custom' : 'planned'}
                onPress={() => onGap(s.id)}
              />
            ) : null}
          </View>
        );
      })}
      {failure.total > 0 ? (
        <View accessibilityLabel={`${failure.total} reps past failure`} style={{ alignSelf: 'flex-start', paddingHorizontal: space['2'], paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1, borderColor: c.failure }}>
          <T variant="small" color="failure">F {failure.total} past failure</T>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }}>
        <Button compact label="+ Set" onPress={onAddSet} />
        <Button compact label="− Set" accessibilityLabel="Remove the last set" disabled={card.sets.length === 0} onPress={onRemoveLastSet} />
        {lastTop ? <Button compact label="+ Drop" accessibilityLabel="Add a drop to the last set" onPress={() => onAddDrop(lastTop.id)} /> : null}
        {lastTop ? <Button compact label="+ Mini-set" accessibilityLabel="Add a rest-pause mini-set to the last set" onPress={() => onAddMini(lastTop.id)} /> : null}
      </View>
      <T variant="small" color="textMuted">Tap a set to change it, swipe it left to delete it; press and hold its number to mark it W (warm-up), F (to failure) or normal.</T>
    </Card>
  );
}
