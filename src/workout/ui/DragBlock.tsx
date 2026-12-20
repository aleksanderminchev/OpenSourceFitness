// One card, or one superset, that moves when you hold its ≡ handle and drag (SPEC 4.9; design system: ActiveWorkout, Motion).
import { useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { T } from '@/design/components';
import { useTheme } from '@/design/theme';
import { duration, radius, scale, shadow, touch } from '@/design/tokens';

import type { Rect } from '../gestures';

export function DragBlock({ name, onRect, onDrag, onDrop, children }: {
  name: string;
  /** Where the block sits in the list, for working out where a drag lands. */
  onRect: (r: Rect) => void;
  onDrag: (dy: number | null) => void;
  onDrop: (dy: number) => void;
  children: (handle: ReactNode) => ReactNode;
}) {
  const { c, reduceMotion } = useTheme();
  const [y] = useState(() => new Animated.Value(0));
  const [lifted, setLifted] = useState(false);
  const pan = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: 200,
    onActivate: () => { setLifted(true); onDrag(0); },
    onUpdate: (e) => { y.setValue(e.translationY); onDrag(e.translationY); },
    onDeactivate: (e) => {
      setLifted(false);
      onDrag(null);
      onDrop(e.translationY);
      Animated.timing(y, { toValue: 0, duration: reduceMotion ? 0 : duration.fast, useNativeDriver: false }).start();
    },
  });
  const handle = (
    <GestureDetector gesture={pan}>
      <View accessibilityLabel={`Move ${name}: hold and drag`} style={{ width: touch.compact, height: touch.compact, alignItems: 'center', justifyContent: 'center' }}>
        <T variant="title" color="textMuted">≡</T>
      </View>
    </GestureDetector>
  );
  return (
    <Animated.View
      onLayout={(e) => onRect({ top: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height })}
      style={[
        { transform: [{ translateY: y }, { scale: lifted && !reduceMotion ? scale.lift : 1 }] },
        lifted && { zIndex: 10, boxShadow: shadow.elevation3, borderRadius: radius.lg, backgroundColor: c.bg },
      ]}>
      {children(handle)}
    </Animated.View>
  );
}

/** Where a held block would land. */
export function DropLine() {
  const { c } = useTheme();
  return <View accessibilityLabel="Drop here" style={{ height: 3, borderRadius: radius.pill, backgroundColor: c.accent }} />;
}
