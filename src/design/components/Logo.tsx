// The logo: a bar seen from the side with three plates rising left to right (design system: Logos).
import Svg, { G, Rect } from 'react-native-svg';
import { View } from 'react-native';

import { logo } from '../tokens';
import { T } from './T';

function Glyph({ fill }: { fill: string }) {
  return (
    <G fill={fill}>
      <Rect x={12} y={55} width={96} height={10} rx={5} />
      <Rect x={20} y={38} width={18} height={44} rx={6} />
      <Rect x={43} y={28} width={18} height={64} rx={6} />
      <Rect x={66} y={18} width={18} height={84} rx={6} />
      <Rect x={89} y={46} width={8} height={28} rx={4} />
    </G>
  );
}

/** The orange tile mark, or the single-ink mark for icons on dark grounds. */
export function Mark({ size = 40, mono = false, color }: { size?: number; mono?: boolean; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="FitnessTracker logo">
      {mono ? null : <Rect width={120} height={120} rx={28} fill={logo.tile} />}
      <Glyph fill={mono ? (color ?? logo.mono) : logo.glyph} />
    </Svg>
  );
}

export function Wordmark({ size = 32 }: { size?: number }) {
  return (
    <View accessibilityLabel="FitnessTracker" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
      <Mark size={size} />
      <T variant="title" style={{ fontWeight: '700' }} accessibilityElementsHidden importantForAccessibility="no">FitnessTracker</T>
    </View>
  );
}
