import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, cancelAnimation } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { paletteById, VIVID } from '@/theme/palettes';
import { useStore } from '@/state/store';

function Orb({ color, size, x, y, dx, dy, duration, opacity, id, motion }: { color: string; size: number; x: number; y: number; dx: number; dy: number; duration: number; opacity: number; id: string; motion: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!motion) {
      cancelAnimation(t);
      return;
    }
    t.value = withRepeat(withSequence(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })), -1, false);
  }, [duration, motion, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx * t.value }, { translateY: dy * t.value }, { scale: 1 + 0.14 * t.value }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: Math.min(1, opacity) }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity="0.9" />
            <Stop offset="0.5" stopColor={color} stopOpacity="0.32" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Near-black base lit by four slow-moving coloured lights. Colours, brightness and motion are set in Profile. */
export function Backdrop() {
  const { width: w, height: h } = useWindowDimensions();
  const paletteId = useStore((s) => s.palette);
  const vivid = useStore((s) => s.vividness);
  const motion = useStore((s) => s.motion);
  const p = paletteById(paletteId);
  const k = VIVID[vivid];
  const [c1, c2, c3, c4] = p.orbs;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: p.base }]} pointerEvents="none">
      <Orb id="o1" color={c1} size={w * 1.6} x={w * 0.1} y={h * 0.1} dx={w * 0.3} dy={h * 0.07} duration={9000} opacity={0.95 * k} motion={motion} />
      <Orb id="o2" color={c2} size={w * 1.5} x={w * 1.0} y={h * 0.4} dx={-w * 0.35} dy={h * 0.1} duration={11000} opacity={0.85 * k} motion={motion} />
      <Orb id="o3" color={c3} size={w * 1.3} x={w * 0.15} y={h * 0.78} dx={w * 0.35} dy={-h * 0.08} duration={13000} opacity={0.8 * k} motion={motion} />
      <Orb id="o4" color={c4} size={w * 1.0} x={w * 0.85} y={h * 0.95} dx={-w * 0.3} dy={-h * 0.1} duration={15000} opacity={0.55 * k} motion={motion} />
    </View>
  );
}
