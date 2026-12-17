// Logging parts: NumberField, set columns, SetRow, RestGap, RestTimerBar (design system: Logging, Timers).
import { View } from 'react-native';

import { useTheme } from '../theme';
import { radius, shadow, space, touch } from '../tokens';
import { Button } from './Button';
import { Press } from './Press';
import { T } from './T';

/** A large number with − and + by the step, for weight, reps, time and distance. */
export function NumberField({ label, value, unit, onMinus, onPlus }: { label: string; value: string; unit?: string; onMinus?: () => void; onPlus?: () => void }) {
  const { c } = useTheme();
  const side = (sign: '−' | '+', on?: () => void) => (
    <Press accessibilityRole="button" accessibilityLabel={`${sign === '+' ? 'More' : 'Less'} ${label}`} onPress={on}
      style={{ width: touch.min, height: touch.min, borderRadius: radius.sm, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
      <T variant="setNumber">{sign}</T>
    </Press>
  );
  return (
    <View accessibilityLabel={`${label} ${value}${unit ? ` ${unit}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
      {side('−', onMinus)}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <T variant="setNumber">{value}</T>
        {unit ? <T variant="small" color="textMuted">{unit}</T> : null}
      </View>
      {side('+', onPlus)}
    </View>
  );
}

// Set | Previous | kg | Reps | tick — the same widths in the header and the rows.
const cols = { n: 32, kg: 64, reps: 48, tick: 48 };

/** The small header naming the set-row columns; the unit is the weight column's name. */
export function SetColumns({ unit = 'kg' }: { unit?: string }) {
  const cell = (text: string, width?: number, right = false) => (
    <T variant="small" color="textMuted" style={[{ textTransform: 'uppercase', letterSpacing: 0.5 }, width ? { width } : { flex: 1 }, right && { textAlign: 'right' }]}>{text}</T>
  );
  return (
    <View accessibilityLabel={`Columns: set, previous, ${unit}, reps`} style={{ flexDirection: 'row', gap: space['2'], paddingLeft: space['3'] }}>
      {cell('Set', cols.n)}
      {cell('Previous')}
      {cell(unit, cols.kg, true)}
      {cell('Reps', cols.reps, true)}
      <View style={{ width: cols.tick }} />
    </View>
  );
}

/** One set: number (or W / F), last time's values, planned weight and reps, and the tick that logs it. */
export function SetRow({
  mark,
  previous,
  weight,
  reps,
  unit = 'kg',
  done = false,
  onLog,
}: {
  mark: string; // "1", "W" or "F"
  previous: string; // "100 × 8" or "—"
  weight: string;
  reps: string;
  unit?: string;
  done?: boolean;
  onLog?: () => void;
}) {
  const { c } = useTheme();
  const markColour = mark === 'W' ? 'warning' : mark === 'F' ? 'failure' : 'textMuted';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: touch.min, paddingLeft: space['3'], borderRadius: radius.sm, backgroundColor: done ? c.surface : c.surfaceRaised }}>
      <T variant="small" color={markColour} style={{ width: cols.n, fontVariant: ['tabular-nums'] }}>{mark}</T>
      <T variant="small" color="textMuted" numberOfLines={1} style={{ flex: 1, fontVariant: ['tabular-nums'] }}>{previous}</T>
      <T variant="rowNumber" color={done ? 'textMuted' : 'text'} style={{ width: cols.kg, textAlign: 'right' }}>{weight}</T>
      <T variant="rowNumber" color={done ? 'textMuted' : 'text'} style={{ width: cols.reps, textAlign: 'right' }}>{reps}</T>
      <Press
        accessibilityRole="button"
        accessibilityLabel={done ? `Set ${mark} logged, ${weight} ${unit} × ${reps}` : `Log set ${mark}, ${weight} ${unit} × ${reps}`}
        accessibilityState={{ checked: done }}
        onPress={onLog}
        style={{ width: cols.tick, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
        <T variant="rowNumber" color={done ? 'done' : 'textMuted'}>✓</T>
      </Press>
    </View>
  );
}

/** The rest chip between two set rows: next (rest colour), custom (text colour), or the rest you took. */
export function RestGap({ label, state = 'planned', onPress }: { label: string; state?: 'planned' | 'next' | 'custom' | 'took'; onPress?: () => void }) {
  const { c } = useTheme();
  const colour = state === 'next' ? 'rest' : state === 'custom' ? 'text' : 'textMuted';
  const line = <View style={{ flex: 1, height: 1, backgroundColor: c.divider }} />;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: 28 }}>
      {line}
      <Press
        accessibilityRole="button"
        accessibilityLabel={state === 'took' ? `Rest taken ${label}` : `Rest ${label}, change`}
        hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
        onPress={onPress}
        disabled={state === 'took'}
        style={{
          minHeight: 28, paddingHorizontal: space['2'], borderRadius: radius.pill, justifyContent: 'center',
          backgroundColor: state === 'took' ? 'transparent' : c.surface,
          borderWidth: 1, borderColor: state === 'took' ? 'transparent' : state === 'next' ? c.rest : c.divider,
        }}>
        <T variant="small" color={colour} style={{ fontVariant: ['tabular-nums'] }}>{state === 'took' ? `took ${label}` : `⏱ ${label}`}</T>
      </Press>
      {line}
    </View>
  );
}

/** The compact one-row rest bar: countdown, draining line, −15, +15, Skip. Yellow in the last 10 s. */
export function RestTimerBar({ remaining, fraction, ending = false, onMinus, onPlus, onSkip, onOpen }: {
  remaining: string; fraction: number; ending?: boolean; onMinus?: () => void; onPlus?: () => void; onSkip?: () => void; onOpen?: () => void;
}) {
  const { c } = useTheme();
  const tone = ending ? 'warning' : 'rest';
  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={`Rest, ${remaining} left`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space['1'], minHeight: touch.min, paddingVertical: space['1'], paddingLeft: space['4'], paddingRight: space['2'], borderRadius: radius.lg, backgroundColor: c.surface, boxShadow: shadow.elevation2 }}>
      <Press accessibilityRole="button" accessibilityLabel="Open the full rest timer" onPress={onOpen} style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space['2'] }}>
          <T variant="small" color="textMuted">REST</T>
          <T variant="setNumber" color={tone}>{remaining}</T>
        </View>
        <View style={{ height: 4, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
          <View style={{ height: 4, width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, backgroundColor: c[tone] }} />
        </View>
      </Press>
      <Button compact label="−15" accessibilityLabel="15 seconds less" onPress={onMinus} />
      <Button compact label="+15" accessibilityLabel="15 seconds more" onPress={onPlus} />
      <Button compact label="Skip" accessibilityLabel="Skip the rest" onPress={onSkip} />
    </View>
  );
}
