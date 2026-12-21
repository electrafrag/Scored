import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { View } from 'react-native';
import { colors } from '@/theme/tokens';

export function LiveDot() {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1100 }), -1, false);
  }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - p.value), transform: [{ scale: 1 + p.value * 1.8 }] }));
  return (
    <View style={{ width: 8, height: 8, marginBottom: 4, marginLeft: 1 }}>
      <Animated.View style={[{ position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live }, ring]} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live }} />
    </View>
  );
}
