import React, { useEffect, useRef } from 'react';
import { DUR, EASE } from '@/theme/motion';
import { Animated, StyleProp, View, ViewStyle } from 'react-native';
import { useMotion } from '@/state/useMotion';
import type { Motion } from '@/theme/look';

type Props = { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle>; demo?: Motion['entrance']; limit?: number };

/**
 * Soft staggered entrance in the chosen style. No bounce. Only the first few items animate, so
 * cards reached by scrolling are already there instead of fading in late.
 * Uses the core Animated driver: Reanimated's `entering` could leave a late-loading card invisible.
 */
export function Enter({ i = 0, children, style, demo, limit = 6 }: Props) {
  const motion = useMotion();
  const kind = demo ?? motion.entrance;
  const run = kind !== 'off' && i < limit;
  const v = useRef(new Animated.Value(run ? 0 : 1)).current;
  const { scale } = motion;
  useEffect(() => {
    if (!run) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: DUR.base * scale, delay: i * 35 * scale, easing: EASE, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, i, run, scale]);
  if (!run) return <View style={style}>{children}</View>;
  // the travel towards rest is shortened when subtle motion is chosen
  const from = (a: number, b: number) => v.interpolate({ inputRange: [0, 1], outputRange: [b + (a - b) * motion.amount, b] });
  const turn = (a: string) => v.interpolate({ inputRange: [0, 1], outputRange: [a, '0deg'] });
  const transform =
    kind === 'rise' ? [{ translateY: from(16, 0) }]
    : kind === 'drop' ? [{ translateY: from(-28, 0) }]
    : kind === 'side' ? [{ translateX: from(48, 0) }]
    : kind === 'left' ? [{ translateX: from(-48, 0) }]
    : kind === 'zoom' ? [{ scale: from(0.92, 1) }]
    : kind === 'pop' ? [{ scale: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.85, 1.03, 1] }) }]
    : kind === 'flip' ? [{ perspective: 900 }, { rotateX: turn('-55deg') }]
    : kind === 'swing' ? [{ translateX: from(24, 0) }, { rotateZ: turn('4deg') }]
    : [];
  return <Animated.View style={[style, { opacity: v, transform }]}>{children}</Animated.View>;
}
