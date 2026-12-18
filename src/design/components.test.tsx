import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import {
  Button, Card, Chip, EmptyState, List, ListRow, Mark, NumberField, RestGap, RestTimerBar, SearchField,
  SetColumns, SetRow, Skeleton, Spinner, Tag, Toast, Wordmark, Field, OptionList, Sheet,
} from './components';
import { ThemeProvider } from './theme';

// render is asynchronous in React Native Testing Library 14.
const inTheme = (ui: ReactElement, theme: 'dark' | 'colourblind' = 'dark') => render(<ThemeProvider initial={theme}>{ui}</ThemeProvider>);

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
  ['SetRow', () => <SetRow mark="1" previous="100 × 8" weight="100" reps="8" />, 'Log set 1, 100 kg × 8'],
  ['Skeleton', () => <Skeleton />, 'Loading'],
  ['Spinner', () => <Spinner label="Syncing" />, 'Syncing'],
  ['Tag', () => <Tag kind="rough" />, 'rough estimate'],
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
