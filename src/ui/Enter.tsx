import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import { useMotion } from '@/state/useMotion';

/**
 * Soft staggered entrance: slides up and fades in, one item after another. No bounce.
 * Uses the core Animated driver: Reanimated's `entering` could leave a late-loading card invisible.
 */
export function Enter({ i = 0, children, style }: { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const { entrance, scale } = useMotion();
  useEffect(() => {
    if (!entrance) return;
    const a = Animated.timing(v, { toValue: 1, duration: 420 * scale, delay: Math.min(i, 9) * 70 * scale, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, i, entrance, scale]);
  if (!entrance) return <View style={style}>{children}</View>;
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>{children}</Animated.View>;
}
