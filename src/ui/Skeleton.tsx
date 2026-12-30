import React from 'react';
import { makeLoop } from './loop';
import { Animated, DimensionValue, View } from 'react-native';
import { T } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';
import { Pop } from './Motion';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { colors, line } from '@/theme/tokens';
import { useMotion } from '@/state/useMotion';

const fade = (v: Animated.Value, toValue: number) => Animated.timing(v, { toValue, duration: 800, useNativeDriver: true, isInteraction: false });
const useShimmer = makeLoop((v) => Animated.sequence([fade(v, 1), fade(v, 0)]));

export function Skeleton({ h = 16, w = '100%', r = 10 }: { h?: number; w?: DimensionValue; r?: number }) {
  const { shimmer } = useMotion();
  const v = useShimmer(shimmer);
  return <Animated.View style={{ height: h, width: w, borderRadius: r, backgroundColor: line(0.12), opacity: shimmer ? v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.8] }) : 0.55 }} />;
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
  return (
    <Glass variant="frost" radius={22} contentStyle={{ padding: 18, gap: 10, alignItems: 'flex-start' }}>
      <AlertCircle size={20} color={colors.warn} strokeWidth={2} />
      <T k="body">{message}</T>
      {onRetry && (
        <Press onPress={onRetry}>
          <Glass variant="flat" radius={999} tint="accent" contentStyle={{ paddingVertical: 8, paddingHorizontal: 16 }}>
            <T k="caption" style={{ color: '#fff' }}>{action}</T>
          </Glass>
        </Press>
      )}
    </Glass>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <Pop from={0.96} style={{ paddingVertical: 28, paddingHorizontal: 24, alignItems: 'center', gap: 12 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: line(0.07) }}>
        <Inbox size={22} color={colors.inkDim} strokeWidth={1.8} />
      </View>
      <T k="body" style={{ textAlign: 'center' }}>{text}</T>
    </Pop>
  );
}
