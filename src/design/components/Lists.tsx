// Finding an exercise: search field, chips, list rows (design system: ExerciseList).
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';

import { useTheme } from '../theme';
import { radius, shadow, space, touch } from '../tokens';
import { Press } from './Press';
import { T } from './T';

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: touch.min, paddingHorizontal: space['4'], borderRadius: radius.sm, backgroundColor: c.surfaceRaised }}>
      <T color="textMuted" accessibilityElementsHidden importantForAccessibility="no">⌕</T>
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        autoCorrect={false}
        style={{ flex: 1, color: c.text, fontSize: 17, minHeight: touch.min }}
      />
    </View>
  );
}

export function Chip({ label, on = false, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{ minHeight: 40, paddingHorizontal: space['3'], borderRadius: radius.sm, justifyContent: 'center', backgroundColor: on ? c.text : c.surfaceRaised }}>
      <T variant="small" color={on ? 'bg' : 'text'}>{label}</T>
    </Press>
  );
}

export function List({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  return <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden', boxShadow: shadow.elevation1 }}>{children}</View>;
}

/** A list row, touch-row tall: name, a muted line, and something on the right. */
export function ListRow({ title, line, side, onPress, last = false }: { title: string; line?: string; side?: string; onPress?: () => void; last?: boolean }) {
  const { c } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={[title, line, side].filter(Boolean).join(', ')}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: touch.row, paddingVertical: space['2'], paddingHorizontal: space['4'], borderBottomWidth: last ? 0 : 1, borderBottomColor: c.divider }}>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong">{title}</T>
        {line ? <T variant="small" color="textMuted">{line}</T> : null}
      </View>
      {side ? <T variant="small" color="textMuted" style={{ fontVariant: ['tabular-nums'] }}>{side}</T> : null}
      {onPress ? <T color="textMuted">›</T> : null}
    </Press>
  );
}
