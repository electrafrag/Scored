import React, { useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LiquidGlassView, isLiquidGlassAvailable } from '@sbaiahmed1/react-native-blur';
import Svg, { Defs, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius as R } from '@/theme/tokens';

export const NATIVE_GLASS = isLiquidGlassAvailable();

export type GlassVariant =
  | 'liquid' // real refraction shader on iOS 26 / Android 13+, blur fallback elsewhere
  | 'frost' // smoked blur, cheap enough for many surfaces
  | 'flat'; // translucent tint + rim only, for dense lists

type Props = {
  variant?: GlassVariant;
  radius?: number;
  tint?: string; // coloured light bleeding into the glass
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  interactive?: boolean;
  intensity?: number;
};

/** Illuminated edge: a gradient STROKE (never a fill) - bright upper-left, soft blue return lower-right. */
export function Rim({ radius, strength = 1 }: { radius: number; strength?: number }) {
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const id = useRef(`rim${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setSz({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {sz.w > 0 && (
        <Svg width={sz.w} height={sz.h}>
          <Defs>
            <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.6 * strength} />
              <Stop offset="0.35" stopColor="#fff" stopOpacity={0.06} />
              <Stop offset="0.7" stopColor="#8c78ff" stopOpacity={0.05} />
              <Stop offset="1" stopColor="#78a0ff" stopOpacity={0.4 * strength} />
            </SvgGradient>
          </Defs>
          <Rect x={0.75} y={0.75} width={sz.w - 1.5} height={sz.h - 1.5} rx={Math.max(0, radius - 0.75)} ry={Math.max(0, radius - 0.75)} fill="none" stroke={`url(#${id})`} strokeWidth={1.5} />
        </Svg>
      )}
    </View>
  );
}

export function Glass({ variant = 'frost', radius = R.lg, tint, style, contentStyle, children, interactive = false, intensity = 1 }: Props) {
  const base: ViewStyle = { borderRadius: radius, overflow: 'hidden' };
  let inner: React.ReactNode;
  if (variant === 'flat') {
    inner = <View style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? 'rgba(30,22,70,0.30)' }]} />;
  } else {
    // 'liquid' keeps the backdrop sharper so it visibly bends at the edges; 'frost' blurs more for text-heavy cards.
    // Tint alpha is deliberately low so the purple/blue light behind shows through instead of a grey wash.
    inner = (
      <LiquidGlassView
        style={StyleSheet.absoluteFill}
        glassType="clear"
        glassTintColor={tint ?? (variant === 'liquid' ? 'rgba(60,44,140,0.14)' : 'rgba(26,18,70,0.34)')}
        glassOpacity={intensity}
        isInteractive={interactive}
        reducedTransparencyFallbackColor="#14102a"
      />
    );
  }
  return (
    <View style={[base, style]}>
      {inner}
      <Rim radius={radius} strength={variant === 'flat' ? 0.7 : 1} />
      <View style={contentStyle}>{children}</View>
    </View>
  );
}
