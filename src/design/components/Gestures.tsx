// Rows and handles that move under the finger (SPEC 4.9; design system: SetRow "swipe left to delete", Motion).
import { useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { pullsDown, swipeDeletes } from '@/workout/gestures';

import { useTheme } from '../theme';
import { duration, radius, space } from '../tokens';
import { T } from './T';

/**
 * A row you can swipe left to delete: the word Delete, in the danger colour, shows behind it as it moves.
 * Vertical moves are left to the list's scrolling. Screen readers get the same delete as an action.
 */
export function SwipeRow({ label, onDelete, children }: { label: string; onDelete: () => void; children: ReactNode }) {
  const { c, reduceMotion } = useTheme();
  const [x] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);
  const settle = (to: number, done?: () => void) =>
    Animated.timing(x, { toValue: to, duration: reduceMotion ? 0 : duration.base, useNativeDriver: false }).start(() => done?.());
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-16, 16],
    failOffsetY: [-12, 12],
    onUpdate: (e) => x.setValue(Math.min(0, e.translationX)),
    onDeactivate: (e) => {
      if (swipeDeletes(e.translationX, e.velocityX, width)) settle(-width, () => { onDelete(); x.setValue(0); });
      else settle(0);
    },
  });
  return (
    <View
      accessibilityLabel={`${label}, swipe left to delete`}
      accessibilityActions={[{ name: 'delete', label: 'Delete' }]}
      onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'delete') onDelete(); }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ borderRadius: radius.sm, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.surfaceRaised, alignItems: 'flex-end', justifyContent: 'center', paddingRight: space['4'] }}>
        <T variant="bodyStrong" color="danger">Delete</T>
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={{ transform: [{ translateX: x }], backgroundColor: c.surface }}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

/** A header you can pull down (the active workout's, to minimise it). Taps on its buttons still work: it starts only after 20 points down. */
export function PullDown({ onPull, children }: { onPull: () => void; children: ReactNode }) {
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetY: [-1000, 20],
    failOffsetX: [-20, 20],
    onDeactivate: (e) => { if (pullsDown(e.translationY, e.velocityY)) onPull(); },
  });
  return <GestureDetector gesture={pan}><View>{children}</View></GestureDetector>;
}

