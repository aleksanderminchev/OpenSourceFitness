// Tab bar icons drawn from the design system's shapes: no icon font, nothing from a template.
import Svg, { G, Line, Rect } from 'react-native-svg';

import { Mark } from './Logo';

export type TabIconName = 'workout' | 'history' | 'exercises';

export function TabIcon({ name, color, size = 26 }: { name: TabIconName; color: string; size?: number }) {
  if (name === 'workout') return <Mark size={size} mono color={color} />;
  if (name === 'history') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="History">
        <G stroke={color} strokeWidth={2} fill="none" strokeLinecap="round">
          <Rect x={3} y={5} width={18} height={16} rx={3} />
          <Line x1={3} y1={10} x2={21} y2={10} />
          <Line x1={8} y1={3} x2={8} y2={7} />
          <Line x1={16} y1={3} x2={16} y2={7} />
        </G>
        <Rect x={7} y={13} width={3} height={3} rx={1} fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="Exercises">
      <G stroke={color} strokeWidth={2} strokeLinecap="round">
        <Line x1={9} y1={6} x2={21} y2={6} />
        <Line x1={9} y1={12} x2={21} y2={12} />
        <Line x1={9} y1={18} x2={21} y2={18} />
        <Line x1={4} y1={6} x2={4.01} y2={6} />
        <Line x1={4} y1={12} x2={4.01} y2={12} />
        <Line x1={4} y1={18} x2={4.01} y2={18} />
      </G>
    </Svg>
  );
}
