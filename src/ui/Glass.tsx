import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LiquidGlassView, isLiquidGlassAvailable } from '@sbaiahmed1/react-native-blur';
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
  plain?: boolean; // never run the live glass shader: for cards in long scrolling lists
  preview?: Surface; // Customize preview only: show these settings instead of the saved ones
};

const SNOW = require('../../assets/snowcap.png');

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

/**
 * Lit edge: brighter along the top. A plain border, because drawing an SVG gradient on every card
 * and chip made screens with many of them slow to build.
 */
export function Rim({ radius, strength = 1 }: { radius: number; strength?: number }) {
  const k = strength * (scheme === 'light' ? 0.3 : 1); // a dark edge on a light card needs far less
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: rgba(colors.rim, 0.11 * k), borderTopColor: rgba(colors.rim, 0.34 * k) }]}
    />
  );
}

export function Glass({ variant = 'frost', radius: baseRadius = R.lg, tint, style, contentStyle, children, interactive = false, intensity = 1, kind = 'other', preview, plain }: Props) {
  const theme = useTheme();
  // a live refraction shader on every card makes scrolling stutter, so cards use plain glass unless asked
  const level = useStore((s) => s.glass);
  const smooth = useStore((s) => s.smooth);
  const xmas = useStore((s) => !!s.beforeXmas);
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
  // the live shader re-renders on every scrolled frame, so Smooth mode never runs it (previews still do)
  const glass = plain || (smooth && !preview)
    ? false
    : look === 'glass'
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
  } else if (smooth && kind === 'nav' && !color && (look === 'auto' || look === 'glass')) inner = fill(rgba(mix(theme.base, '#FFFFFF', 0.1), 0.97)); // content scrolls under it
  else if (look === 'auto' || look === 'glass') inner = fill(color ?? (sf.color ? rgba(sf.color, 0.45) : variant === 'flat' ? theme.glassFlat : theme.glassDeep));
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
      {/* one shared picture, drawn behind the text so it can never cover it */}
      {xmas && variant !== 'flat' && kind !== 'nav' && baseRadius >= 18 && baseRadius < 999 ? (
        <Image source={SNOW} resizeMode="stretch" style={{ position: 'absolute', top: 0, left: 0, right: 0, width: '100%', height: 18 }} />
      ) : null}
      <View style={spaced(contentStyle, SPACE[sf.padding])}>{children}</View>
    </View>
  );
}
