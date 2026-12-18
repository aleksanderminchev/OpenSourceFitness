import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  Button, Card, Chip, EmptyState, List, ListRow, Mark, NumberField, RestGap, RestTimerBar, SearchField,
  SetColumns, SetRow, Skeleton, Spinner, Tag, Toast, Wordmark, Field, OptionList, Sheet,
  BreakTimerMini, RestTimerFull, SupersetRail, SwipeRow,
} from './components';
import { ThemeProvider } from './theme';

// render is asynchronous in React Native Testing Library 14.
const inTheme = (ui: ReactElement, theme: 'dark' | 'colourblind' = 'dark') =>
  render(<GestureHandlerRootView><ThemeProvider initial={theme}>{ui}</ThemeProvider></GestureHandlerRootView>);

// Every component renders and can be found by an accessibility label (SPEC 8, Design system).
const cases: [string, () => ReactElement, string | RegExp][] = [
  ['Button', () => <Button label="Finish" kind="primary" />, 'Finish'],
  ['Button, loading', () => <Button label="Saving" loading />, 'Saving'],
  ['Card', () => <Card accessibilityLabel="Bench card"><></></Card>, 'Bench card'],
  ['Chip', () => <Chip label="Chest" on />, 'Chest'],
  ['EmptyState', () => <EmptyState title="No workouts yet" />, 'No workouts yet'],
  ['ListRow', () => <List><ListRow title="Leg Press" line="legs · machine" /></List>, /Leg Press/],
  ['Mark', () => <Mark />, 'FitnessTracker logo'],
  ['Wordmark', () => <Wordmark />, 'FitnessTracker'],
  ['NumberField', () => <NumberField label="Weight" value="102.5" unit="kg" />, 'Weight 102.5 kg'],
  ['RestGap', () => <RestGap label="2:00" state="next" />, 'Rest 2:00, change'],
  ['RestTimerBar', () => <RestTimerBar remaining="1:24" fraction={0.7} />, 'Rest, 1:24 left'],
  ['SearchField', () => <SearchField value="" onChangeText={() => {}} placeholder="Search 887 exercises" />, 'Search 887 exercises'],
  ['SetColumns', () => <SetColumns unit="lb" />, 'Columns: set, previous, lb, reps'],
  ['SupersetRail', () => <SupersetRail letter="A" group={0}><></></SupersetRail>, 'Superset A'],
  ['RestTimerFull', () => <RestTimerFull remaining="1:24" total="2:00" fraction={0.7} context="Bench Press · next set 2" />, 'Rest, 1:24 left'],
  ['BreakTimerMini', () => <BreakTimerMini time="2:41" fraction={0.9} />, 'Break timer, 2:41 left. Open'],
  ['BreakTimerMini, counting up', () => <BreakTimerMini time="4:05" fraction={null} />, 'Break timer, 4:05. Open'],
  ['BreakTimerMini, over', () => <BreakTimerMini time="0:00" fraction={0} over />, 'Break over. Open'],
  ['SetRow', () => <SetRow mark="1" previous="100 × 8" weight="100" reps="8" />, 'Log set 1, 100 kg × 8'],
  ['Skeleton', () => <Skeleton />, 'Loading'],
  ['Spinner', () => <Spinner label="Syncing" />, 'Syncing'],
  ['Tag', () => <Tag kind="rough" />, 'rough estimate'],
  ['Tag, unit', () => <Tag kind="lb" />, 'shown in lb'],
  ['Toast', () => <Toast message="Set 3 deleted" onUndo={() => {}} />, 'Set 3 deleted'],
  ['Field', () => <Field label="Name" value="" onChangeText={() => {}} />, 'Name'],
  ['OptionList', () => <OptionList options={[{ value: 'machine', label: 'Machine' }]} selected={['machine']} onSelect={() => {}} />, 'Machine'],
  ['Sheet', () => <Sheet visible title="Equipment" onClose={() => {}}><></></Sheet>, 'Equipment'],
];

describe('design system components (SPEC 9)', () => {
  for (const theme of ['dark', 'colourblind'] as const) {
    it.each(cases)(`%s renders with an accessibility label (${theme})`, async (_name, ui, label) => {
      await inTheme(ui(), theme);
      expect(screen.getAllByLabelText(label).length).toBeGreaterThan(0);
    });
  }

  it('the rest bar buttons say what they do', async () => {
    await inTheme(<RestTimerBar remaining="1:24" fraction={0.7} />);
    for (const l of ['15 seconds less', '15 seconds more', 'Skip the rest', 'Open the full rest timer']) expect(screen.getByLabelText(l)).toBeTruthy();
  });

  it('a logged set says so', async () => {
    await inTheme(<SetRow mark="2" previous="100 × 6" weight="100" reps="7" done />);
    expect(screen.getByLabelText('Set 2 logged, 100 kg × 7')).toBeTruthy();
  });
});

describe('the unit in the set columns (SPEC 4.16)', () => {
  it('is a button when it can be changed', async () => {
    const onUnit = jest.fn();
    await inTheme(<SetColumns unit="kg" onUnit={onUnit} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Weight unit kg, change' }));
    expect(onUnit).toHaveBeenCalledTimes(1);
  });

  it('is plain text otherwise', async () => {
    await inTheme(<SetColumns unit="kg" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('the rest-pause pause (SPEC 4.8)', () => {
  it('reads as a pause, not a rest you can change', async () => {
    await inTheme(<RestGap label="0:12" state="pause" />);
    expect(screen.getByLabelText('Pause, 0:12 left')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('swiping a set row to delete it (SPEC 4.9)', () => {
  it('offers the same delete to screen readers as an action', async () => {
    const onDelete = jest.fn();
    await inTheme(<SwipeRow label="Set 2" onDelete={onDelete}><></></SwipeRow>);
    const row = screen.getByLabelText('Set 2, swipe left to delete');
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

