import React from 'react';
import { Animated } from 'react-native';
import { useTabAnimation } from 'expo-router/js-top-tabs';
import { useMotion } from '@/state/useMotion';

/** While you swipe between tabs the leaving page shrinks and fades and the arriving one grows in. Native driver only. */
export function SwipePage({ index, children }: { index: number; children: React.ReactNode }) {
  const { position } = useTabAnimation();
  const motion = useMotion();
  const on = motion.tabs && !motion.reduced && index >= 0;
  const at = [index - 1, index, index + 1];
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: on ? position.interpolate({ inputRange: at, outputRange: [0.25, 1, 0.25], extrapolate: 'clamp' }) : 1,
        transform: [{ scale: on ? position.interpolate({ inputRange: at, outputRange: [0.9, 1, 0.9], extrapolate: 'clamp' }) : 1 }],
      }}
    >
      {children}
    </Animated.View>
  );
}
