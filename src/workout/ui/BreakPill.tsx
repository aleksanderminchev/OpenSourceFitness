// The break timer minimised to a floating pill (SPEC 4.1; design system: BreakTimerMini). Tap to open the sheet; when over, tap to dismiss.
// Drag it to any corner; it stays there for next time.
import { useState } from 'react';
import { Animated, useWindowDimensions } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BreakTimerMini } from '@/design/components';
import { useTheme } from '@/design/theme';
import { duration, space, touch } from '@/design/tokens';

import { nearestCorner } from '../gestures';
import { BreakSheet } from './Sheets';
import { clock, useWorkout } from '../WorkoutProvider';

export function BreakPill({ bottom }: { bottom: number }) {
  const wk = useWorkout();
  const { reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 8,
    onUpdate: (e) => offset.setValue({ x: e.translationX, y: e.translationY }),
    onDeactivate: (e) => {
      wk.setPillCorner(nearestCorner(e.absoluteX, e.absoluteY, width, height));
      Animated.timing(offset, { toValue: { x: 0, y: 0 }, duration: reduceMotion ? 0 : duration.fast, useNativeDriver: false }).start();
    },
  });
  const b = wk.timers.break;
  const left = !b || b.endsAt === null ? null : Math.max(0, Math.ceil((b.endsAt - wk.now) / 1000));
  const total = !b || b.endsAt === null ? null : Math.max(1, (b.endsAt - b.startedAt) / 1000);
  const time = !b ? '' : left === null ? clock(Math.floor((wk.now - b.startedAt) / 1000)) : clock(left);
  const over = left === 0;
  // The tap is a gesture too, so one system owns the pill: a pressable inside a pan leaves a press half-done on the web.
  const tap = useTapGesture({ runOnJS: true, onDeactivate: (e) => { if (e.canceled) return; if (over) wk.breakTimer.stop(); else setOpen(true); } });
  const gesture = useExclusiveGestures(pan, tap);
  if (!b) return null;
  const [v, h] = wk.pillCorner.split('-');
  const place = {
    ...(h === 'left' ? { left: space['3'] } : { right: space['3'] }),
    ...(v === 'top' ? { top: insets.top + touch.row + space['3'] } : { bottom }),
  };
  return (
    <>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ position: 'absolute', transform: offset.getTranslateTransform() }, place]}>
          <BreakTimerMini time={time} fraction={left === null || total === null ? null : left / total} over={over} />
        </Animated.View>
      </GestureDetector>
      <BreakSheet visible={open} running onClose={() => setOpen(false)} onStart={wk.breakTimer.start} onStop={wk.breakTimer.stop} />
    </>
  );
}
