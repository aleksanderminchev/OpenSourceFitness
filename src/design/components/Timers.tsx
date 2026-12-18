// The full rest view and the floating break pill (design system: RestTimerBar, BreakTimerMini; SPEC 4.1).
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../theme';
import { radius, shadow, space, touch } from '../tokens';
import { Button } from './Button';
import { Press } from './Press';
import { T } from './T';

/** The rest timer opened from the compact bar: large digits, what is next, the same buttons. Tap the digits to shrink it. */
export function RestTimerFull({ remaining, total, fraction, context, ending = false, onMinus, onPlus, onSkip, onClose }: {
  remaining: string; total: string; fraction: number; context?: string; ending?: boolean;
  onMinus?: () => void; onPlus?: () => void; onSkip?: () => void; onClose?: () => void;
}) {
  const { c } = useTheme();
  const tone = ending ? 'warning' : 'rest';
  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={`Rest, ${remaining} left`}
      style={{ gap: space['3'], padding: space['4'], borderRadius: radius.lg, backgroundColor: c.surface, boxShadow: shadow.elevation2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space['2'] }}>
        <T variant="small" color="textMuted" numberOfLines={2} style={{ flex: 1 }}>{context ? `REST · ${context}` : 'REST'}</T>
        <T variant="small" color="textMuted" style={{ fontVariant: ['tabular-nums'] }}>{`of ${total}`}</T>
      </View>
      <Press accessibilityRole="button" accessibilityLabel="Shrink the rest timer" onPress={onClose} style={{ alignItems: 'center' }}>
        <T variant="timer" color={tone}>{remaining}</T>
      </Press>
      <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
        <View style={{ height: 6, width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, backgroundColor: c[tone] }} />
      </View>
      <View style={{ flexDirection: 'row', gap: space['2'] }}>
        <Button label="−15 s" accessibilityLabel="15 seconds less" onPress={onMinus} style={{ flex: 1 }} />
        <Button label="+15 s" accessibilityLabel="15 seconds more" onPress={onPlus} style={{ flex: 1 }} />
        <Button label="Skip" accessibilityLabel="Skip the rest" onPress={onSkip} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const RING = 2 * Math.PI * 16;

/**
 * The break timer as a small floating pill: a ring that empties and the time. `fraction` null means counting up (a full ring).
 * Over: warning fill and "Break over"; tap to dismiss. Without `onPress` it is a plain view, for a screen that handles the tap itself (a drag on the web).
 */
export function BreakTimerMini({ time, fraction, over = false, onPress }: { time: string; fraction: number | null; over?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  const left = over ? 0 : fraction ?? 1;
  const ink = over ? 'onWarning' : 'text';
  const Box = onPress ? Press : View;
  return (
    <Box
      accessibilityRole="button"
      accessibilityLabel={over ? 'Break over. Open' : fraction === null ? `Break timer, ${time}. Open` : `Break timer, ${time} left. Open`}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space['2'], minHeight: touch.min, paddingLeft: space['2'], paddingRight: space['4'],
        borderRadius: radius.pill, backgroundColor: over ? c.warning : c.surfaceRaised, boxShadow: shadow.elevation2,
      }}>
      <Svg width={40} height={40} viewBox="0 0 40 40">
        <Circle cx={20} cy={20} r={16} stroke={over ? c.onWarning : c.divider} strokeWidth={4} fill="none" />
        <Circle
          cx={20} cy={20} r={16} stroke={over ? c.onWarning : c.rest} strokeWidth={4} fill="none"
          strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.max(0, Math.min(1, left)))} strokeLinecap="round" rotation={-90} origin="20, 20"
        />
      </Svg>
      <T variant="bodyStrong" color={ink} style={{ fontVariant: ['tabular-nums'] }}>{over ? 'Break over' : time}</T>
    </Box>
  );
}
