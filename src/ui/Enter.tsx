import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import { useMotion } from '@/state/useMotion';
import type { Motion } from '@/theme/look';

type Props = { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle>; demo?: Motion['entrance'] };

/**
 * Soft staggered entrance in the chosen style. No bounce. Only the first few items animate, so
 * cards reached by scrolling are already there instead of fading in late.
 * Uses the core Animated driver: Reanimated's `entering` could leave a late-loading card invisible.
 */
export function Enter({ i = 0, children, style, demo }: Props) {
  const motion = useMotion();
  const kind = demo ?? motion.entrance;
  const run = kind !== 'off' && i < 6;
  const v = useRef(new Animated.Value(run ? 0 : 1)).current;
  const { scale } = motion;
  useEffect(() => {
    if (!run) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 300 * scale, delay: i * 45 * scale, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, i, run, scale]);
  if (!run) return <View style={style}>{children}</View>;
  const from = (a: number, b: number) => v.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const transform = kind === 'rise' ? [{ translateY: from(16, 0) }] : kind === 'zoom' ? [{ scale: from(0.92, 1) }] : kind === 'side' ? [{ translateX: from(48, 0) }] : [];
  return <Animated.View style={[style, { opacity: v, transform }]}>{children}</Animated.View>;
}
