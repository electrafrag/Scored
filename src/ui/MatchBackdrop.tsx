import React, { memo, useMemo } from 'react';
import { View, ViewStyle, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useMotion } from '@/state/useMotion';
import { useStore } from '@/state/store';
import { SPEEDS, useTheme } from '@/theme/theme';
import { scheme, colors } from '@/theme/tokens';
import { Look, Scene, StillScene } from './Backdrop';

export const matchBase = () => (scheme === 'light' ? colors.base : '#000000');

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** The club colour that will show on black: black and navy kits fall back to the second colour. */
export function teamTint(team: { color?: string; alt?: string }, fallback: string) {
  const usable = [team.color, team.alt].filter((c): c is string => !!c && /^#[0-9a-f]{6}$/i.test(c));
  return usable.find((c) => lum(c) > 0.16 && lum(c) < 0.9) ?? usable.find((c) => lum(c) > 0.16) ?? fallback;
}

/** The chosen background animation in the two teams' colours, fading into black. */
export const MatchBackdrop = memo(function MatchBackdrop({ home, away, height: HEIGHT = 540, style }: { home: string; away: string; height?: number; style?: ViewStyle }) {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const anim = useStore((s) => s.anim);
  const speed = useStore((s) => s.speed);
  const { reduced } = useMotion();
  const base = matchBase();
  const look: Look = useMemo(
    () => ({ key: `${anim}|${home}|${away}|${HEIGHT}`, anim, colors: [home, away, home, away], base, k: scheme === 'light' ? 0.34 : 0.85, speed: SPEEDS[speed] }),
    [anim, home, away, base, speed, theme],
  );
  const focused = useIsFocused(); // pages further back in the stack hold still
  const still = reduced || anim === 'still' || !focused;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, width, height: HEIGHT, overflow: 'hidden' }, style]}>
      {still ? <StillScene look={look} w={width} h={HEIGHT} /> : <Scene key={look.key} look={look} w={width} h={HEIGHT} />}
      <Svg width={width} height={HEIGHT} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="matchfade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.45" stopColor={base} stopOpacity="0" />
            <Stop offset="0.96" stopColor={base} stopOpacity="1" />
            <Stop offset="1" stopColor={base} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={HEIGHT} fill="url(#matchfade)" />
      </Svg>
    </View>
  );
});
