// Sheets used while training: add exercise, edit a set, swap (SPEC 4.11), break timer (4.1), exercise menu.
import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';

import { Button, Chip, Field, ListRow, NumberField, SearchField, Sheet, T, Tag } from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { pastSwaps } from '@/db/workouts';
import { substituteOffers } from '@/logic/substitution';
import type { Exercise } from '@/logic/types';
import { showWeight, toStoredKg, type WeightUnit } from '@/logic/units';
import type { PlannedSet } from '@/logic/workout';

import { previousText } from '../format';
import type { Guide } from '../guide';

/** Each row's line is your averages or a suggested start when `lineFor` gives one (SPEC 4.3), else body part and equipment. */
export function ExercisePicker({ visible, onClose, onPick, lineFor }: { visible: boolean; onClose: () => void; onPick: (id: string) => void; lineFor?: (e: Exercise) => string | undefined }) {
  const { exercises } = useDevice();
  const { c } = useTheme();
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return exercises.filter((e) => !e.archived && (!s || e.name.toLowerCase().includes(s))).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 60);
  }, [exercises, q]);
  return (
    <Sheet visible={visible} title="Add exercise" onClose={onClose}>
      <SearchField value={q} onChangeText={setQ} placeholder="Search exercises" />
      <FlatList
        data={rows}
        keyExtractor={(e) => e.id}
        style={{ borderRadius: radius.lg, backgroundColor: c.surfaceRaised }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <ListRow title={item.name} line={lineFor?.(item) ?? `${item.bodyPart} · ${item.resistance}`} last={index === rows.length - 1} onPress={() => { onPick(item.id); setQ(''); onClose(); }} />
        )}
      />
    </Sheet>
  );
}

/** Planned weight and reps of one set, with − and + by your step, or typed. An empty set offers the suggested start in grey until you use it (SPEC 4.3). */
export function EditSetSheet({ set, unit, step, suggestion, onClose, onSave, onDelete }: {
  set: PlannedSet | null; unit: WeightUnit; step: number; suggestion?: Extract<Guide, { kind: 'suggestion' }> | null;
  onClose: () => void; onSave: (weightKg: number | null, reps: number | null) => void; onDelete: () => void;
}) {
  const [w, setW] = useState<string>(() => (set?.weightKg != null ? String(showWeight(set.weightKg, unit)) : ''));
  const [r, setR] = useState<string>(() => (set?.reps != null ? String(set.reps) : ''));
  const num = (s: string) => (s.trim() === '' || Number.isNaN(Number(s.replace(',', '.'))) ? null : Number(s.replace(',', '.')));
  const bump = (s: string, d: number) => String(Math.max(0, Math.round(((num(s) ?? 0) + d) * 100) / 100));
  const offer = suggestion && !w && !r ? suggestion : null;
  return (
    <Sheet visible={!!set} title="Set" onClose={onClose}>
      {offer ? (
        <View accessibilityLabel="Suggested start" style={{ gap: space['1'] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
            <Button label={`Use ${offer.line}`} onPress={() => { setW(String(offer.weight)); setR(String(offer.reps)); }} />
            <Tag kind={offer.quality} />
          </View>
          <T variant="small" color="textMuted">{offer.detail}</T>
        </View>
      ) : null}
      <NumberField label="Weight" value={w || '—'} unit={unit} onMinus={() => setW(bump(w, -step))} onPlus={() => setW(bump(w, step))} />
      <Field label={`Weight (${unit})`} value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder={offer ? String(offer.weight) : undefined} />
      <NumberField label="Reps" value={r || '—'} onMinus={() => setR(bump(r, -1))} onPlus={() => setR(bump(r, 1))} />
      <Field label="Reps" value={r} onChangeText={setR} keyboardType="number-pad" placeholder={offer ? String(offer.reps) : undefined} />
      <View style={{ flexDirection: 'row', gap: space['2'] }}>
        <Button kind="primary" label="Save" style={{ flex: 1 }} onPress={() => { const kg = num(w); onSave(kg === null ? null : toStoredKg(kg, unit), num(r)); onClose(); }} />
        <Button kind="danger" label="Delete set" onPress={() => { onDelete(); onClose(); }} />
      </View>
    </Sheet>
  );
}

const sectionTitle: Record<string, string> = { plan: 'From the plan', used: 'You have used', sameKind: 'Same movement', otherKind: 'Same movement · other equipment' };

/** SPEC 4.11, design system SubstituteSheet: reach first, then the offers; one tap swaps. */
export function SubstituteSheet({ target, planSubstitutes, inRoutine, unit, lastFor, onClose, onSwap }: {
  target: Exercise | null; planSubstitutes: string[]; inRoutine: boolean; unit: WeightUnit; lastFor: (id: string) => PlannedSet | undefined;
  onClose: () => void; onSwap: (exerciseId: string, fromNowOn: boolean) => void;
}) {
  const { db, exercises } = useDevice();
  const { c } = useTheme();
  const [fromNowOn, setFromNowOn] = useState(false);
  const offers = useMemo(
    () => (target ? substituteOffers({ target, planSubstitutes, pastSwaps: pastSwaps(db, target.id), exercises }) : { sections: [] }),
    [target, planSubstitutes, db, exercises],
  );
  if (!target) return null;
  return (
    <Sheet visible title={`Swap ${target.name}`} onClose={onClose}>
      {inRoutine ? (
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="This workout" on={!fromNowOn} onPress={() => setFromNowOn(false)} />
          <Chip label="From now on" on={fromNowOn} onPress={() => setFromNowOn(true)} />
        </View>
      ) : null}
      {fromNowOn ? <T variant="small" color="textMuted">Replaces it in the saved workout. {target.name} becomes its first substitute.</T> : null}
      <FlatList
        data={offers.sections}
        keyExtractor={(s) => s.key}
        renderItem={({ item: section }) => (
          <View style={{ gap: space['1'], marginBottom: space['3'] }}>
            <T variant="small" color="textMuted" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{sectionTitle[section.key]}</T>
            <View style={{ borderRadius: radius.lg, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
              {section.exercises.slice(0, 5).map((e, i, all) => (
                <ListRow key={e.id} title={e.name} line={`${e.bodyPart} · ${e.resistance}`} side={lastFor(e.id) ? previousText(lastFor(e.id), unit) : undefined}
                  last={i === all.length - 1} onPress={() => { onSwap(e.id, fromNowOn); onClose(); }} />
              ))}
            </View>
          </View>
        )}
      />
    </Sheet>
  );
}

/** The break timer: count down from a preset, or count up (SPEC 4.1). */
export function BreakSheet({ visible, running, onClose, onStart, onStop }: { visible: boolean; running: boolean; onClose: () => void; onStart: (s: number | null) => void; onStop: () => void }) {
  return (
    <Sheet visible={visible} title="Break timer" onClose={onClose}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }}>
        {[60, 120, 180, 300].map((s) => <Chip key={s} label={`${s / 60}:00`} onPress={() => { onStart(s); onClose(); }} />)}
        <Chip label="Count up" onPress={() => { onStart(null); onClose(); }} />
      </View>
      {running ? <Button kind="danger" label="Stop the break" onPress={() => { onStop(); onClose(); }} /> : null}
    </Sheet>
  );
}

export interface MenuItem { label: string; onPress: () => void; danger?: boolean }

/** An exercise card's menu: swap, superset, move, rest, remove. */
export function MenuSheet({ title, items, onClose }: { title: string; items: MenuItem[] | null; onClose: () => void }) {
  return (
    <Sheet visible={!!items} title={title} onClose={onClose}>
      <View style={{ gap: space['2'] }}>
        {(items ?? []).map((m) => <Button key={m.label} kind={m.danger ? 'danger' : 'secondary'} label={m.label} wide onPress={() => { onClose(); m.onPress(); }} />)}
      </View>
    </Sheet>
  );
}
