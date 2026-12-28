import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, View } from 'react-native';
import { T } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';
import { Pop } from './Motion';
import { AlertCircle } from 'lucide-react-native';
import { colors, line } from '@/theme/tokens';
import { useMotion } from '@/state/useMotion';
import { useTheme } from '@/theme/theme';

export function Skeleton({ h = 16, w = '100%', r = 10 }: { h?: number; w?: DimensionValue; r?: number }) {
  const o = useRef(new Animated.Value(0.35)).current;
  const { shimmer } = useMotion();
  useEffect(() => {
    if (!shimmer) return o.setValue(0.55);
    const fade = (toValue: number) => Animated.timing(o, { toValue, duration: 900, useNativeDriver: true, isInteraction: false });
    const a = Animated.loop(Animated.sequence([fade(0.8), fade(0.35)]));
    a.start();
    return () => a.stop();
  }, [o, shimmer]);
  return <Animated.View style={{ height: h, width: w, borderRadius: r, backgroundColor: line(0.12), opacity: o }} />;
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
    <Pop from={0.9} style={{ padding: 28, alignItems: 'center' }}>
      <T k="body" style={{ textAlign: 'center' }}>{text}</T>
    </Pop>
  );
}
