// Sheet, text field and option list (design system: the Sheet every panel uses; inputs).
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '../theme';
import { radius, shadow, space, touch } from '../tokens';
import { Button } from './Button';
import { Press } from './Press';
import { T } from './T';

/** A bottom sheet with a grab bar, a title and Close. Tapping outside closes it. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const { c, reduceMotion } = useTheme();
  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={onClose} />
      <View
        accessibilityViewIsModal
        accessibilityLabel={title}
        style={{ maxHeight: '75%', backgroundColor: c.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: space['4'], paddingTop: space['2'], paddingBottom: space['6'], gap: space['3'], boxShadow: shadow.elevation3 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: radius.pill, backgroundColor: c.divider }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T variant="title">{title}</T>
          <Button kind="quiet" label="Close" onPress={onClose} />
        </View>
        {children}
      </View>
    </Modal>
  );
}

/** One choice per row; the chosen one ticked. */
export function OptionList({ options, selected, onSelect }: { options: { value: string; label: string }[]; selected: string[]; onSelect: (value: string) => void }) {
  const { c } = useTheme();
  return (
    <ScrollView style={{ borderRadius: radius.lg, backgroundColor: c.surfaceRaised }}>
      {options.map((o, i) => {
        const on = selected.includes(o.value);
        return (
          <Press
            key={o.value}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(o.value)}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch.min, paddingHorizontal: space['4'], borderBottomWidth: i === options.length - 1 ? 0 : 1, borderBottomColor: c.surface }}>
            <T variant={on ? 'bodyStrong' : 'body'} style={{ flex: 1 }}>{o.label}</T>
            {on ? <T color="done" accessibilityElementsHidden>✓</T> : null}
          </Press>
        );
      })}
    </ScrollView>
  );
}

/** A labelled text field on surface-raised, touch-min tall. */
export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space['1'] }}>
      <T variant="small" color="textMuted">{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.textMuted}
        {...input}
        style={[{ minHeight: touch.min, paddingHorizontal: space['4'], borderRadius: radius.sm, backgroundColor: c.surfaceRaised, color: c.text, fontSize: 17 }, input.multiline && { paddingVertical: space['3'], minHeight: 88, textAlignVertical: 'top' }]}
      />
      {error ? <T variant="small" color="danger">{error}</T> : null}
    </View>
  );
}
