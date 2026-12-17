import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';
import { scale } from '../tokens';

/** A pressable that shrinks to the press scale while held (none with Reduce Motion). */
export function Press({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const { reduceMotion } = useTheme();
  return (
    <Pressable
      style={({ pressed }) => [style, pressed && !reduceMotion && { transform: [{ scale: scale.press }] }]}
      {...rest}
    />
  );
}
