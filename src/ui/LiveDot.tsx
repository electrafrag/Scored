import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors } from '@/theme/tokens';

export function LiveDot() {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(p, { toValue: 1, duration: 1100, useNativeDriver: true, isInteraction: false }));
    a.start();
    return () => a.stop();
  }, [p]);
  const opacity = p.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  const scale = p.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] });
  return (
    <View style={{ width: 8, height: 8, marginBottom: 4, marginLeft: 1 }}>
      <Animated.View style={{ position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live, opacity, transform: [{ scale }] }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live }} />
    </View>
  );
}
