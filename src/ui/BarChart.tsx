import React from 'react';
import { line } from '@/theme/tokens';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { T } from './Text';
import { useTheme } from '@/theme/theme';

function Bar({ pct, i, color }: { pct: number; i: number; color: string }) {
  const w = useSharedValue(0);
  React.useEffect(() => {
    w.value = withDelay(i * 70, withTiming(pct, { duration: 650 }));
  }, [pct, i, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: line(0.08), overflow: 'hidden' }}>
      <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: color }, a]} />
    </View>
  );
}

/** Horizontal bars, each scaled against `max`. Values that are null are skipped rather than drawn as zero. */
export function BarChart({ rows }: { rows: { label: string; value: number | null; max: number; color?: string; suffix?: string }[] }) {
  const theme = useTheme();
  const shown = rows.filter((r) => r.value != null);
  return (
    <View style={{ gap: 14 }}>
      {shown.map((r, i) => (
        <View key={r.label} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T k="caption">{r.label}</T>
            <T k="headline" style={{ fontSize: 14 }}>{r.value}{r.suffix ?? ''}</T>
          </View>
          <Bar pct={Math.min(1, (r.value ?? 0) / (r.max || 1))} i={i} color={r.color ?? theme.accent} />
        </View>
      ))}
    </View>
  );
}
