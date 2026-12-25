import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useMotion } from '@/state/useMotion';
import { useStore } from '@/state/store';
import type { Motion } from '@/theme/look';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const AP = Animated.createAnimatedComponent(Pressable);

type Props = PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean; scale?: number; demo?: Motion['press'] };

/** Press feedback with a light haptic tick. */
export function Press(props: Props) {
  const smooth = useStore((s) => s.smooth);
  return smooth && !props.demo ? <PlainPress {...props} /> : <AnimatedPress {...props} />;
}

/** No animation objects at all, so long lists of rows are cheap to build. */
function PlainPress({ onPress, style, children, haptic = true, scale: _scale, demo: _demo, ...rest }: Props) {
  return (
    <Pressable
      {...rest}
      onPress={(e) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.65 }]}
    >
      {children}
    </Pressable>
  );
}

function AnimatedPress({ onPress, style, children, haptic = true, scale = 0.98, demo, ...rest }: Props) {
  const s = useSharedValue(1);
  const motion = useMotion();
  const kind = demo ?? motion.press;
  const speed = motion.scale;
  // s runs from 1 (resting) towards `scale` while held; the style decides what that looks like
  const a = useAnimatedStyle(() => {
    const held = (1 - s.value) / (1 - scale || 1);
    if (kind === 'dim') return { opacity: 1 - 0.45 * held, transform: [{ translateY: 0 }, { scale: 1 }] };
    if (kind === 'pop') return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 + 0.04 * held }] };
    if (kind === 'tilt') return { opacity: 1, transform: [{ rotateZ: `${-2 * held}deg` }, { scale: 1 - 0.02 * held }] };
    if (kind === 'sink') return { opacity: 1, transform: [{ translateY: 3 * held }, { scale: 1 }] };
    return { opacity: 1, transform: [{ translateY: 0 }, { scale: s.value }] };
  }, [kind, scale]);
  return (
    <AP
      {...rest}
      onPressIn={() => kind !== 'off' && (s.value = withTiming(scale, { duration: 90 * speed }))}
      onPressOut={() => (s.value = withTiming(1, { duration: 160 * speed }))}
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
