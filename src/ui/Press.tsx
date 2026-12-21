import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AP = Animated.createAnimatedComponent(Pressable);

/** Spring-scale press feedback with a light haptic tick. */
export function Press({ onPress, style, children, haptic = true, scale = 0.97, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean; scale?: number }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AP
      {...rest}
      onPressIn={() => (s.value = withSpring(scale, { damping: 18, stiffness: 380 }))}
      onPressOut={() => (s.value = withSpring(1, { damping: 12, stiffness: 260 }))}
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
