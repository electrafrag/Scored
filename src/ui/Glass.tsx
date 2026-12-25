import React, { useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LiquidGlassView, isLiquidGlassAvailable } from '@sbaiahmed1/react-native-blur';
import Svg, { Defs, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { colors, radius as R, line, scheme } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';
import { useStore } from '@/state/store';
import { CardKind, Surface, resolveSurface } from '@/theme/look';
import { mix, rgba } from '@/theme/theme';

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
  kind?: CardKind; // which Customize group this card belongs to
  preview?: Surface; // Customize preview only: show these settings instead of the saved ones
};

const STRENGTH = { low: 0.3, medium: 0.6, high: 0.85 };
const GLASS = { low: 0.6, medium: 0.85, high: 1 };
const SPACE = { compact: 0.65, default: 1, roomy: 1.3 };
const SPACED = ['padding', 'paddingHorizontal', 'paddingVertical', 'paddingTop', 'paddingBottom', 'gap'] as const;
/** Scales a card's own inner spacing, so each card keeps its proportions. */
function spaced(style: StyleProp<ViewStyle>, k: number): StyleProp<ViewStyle> {
  if (k === 1 || !style) return style;
  const flat = { ...(StyleSheet.flatten(style) as Record<string, unknown>) };
  for (const key of SPACED) if (typeof flat[key] === 'number') flat[key] = Math.round((flat[key] as number) * k);
  return flat as ViewStyle;
}
const CORNERS = { sharp: 0.35, default: 1, round: 1.35 };
const SHADOW = { none: undefined, soft: '0px 4px 14px rgba(0,0,0,0.28)', deep: '0px 10px 26px rgba(0,0,0,0.5)' };

/** Illuminated edge: a gradient STROKE (never a fill) - bright upper-left, soft blue return lower-right. */
export function Rim({ radius, strength = 1 }: { radius: number; strength?: number }) {
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const id = useRef(`rim${Math.random().toString(36).slice(2, 8)}`).current;
  // SVG clamps rx and ry separately, which turns a pill into an ellipse, so clamp both to the same value here.
  const r = Math.max(0, Math.min(radius, sz.w / 2, sz.h / 2) - 0.75);
  const k = strength * (scheme === 'light' ? 0.3 : 1); // a dark edge on a light card needs far less
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setSz({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {sz.w > 2 && sz.h > 2 && (
        <Svg width={sz.w} height={sz.h}>
          <Defs>
            <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colors.rim} stopOpacity={0.6 * k} />
              <Stop offset="0.35" stopColor={colors.rim} stopOpacity={0.07 * (scheme === 'light' ? 0.6 : 1)} />
              <Stop offset="0.7" stopColor={colors.rim} stopOpacity={0.05} />
              <Stop offset="1" stopColor={colors.rim} stopOpacity={0.34 * k} />
            </SvgGradient>
          </Defs>
          <Rect x={0.75} y={0.75} width={sz.w - 1.5} height={sz.h - 1.5} rx={r} ry={r} fill="none" stroke={`url(#${id})`} strokeWidth={1.5} />
        </Svg>
      )}
    </View>
  );
}

export function Glass({ variant = 'frost', radius: baseRadius = R.lg, tint, style, contentStyle, children, interactive = false, intensity = 1, kind = 'other', preview }: Props) {
  const theme = useTheme();
  // a live refraction shader on every card makes scrolling stutter, so cards use plain glass unless asked
  const level = useStore((s) => s.glass);
  const global = useStore((s) => s.surface);
  const own = useStore((s) => s.overrides[kind]);
  const sf = preview ?? resolveSurface(global, own);
  const radius = baseRadius >= 999 ? baseRadius : Math.round(baseRadius * CORNERS[sf.corners]); // pills stay pills
  const color = tint === 'accent' ? theme.accentFill : tint;
  const base: ViewStyle = { borderRadius: radius, overflow: 'hidden', boxShadow: SHADOW[sf.shadow] };
  const paint = sf.color ?? mix(theme.base, '#FFFFFF', 0.07);
  // A tint marks a selection or a special surface, so it keeps the original rendering and stays visible.
  const look = color ? 'auto' : sf.style;
  const fill = (backgroundColor: string) => <View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor }]} />;
  const glass = look === 'glass'
    ? level !== 'off' || !!preview
    : look === 'auto' && variant !== 'flat' && (level === 'all' || (variant === 'liquid' && (level === 'cards' || (level === 'bar' && kind === 'nav'))));
  let inner: React.ReactNode = null;
  if (glass) {
    // The native shader bends light along its own corner radius, so it needs the radius too, not only the clipping parent.
    inner = (
      <LiquidGlassView
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        glassType={look === 'glass' && sf.blur === 'strong' ? 'regular' : 'clear'}
        glassTintColor={color ?? (sf.color ? rgba(sf.color, 0.3) : variant === 'liquid' ? theme.glass : theme.glassDeep)}
        glassOpacity={intensity * (look === 'glass' ? GLASS[sf.strength] : 1)}
        isInteractive={interactive}
        reducedTransparencyFallbackColor={theme.base}
      />
    );
  } else if (look === 'auto' || look === 'glass') inner = fill(color ?? (sf.color ? rgba(sf.color, 0.45) : variant === 'flat' ? theme.glassFlat : theme.glassDeep));
  else if (look === 'solid') inner = fill(paint);
  else if (look === 'opaque') inner = fill(rgba(paint, 0.92));
  else if (look === 'translucent') inner = fill(rgba(paint, STRENGTH[sf.strength]));
  else if (sf.color) inner = fill(rgba(sf.color, 0.18)); // minimal
  const rim = sf.border === 'auto' && look !== 'minimal' && look !== 'solid';
  const stroke = sf.border === 'thin' ? 1 : sf.border === 'thick' ? 2.5 : 0;
  return (
    <View style={[base, style]}>
      {inner}
      {rim ? <Rim radius={radius} strength={variant === 'flat' ? 0.7 : 1} /> : null}
      {stroke ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: stroke, borderColor: line(0.2) }]} /> : null}
      {sf.contrast === 'high' ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: scheme === 'light' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.38)' }]} /> : null}
      <View style={spaced(contentStyle, SPACE[sf.padding])}>{children}</View>
    </View>
  );
}
