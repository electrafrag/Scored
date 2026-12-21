import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/theme/tokens';

function Orb({ color, size, x, y, dx, dy, duration, opacity = 0.9, id }: { color: string; size: number; x: number; y: number; dx: number; dy: number; duration: number; opacity?: number; id: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withSequence(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })), -1, false);
  }, [duration, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx * t.value }, { translateY: dy * t.value }, { scale: 1 + 0.12 * t.value }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, opacity }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity="0.85" />
            <Stop offset="0.55" stopColor={color} stopOpacity="0.28" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Deep near-black base lit by slow purple and blue ambient light. Sits behind everything so glass has real content to bend. */
export function Backdrop() {
  const { width: w, height: h } = useWindowDimensions();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.base }]} pointerEvents="none">
      <Orb id="o1" color="#7C3AED" size={w * 1.5} x={w * 0.15} y={h * 0.08} dx={w * 0.25} dy={h * 0.06} duration={9000} />
      <Orb id="o2" color="#2563EB" size={w * 1.4} x={w * 0.95} y={h * 0.42} dx={-w * 0.3} dy={h * 0.08} duration={11000} opacity={0.8} />
      <Orb id="o3" color="#A855F7" size={w * 1.2} x={w * 0.2} y={h * 0.92} dx={w * 0.3} dy={-h * 0.07} duration={13000} opacity={0.7} />
      <Orb id="o4" color="#38BDF8" size={w * 0.8} x={w * 0.75} y={h * 0.08} dx={-w * 0.2} dy={h * 0.1} duration={15000} opacity={0.35} />
    </View>
  );
}
