import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';
import { radius, shadow, space, touch, type ColorName } from '../tokens';
import { Press } from './Press';
import { T } from './T';

export type ButtonKind = 'primary' | 'secondary' | 'quiet' | 'danger';

const look: Record<ButtonKind, { bg: ColorName | null; fg: ColorName; raised: boolean }> = {
  primary: { bg: 'accent', fg: 'onAccent', raised: true },
  secondary: { bg: 'surfaceRaised', fg: 'text', raised: true },
  quiet: { bg: null, fg: 'accent', raised: false },
  danger: { bg: 'surfaceRaised', fg: 'danger', raised: true },
};

/**
 * The one way to trigger an action (design system: Button). At least touch-min in both directions;
 * `compact` drops to touch-compact (44), allowed only in the rest bar and rest chips.
 */
export function Button({
  label,
  onPress,
  kind = 'secondary',
  loading = false,
  disabled = false,
  wide = false,
  compact = false,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  loading?: boolean;
  disabled?: boolean;
  wide?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const l = look[kind];
  const off = disabled && !loading;
  const fg = off ? 'textDisabled' : l.fg;
  const size = compact ? touch.compact : touch.min;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        {
          minHeight: size,
          minWidth: size,
          paddingHorizontal: compact ? space['2'] : space['5'],
          borderRadius: compact ? radius.sm : radius.lg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space['2'],
          backgroundColor: off ? c.surfaceRaised : l.bg ? c[l.bg] : 'transparent',
        },
        l.raised && !off && { boxShadow: shadow.elevation1 },
        wide && { alignSelf: 'stretch' },
        style,
      ]}>
      {loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
          <ActivityIndicator size="small" color={c[fg]} />
          <T variant={compact ? 'small' : 'bodyStrong'} color={fg}>{label}</T>
        </View>
      ) : (
        <T variant={compact ? 'small' : 'bodyStrong'} color={fg}>{label}</T>
      )}
    </Press>
  );
}
