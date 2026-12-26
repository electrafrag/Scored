import React, { useMemo, useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useMotion } from '@/state/useMotion';
import type { Motion } from '@/theme/look';

const AP = Animated.createAnimatedComponent(Pressable);

type Props = PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean; scale?: number; demo?: Motion['press'] };

/** Press feedback with a light haptic tick. Runs on the native driver, so long lists stay cheap. */
export function Press({ onPress, style, children, haptic = true, scale = 0.98, demo, ...rest }: Props) {
  const v = useRef(new Animated.Value(0)).current; // 0 resting, 1 held
  const motion = useMotion();
  const kind = demo ?? motion.press;
  const to = (toValue: number, duration: number) => Animated.timing(v, { toValue, duration: duration * motion.scale, useNativeDriver: true, isInteraction: false }).start();
  const a = useMemo(() => {
    const at = <T extends number | string>(rest_: T, held: T) => v.interpolate({ inputRange: [0, 1], outputRange: [rest_, held] as number[] });
    if (kind === 'off') return null;
    if (kind === 'dim') return { opacity: at(1, 0.55) };
    if (kind === 'pop') return { transform: [{ scale: at(1, 1.04) }] };
    if (kind === 'tilt') return { transform: [{ rotateZ: at('0deg', '-2deg') }, { scale: at(1, 0.98) }] };
    if (kind === 'sink') return { transform: [{ translateY: at(0, 3) }] };
    return { transform: [{ scale: at(1, scale) }] };
  }, [v, kind, scale]);
  return (
    <AP
      {...rest}
      onPressIn={() => kind !== 'off' && to(1, 90)}
      onPressOut={() => to(0, 160)}
      onPress={(e) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={[a, style]}
    >
      {children}
    </AP>
  );
}
