import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LiquidGlassView, isLiquidGlassAvailable } from '@sbaiahmed1/react-native-blur';
import { LinearGradient } from 'expo-linear-gradient';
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

/** Illuminated edge: bright upper-left rim, soft lower-right return, plus a thin specular sheen on top. */
export function Rim({ radius, strength = 1 }: { radius: number; strength?: number }) {
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={[`rgba(255,255,255,${0.55 * strength})`, 'rgba(255,255,255,0.04)', 'rgba(140,120,255,0.0)', `rgba(120,160,255,${0.28 * strength})`]}
        locations={[0, 0.35, 0.65, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: 'transparent' }]}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: StyleSheet.hairlineWidth * 1.5, borderColor: `rgba(255,255,255,${0.2 * strength})` }]}
      />
    </>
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
        glassType={variant === 'liquid' ? 'clear' : 'regular'}
        glassTintColor={tint ?? (variant === 'liquid' ? 'rgba(70,50,150,0.16)' : 'rgba(40,28,100,0.22)')}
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
