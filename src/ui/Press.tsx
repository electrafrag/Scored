import React, { useMemo, useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { tap } from '@/services/haptics';
import { DUR, EASE, SPRING } from '@/theme/motion';
import { useMotion } from '@/state/useMotion';
import type { Motion } from '@/theme/look';

const AP = Animated.createAnimatedComponent(Pressable);

type Props = PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean; scale?: number; demo?: Motion['press'] };

/** Press feedback with a light haptic tick. Runs on the native driver, so long lists stay cheap. */
export function Press({ onPress, onPressIn, onPressOut, style, children, haptic = true, scale = 0.98, demo, ...rest }: Props) {
  const v = useRef(new Animated.Value(0)).current; // 0 resting, 1 held
  const motion = useMotion();
  const kind = demo ?? motion.press;
  // down quickly on an easing curve, back up on a spring that does not bounce
  const down = () => Animated.timing(v, { toValue: 1, duration: DUR.press * motion.scale, easing: EASE, useNativeDriver: true, isInteraction: false }).start();
  const up = () => Animated.spring(v, { toValue: 0, ...SPRING, stiffness: SPRING.stiffness / (motion.scale * motion.scale), useNativeDriver: true, isInteraction: false }).start();
  const a = useMemo(() => {
    const at = <T extends number | string>(rest_: T, held: T) => v.interpolate({ inputRange: [0, 1], outputRange: [rest_, held] as number[] });
    if (kind === 'off') return null;
    if (kind === 'dim') return { opacity: at(1, 0.55) };
    if (kind === 'pop') return { transform: [{ scale: at(1, 1.04) }] };
    if (kind === 'tilt') return { transform: [{ rotateZ: at('0deg', '-2deg') }, { scale: at(1, 0.98) }] };
    if (kind === 'sink') return { transform: [{ translateY: at(0, 3) }] };
    return { transform: [{ scale: at(1, 1 - (1 - scale) * motion.amount) }] };
  }, [v, kind, scale, motion.amount]);
  return (
    <AP
      {...rest}
      onPressIn={(e) => {
        if (kind !== 'off') down();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        up();
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) tap();
        onPress?.(e);
      }}
      style={[a, style]}
    >
      {children}
    </AP>
  );
}
