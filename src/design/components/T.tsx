import { Text, type TextProps } from 'react-native';

import { useTheme } from '../theme';
import { type, type ColorName, type TypeName } from '../tokens';

/** Text in one of the design system's styles. Numbers styles use tabular figures. Follows the phone's text size, capped. */
export function T({ variant = 'body', color = 'text', style, ...rest }: TextProps & { variant?: TypeName; color?: ColorName }) {
  const { c } = useTheme();
  const s = type[variant];
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      style={[
        { fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, color: c[color] },
        s.tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
}
