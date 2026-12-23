import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { T } from './Text';
import { colors } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

function Col({ pct, i, color, value }: { pct: number; i: number; color: string; value: string }) {
  const h = useSharedValue(0);
  useEffect(() => {
    h.value = 0;
    h.value = withDelay(i * 40, withTiming(pct, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [pct, i, h]);
  const a = useAnimatedStyle(() => ({ height: Math.max(3, h.value * 96) }));
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 120 }}>
      <T k="micro" style={{ fontSize: 9, letterSpacing: 0, marginBottom: 3, color: colors.inkDim }}>{value}</T>
      <Animated.View style={[{ width: '62%', borderRadius: 6, backgroundColor: color }, a]} />
    </View>
  );
}

/** Per-match columns, oldest on the left. */
export function ColumnChart({ data, color: custom }: { data: { label: string; value: number }[]; color?: string }) {
  const theme = useTheme();
  const color = custom ?? theme.accent;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {data.map((d, i) => <Col key={i} i={i} pct={d.value / max} color={d.value > 0 ? color : 'rgba(255,255,255,0.18)'} value={String(d.value)} />)}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        {data.map((d, i) => <T key={i} k="micro" numberOfLines={1} style={{ flex: 1, fontSize: 8, letterSpacing: 0, textAlign: 'center' }}>{d.label}</T>)}
      </View>
    </View>
  );
}
