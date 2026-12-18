import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import {
  BreakTimerMini,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  List,
  ListRow,
  Mark,
  NumberField,
  OptionList,
  PullDown,
  RestGap,
  RestTimerBar,
  RestTimerFull,
  SearchField,
  SetColumns,
  SetRow,
  Sheet,
  Skeleton,
  Spinner,
  SupersetRail,
  SwipeRow,
  T,
  Tag,
  Toast,
  Wordmark,
} from '@/design/components';
import { useTheme } from '@/design/theme';
import { radius, space, type ColorName } from '@/design/tokens';

// The showcase (SPEC 9): every built component with real-looking data, to check on the phone. Not a tab.
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space['3'] }}>
      <T variant="small" color="textMuted" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{title}</T>
      {children}
    </View>
  );
}

const swatches: ColorName[] = ['bg', 'surface', 'surfaceRaised', 'accent', 'done', 'rest', 'warning', 'danger', 'failure', 'supersetA', 'supersetB', 'supersetC'];

export default function DesignShowcase() {
  const { c, name, setTheme, reduceMotion } = useTheme();
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState(false);
  const [kind, setKind] = useState('machine');
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: space['4'], gap: space['5'], paddingBottom: space['6'] }}>
      <Section title="Theme">
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="Dark" on={name === 'dark'} onPress={() => setTheme('dark')} />
          <Chip label="Colour-blind safe" on={name === 'colourblind'} onPress={() => setTheme('colourblind')} />
        </View>
        <T variant="small" color="textMuted">Reduce Motion is {reduceMotion ? 'on: nothing animates' : 'off'}.</T>
      </Section>

      <Section title="Logo">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['4'] }}>
          <Mark size={56} />
          <Mark size={40} mono />
        </View>
        <Wordmark />
      </Section>

      <Section title="Colours">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }}>
          {swatches.map((s) => (
            <View key={s} accessibilityLabel={s} style={{ width: 52, gap: space['1'] }}>
              <View style={{ height: 40, borderRadius: radius.sm, backgroundColor: c[s], borderWidth: 1, borderColor: c.divider }} />
              <T variant="small" color="textMuted" numberOfLines={1}>{s}</T>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Type">
        <T variant="timer" color="rest">1:24</T>
        <T variant="setNumber">102.5</T>
        <T variant="rowNumber">102.5</T>
        <T variant="title">Barbell Bench Press</T>
        <T variant="bodyStrong">Log set</T>
        <T>Last time 100 × 8, 100 × 6</T>
        <T variant="small" color="textMuted">chest · barbell</T>
      </Section>

      <Section title="Buttons">
        <Button kind="primary" label="Finish" wide />
        <Button kind="secondary" label="Start empty workout" wide />
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Button kind="quiet" label="Edit" />
          <Button kind="danger" label="Delete" />
          <Button kind="secondary" label="Disabled" disabled />
        </View>
        <Button kind="primary" label={loading ? 'Saving' : 'Save (tap: loading)'} loading={loading} wide onPress={() => { setLoading(true); setTimeout(() => setLoading(false), 1500); }} />
      </Section>

      <Section title="Set rows">
        <Card>
          <T variant="title">Barbell Bench Press</T>
          <SetColumns unit="kg" />
          <SetRow mark="W" previous="60 × 10" weight="60" reps="10" done />
          <RestGap label="1:05" state="took" />
          <SetRow mark="1" previous="100 × 8" weight="100" reps="8" done />
          <RestGap label="2:00" state="next" />
          <SetRow mark="2" previous="100 × 6" weight="100" reps="7" />
          <RestGap label="3:00" state="custom" />
          <SetRow mark="F" previous="100 × 5" weight="100" reps="6" />
        </Card>
      </Section>

      <Section title="Number field">
        <NumberField label="Weight" value="102.5" unit="kg" />
        <NumberField label="Reps" value="8" />
      </Section>

      <Section title="Rest timer bar">
        <RestTimerBar remaining="1:24" fraction={0.7} />
        <RestTimerBar remaining="0:08" fraction={0.08} ending />
        <RestTimerFull remaining="1:24" total="2:00" fraction={0.7} context="Barbell Bench Press · next set 2" />
      </Section>

      <Section title="Break timer, minimised">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space['3'] }}>
          <BreakTimerMini time="2:41" fraction={0.9} />
          <BreakTimerMini time="4:05" fraction={null} />
          <BreakTimerMini time="0:00" fraction={0} over />
        </View>
      </Section>

      <Section title="Gestures">
        <SwipeRow label="Set 2" onDelete={() => {}}>
          <SetRow mark="2" previous="100 × 8" weight="100" reps="8" />
        </SwipeRow>
        <PullDown onPull={() => {}}>
          <Card accessibilityLabel="Pull this card down"><T variant="small" color="textMuted">Pull down, as on the workout header, to minimise</T></Card>
        </PullDown>
      </Section>

      <Section title="Superset">
        <SupersetRail letter="A" group={0}>
          <Card accessibilityLabel="A1 Barbell Bench Press"><T variant="bodyStrong">A1 Barbell Bench Press</T></Card>
          <Card accessibilityLabel="A2 Bent Over Barbell Row"><T variant="bodyStrong">A2 Bent Over Barbell Row</T></Card>
        </SupersetRail>
        <SupersetRail letter="B" group={1}>
          <Card accessibilityLabel="B1 Dumbbell Bicep Curl"><T variant="bodyStrong">B1 Dumbbell Bicep Curl</T></Card>
          <Card accessibilityLabel="B2 Triceps Pushdown"><T variant="bodyStrong">B2 Triceps Pushdown</T></Card>
        </SupersetRail>
      </Section>

      <Section title="Suggestion tags">
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Tag kind="rough" />
          <Tag kind="good" />
          <Tag kind="draft" />
        </View>
      </Section>

      <Section title="Lists">
        <SearchField value={query} onChangeText={setQuery} placeholder="Search 887 exercises" />
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Chip label="Chest" on />
          <Chip label="Machine" />
          <Chip label="Cable" />
        </View>
        <List>
          <ListRow title="Barbell Bench Press" line="chest · barbell" side="done 12×" onPress={() => {}} />
          <ListRow title="Machine Bench Press" line="chest · machine" side="≈ 120 × 8" onPress={() => {}} last />
        </List>
      </Section>

      <Section title="Forms and sheet">
        <Field label="Name" value={query} onChangeText={setQuery} placeholder="Hammer Strength Chest Press" />
        <Button label="Open a sheet" onPress={() => setSheet(true)} />
        <Sheet visible={sheet} title="Equipment" onClose={() => setSheet(false)}>
          <OptionList options={['barbell', 'machine', 'cable', 'dumbbell'].map((v) => ({ value: v, label: v }))} selected={[kind]} onSelect={(v) => { setKind(v); setSheet(false); }} />
        </Sheet>
      </Section>

      <Section title="Feedback and loading">
        <Toast message="Set 3 deleted" onUndo={() => {}} />
        <Card><EmptyState title="No workout on 17 December" line="Rest days count too." action="Start a workout" /></Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['4'] }}>
          <Spinner />
          <Spinner large />
        </View>
        <Skeleton />
      </Section>
    </ScrollView>
  );
}
