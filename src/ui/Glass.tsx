import React, { useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LiquidGlassView, isLiquidGlassAvailable } from '@sbaiahmed1/react-native-blur';
import Svg, { Defs, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { radius as R } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';
import { useStore } from '@/state/store';

export const NATIVE_GLASS = isLiquidGlassAvailable();

export type GlassVariant =
  | 'liquid' // real refraction shader on iOS 26 / Android 13+, blur fallback elsewhere
  | 'frost' // same shader with a darker tint, for text-heavy cards
  | 'flat'; // translucent tint + rim only, for small or repeated surfaces

type Props = {
  variant?: GlassVariant;
  radius?: number;
  tint?: string; // coloured light bleeding into the glass; 'accent' follows the chosen colour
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
  // SVG clamps rx and ry separately, which turns a pill into an ellipse, so clamp both to the same value here.
  const r = Math.max(0, Math.min(radius, sz.w / 2, sz.h / 2) - 0.75);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setSz({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {sz.w > 2 && sz.h > 2 && (
        <Svg width={sz.w} height={sz.h}>
          <Defs>
            <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.6 * strength} />
              <Stop offset="0.35" stopColor="#fff" stopOpacity={0.07} />
              <Stop offset="0.7" stopColor="#fff" stopOpacity={0.05} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0.34 * strength} />
            </SvgGradient>
          </Defs>
          <Rect x={0.75} y={0.75} width={sz.w - 1.5} height={sz.h - 1.5} rx={r} ry={r} fill="none" stroke={`url(#${id})`} strokeWidth={1.5} />
        </Svg>
      )}
    </View>
  );
}

export function Glass({ variant = 'frost', radius = R.lg, tint, style, contentStyle, children, interactive = false, intensity = 1 }: Props) {
  const theme = useTheme();
  // a live refraction shader on every card makes scrolling stutter, so cards use plain glass unless asked
  const fullGlass = useStore((s) => s.fullGlass);
  const color = tint === 'accent' ? theme.accentFill : tint;
  const base: ViewStyle = { borderRadius: radius, overflow: 'hidden' };
  let inner: React.ReactNode;
  if (variant === 'flat' || (variant === 'frost' && !fullGlass)) {
    inner = <View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: color ?? (variant === 'flat' ? theme.glassFlat : theme.glassDeep) }]} />;
  } else {
    // The native shader bends light along its own corner radius, so it needs the radius too, not only the clipping parent.
    inner = (
      <LiquidGlassView
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        glassType="clear"
        glassTintColor={color ?? (variant === 'liquid' ? theme.glass : theme.glassDeep)}
        glassOpacity={intensity}
        isInteractive={interactive}
        reducedTransparencyFallbackColor={theme.base}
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
