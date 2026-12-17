// The active theme and motion settings (SPEC 9). Screens read colours only through useTheme().
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';

import { colors, duration, type ColorName, type ThemeName } from './tokens';

export type Palette = Record<ColorName, string>;

interface ThemeValue {
  name: ThemeName;
  c: Palette;
  setTheme: (name: ThemeName) => void;
  /** The phone's Reduce Motion setting: every duration becomes 0. */
  reduceMotion: boolean;
  ms: (d: keyof typeof duration) => number;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children, initial = 'dark' }: { children: ReactNode; initial?: ThemeName }) {
  const [name, setTheme] = useState<ThemeName>(initial);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => alive && setReduceMotion(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => {
      alive = false;
      sub?.remove();
    };
  }, []);

  const value = useMemo<ThemeValue>(
    () => ({
      name,
      c: colors[name] as Palette,
      setTheme,
      reduceMotion,
      ms: (d) => (reduceMotion ? 0 : duration[d]),
    }),
    [name, reduceMotion],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside <ThemeProvider>');
  return v;
}
