// Small parts: Card, Tag, Spinner, Skeleton, EmptyState, Toast (design system: Feedback, Tag, Loading).
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';
import { radius, shadow, space, touch } from '../tokens';
import { Button } from './Button';
import { Press } from './Press';
import { T } from './T';

export function Card({ children, style, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; accessibilityLabel?: string }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space['4'], gap: space['3'], boxShadow: shadow.elevation1 }, style]}>
      {children}
    </View>
  );
}

const tagColour = { rough: 'warning', good: 'done', draft: 'textMuted', kg: 'textMuted', lb: 'textMuted' } as const;
const tagLabel = { rough: 'rough estimate', good: 'good estimate', draft: 'draft text', kg: 'shown in kg', lb: 'shown in lb' } as const;

/** rough / good on suggested weights, draft on unreviewed feel-it text, kg / lb on an exercise in the other unit. Always a word, never colour alone. */
export function Tag({ kind }: { kind: keyof typeof tagColour }) {
  const { c } = useTheme();
  const col = tagColour[kind];
  return (
    <View
      accessibilityLabel={tagLabel[kind]}
      style={{ alignSelf: 'flex-start', paddingVertical: 2, paddingHorizontal: space['2'], borderRadius: radius.sm, borderWidth: 1, borderColor: c[col] }}>
      <T variant="small" color={col}>{kind}</T>
    </View>
  );
}

/** For waits over 300 ms only. */
export function Spinner({ large = false, label = 'Loading' }: { large?: boolean; label?: string }) {
  const { c } = useTheme();
  return <ActivityIndicator accessibilityLabel={label} size={large ? 'large' : 'small'} color={c.accent} />;
}

/** A placeholder row while a list loads; pulses unless Reduce Motion is on. */
export function Skeleton({ height = touch.row }: { height?: number }) {
  const { c, reduceMotion } = useTheme();
  const [o] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: true }),
      Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o, reduceMotion]);
  return <Animated.View accessibilityLabel="Loading" style={{ height, borderRadius: radius.sm, backgroundColor: c.surfaceRaised, opacity: o }} />;
}

export function EmptyState({ title, line, action, onAction }: { title: string; line?: string; action?: string; onAction?: () => void }) {
  return (
    <View accessibilityLabel={title} style={{ alignItems: 'center', gap: space['2'], paddingVertical: space['6'], paddingHorizontal: space['4'] }}>
      <T variant="bodyStrong" style={{ textAlign: 'center' }}>{title}</T>
      {line ? <T color="textMuted" style={{ textAlign: 'center' }}>{line}</T> : null}
      {action ? <Button label={action} onPress={onAction} style={{ marginTop: space['2'] }} /> : null}
    </View>
  );
}

/** "Set 3 deleted · Undo". Plain words, no exclamation marks. */
export function Toast({ message, onUndo }: { message: string; onUndo?: () => void }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel={message}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch.min, paddingLeft: space['4'], borderRadius: radius.lg, backgroundColor: c.text, boxShadow: shadow.elevation2 }}>
      <T color="bg" style={{ flex: 1 }}>{message}</T>
      {onUndo ? (
        <Press accessibilityRole="button" accessibilityLabel="Undo" onPress={onUndo} style={{ minHeight: touch.min, paddingHorizontal: space['4'], justifyContent: 'center' }}>
          <T variant="bodyStrong" color="bg" style={{ textDecorationLine: 'underline' }}>Undo</T>
        </Press>
      ) : null}
    </View>
  );
}
