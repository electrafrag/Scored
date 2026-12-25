import React, { useEffect } from 'react';
import { DimensionValue, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { T } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';
import { AlertCircle } from 'lucide-react-native';
import { colors, line } from '@/theme/tokens';
import { useMotion } from '@/state/useMotion';
import { useTheme } from '@/theme/theme';

export function Skeleton({ h = 16, w = '100%', r = 10 }: { h?: number; w?: DimensionValue; r?: number }) {
  const o = useSharedValue(0.35);
  const { shimmer } = useMotion();
  useEffect(() => {
    o.value = shimmer ? withRepeat(withTiming(0.8, { duration: 900 }), -1, true) : 0.55;
  }, [o, shimmer]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: line(0.12) }, a]} />;
}

export function SkeletonList({ rows = 5, h = 64 }: { rows?: number; h?: number }) {
  return (
    <View style={{ gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} h={h} r={20} />
      ))}
    </View>
  );
}

export function ErrorCard({ message, onRetry, action = 'Try again' }: { message: string; onRetry?: () => void; action?: string }) {
  const theme = useTheme();
  return (
    <Glass variant="frost" radius={22} contentStyle={{ padding: 18, gap: 10, alignItems: 'flex-start' }}>
      <AlertCircle size={20} color={colors.warn} strokeWidth={2} />
      <T k="body">{message}</T>
      {onRetry && (
        <Press onPress={onRetry} style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: theme.accentFill }}>
          <T k="caption" style={{ color: '#fff' }}>{action}</T>
        </Press>
      )}
    </Glass>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={{ padding: 28, alignItems: 'center' }}>
      <T k="body" style={{ textAlign: 'center' }}>{text}</T>
    </View>
  );
}
