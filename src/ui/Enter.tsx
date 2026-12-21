import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';

/** Soft staggered entrance: slides up 16px and fades in, one item after another. No bounce. */
export function Enter({ i = 0, children, style }: { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={style} entering={FadeInDown.duration(460).delay(Math.min(i, 9) * 70).easing(Easing.out(Easing.cubic))}>
      {children}
    </Animated.View>
  );
}
