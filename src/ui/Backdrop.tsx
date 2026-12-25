import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Animated as RNAnimated, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming, withDelay, withSequence } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AnimStyle, SPEEDS, VIVID, useTheme } from '@/theme/theme';
import { useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';

type Motion = 'drift' | 'orbit' | 'pulse' | 'sway' | 'none';

/** One soft light. `motion` picks how it moves; a single looping value drives all of them. */
function Orb({ color, w, h, x, y, dx, dy, duration, opacity, id, motion, phase = 0, rotate = 0 }: {
  color: string; w: number; h: number; x: number; y: number; dx: number; dy: number; duration: number; opacity: number; id: string; motion: Motion; phase?: number; rotate?: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    if (motion !== 'none') t.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [duration, motion, t]);
  const style = useAnimatedStyle(() => {
    const a = (t.value + phase) * Math.PI * 2;
    const wave = (1 - Math.cos(a)) / 2; // 0 -> 1 -> 0, seamless
    if (motion === 'orbit') return { transform: [{ translateX: dx * Math.cos(a) }, { translateY: dy * Math.sin(a) }, { rotate: `${rotate}deg` }, { scale: 1 }], opacity };
    if (motion === 'pulse') return { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: `${rotate}deg` }, { scale: 0.7 + 0.6 * wave }], opacity: opacity * (0.45 + 0.55 * wave) };
    if (motion === 'sway') return { transform: [{ translateX: dx * Math.sin(a) }, { translateY: dy * wave }, { rotate: `${rotate + 9 * Math.sin(a)}deg` }, { scale: 1 + 0.18 * wave }], opacity: opacity * (0.6 + 0.4 * wave) };
    return { transform: [{ translateX: dx * wave }, { translateY: dy * wave }, { rotate: `${rotate}deg` }, { scale: 1 + 0.14 * wave }], opacity };
  });
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h }, style]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity="0.9" />
            <Stop offset="0.5" stopColor={color} stopOpacity="0.32" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={w} height={h} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** A sine band twice the screen width that slides by exactly one screen, so the loop has no seam. */
function Wave({ color, w, h, level, amp, cycles, shift, duration, opacity, id, reverse }: {
  color: string; w: number; h: number; level: number; amp: number; cycles: number; shift: number; duration: number; opacity: number; id: string; reverse?: boolean;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [duration, t]);
  const d = useMemo(() => {
    let p = '';
    for (let x = 0; x <= w * 2 + 12; x += 12) {
      const y = level + amp * Math.sin((x / w) * Math.PI * 2 * cycles + shift);
      p += `${p ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return `${p}L${w * 2 + 12} ${h} L0 ${h} Z`;
  }, [w, h, level, amp, cycles, shift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: reverse ? -w + w * t.value : -w * t.value }] }));
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0, width: w * 2 + 12, height: h }, style]}>
      <Svg width={w * 2 + 12} height={h}>
        <Defs>
          <LinearGradient id={id} x1="0" y1={String(level - amp)} x2="0" y2={String(h)} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color} stopOpacity={String(opacity)} />
            <Stop offset="1" stopColor={color} stopOpacity="0.04" />
          </LinearGradient>
        </Defs>
        <Path d={d} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** A sheet of flakes twice the screen height that falls by exactly one screen, so the loop has no seam. */
function Snow({ w, h, count, size, duration, opacity, seed }: { w: number; h: number; count: number; size: number; duration: number; opacity: number; seed: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [duration, t]);
  const flakes = useMemo(() => {
    // fixed pseudo-random positions, the same on every draw
    const at = (n: number) => { const v = Math.sin(n * 12.9898 + seed) * 43758.5453; return v - Math.floor(v); };
    return Array.from({ length: count }, (_, i) => ({ x: at(i * 3) * w, y: at(i * 3 + 1) * h, r: size * (0.5 + at(i * 3 + 2)) }));
  }, [w, h, count, size, seed]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -h + h * t.value }, { translateX: 10 * Math.sin(t.value * Math.PI * 4) }] }));
  return (
    <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h * 2 }, style]}>
      <Svg width={w} height={h * 2}>
        {[0, h].map((dy) => flakes.map((f, i) => <Circle key={`${dy}-${i}`} cx={f.x} cy={f.y + dy} r={f.r} fill="#FFFFFF" fillOpacity={opacity} />))}
      </Svg>
    </Animated.View>
  );
}

const SLEIGH = require('../../assets/sleigh.png');

/** Santa's sleigh crosses the sky, waits out of sight, and comes round again. */
function Sleigh({ w, h }: { w: number; h: number }) {
  const width = w * 0.62;
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withSequence(withTiming(1, { duration: 11000, easing: Easing.linear }), withDelay(2500, withTiming(0, { duration: 0 }))), -1, false);
    return () => cancelAnimation(t);
  }, [t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -width + (w + width) * t.value }, { translateY: -h * 0.04 * t.value + 7 * Math.sin(t.value * Math.PI * 8) }, { rotateZ: '-4deg' }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: h * 0.12, width, height: width * (170 / 640) }, style]}>
      <Image source={SLEIGH} style={{ width: '100%', height: '100%' }} />
    </Animated.View>
  );
}

export type Look = { key: string; anim: AnimStyle; colors: string[]; base: string; k: number; speed: number; art?: AnimStyle };

export function Scene({ look, w, h }: { look: Look; w: number; h: number }) {
  const { anim, colors: [c1, c2, c3, c4], k, speed } = look;
  const id = useRef(Math.random().toString(36).slice(2, 7)).current;
  const o = (v: number) => Math.min(1, v * k);
  const d = (ms: number) => ms * speed;

  if (anim === 'waves') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.6} h={w * 1.6} x={w * 0.2} y={h * 0.06} dx={0} dy={0} duration={d(9000)} opacity={o(0.8)} motion="none" />
        <Orb id={`${id}b`} color={c2} w={w * 1.4} h={w * 1.4} x={w * 0.95} y={h * 0.32} dx={0} dy={0} duration={d(9000)} opacity={o(0.6)} motion="none" />
        <Wave id={`${id}c`} color={c1} w={w} h={h} level={h * 0.5} amp={h * 0.045} cycles={1} shift={0} duration={d(15000)} opacity={o(0.34)} />
        <Wave id={`${id}d`} color={c2} w={w} h={h} level={h * 0.66} amp={h * 0.038} cycles={1} shift={2.2} duration={d(11000)} opacity={o(0.4)} reverse />
        <Wave id={`${id}e`} color={c3} w={w} h={h} level={h * 0.82} amp={h * 0.03} cycles={2} shift={4} duration={d(17000)} opacity={o(0.46)} />
      </>
    );
  }
  if (anim === 'snow' || anim === 'santa') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.6} h={w * 1.6} x={w * 0.1} y={h * 0.08} dx={0} dy={0} duration={d(9000)} opacity={o(0.85)} motion="none" />
        <Orb id={`${id}b`} color={c2} w={w * 1.5} h={w * 1.5} x={w} y={h * 0.55} dx={0} dy={0} duration={d(9000)} opacity={o(0.75)} motion="none" />
        <Orb id={`${id}c`} color="#D4A017" w={w} h={w} x={w * 0.2} y={h} dx={0} dy={0} duration={d(9000)} opacity={o(0.35)} motion="none" />
        <Snow w={w} h={h} count={45} size={1.6} duration={d(22000)} opacity={0.55} seed={1} />
        <Snow w={w} h={h} count={22} size={2.8} duration={d(14000)} opacity={0.8} seed={7} />
        {anim === 'santa' ? <Sleigh w={w} h={h} /> : null}
      </>
    );
  }
  if (anim === 'aurora') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 0.85} h={h * 1.05} x={w * 0.12} y={h * 0.3} dx={w * 0.18} dy={h * 0.04} duration={d(12000)} opacity={o(0.95)} motion="sway" rotate={18} />
        <Orb id={`${id}b`} color={c2} w={w * 0.7} h={h * 0.95} x={w * 0.62} y={h * 0.34} dx={-w * 0.22} dy={h * 0.05} duration={d(9500)} opacity={o(0.85)} motion="sway" phase={0.33} rotate={22} />
        <Orb id={`${id}c`} color={c3} w={w * 0.8} h={h * 0.9} x={w * 0.95} y={h * 0.55} dx={-w * 0.16} dy={h * 0.06} duration={d(14000)} opacity={o(0.7)} motion="sway" phase={0.66} rotate={14} />
        <Orb id={`${id}d`} color={c4} w={w * 1.5} h={w * 0.9} x={w * 0.4} y={h * 1.0} dx={w * 0.2} dy={0} duration={d(16000)} opacity={o(0.55)} motion="sway" phase={0.5} />
      </>
    );
  }
  if (anim === 'orbit') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.45} h={w * 1.45} x={w * 0.5} y={h * 0.3} dx={w * 0.42} dy={h * 0.2} duration={d(16000)} opacity={o(0.95)} motion="orbit" />
        <Orb id={`${id}b`} color={c2} w={w * 1.3} h={w * 1.3} x={w * 0.5} y={h * 0.5} dx={-w * 0.45} dy={-h * 0.26} duration={d(20000)} opacity={o(0.85)} motion="orbit" phase={0.25} />
        <Orb id={`${id}c`} color={c3} w={w * 1.2} h={w * 1.2} x={w * 0.5} y={h * 0.72} dx={w * 0.4} dy={h * 0.18} duration={d(13000)} opacity={o(0.75)} motion="orbit" phase={0.6} />
      </>
    );
  }
  const motion: Motion = anim === 'still' ? 'none' : anim === 'pulse' ? 'pulse' : 'drift';
  const pulse = anim === 'pulse';
  return (
    <>
      <Orb id={`${id}a`} color={c1} w={w * 1.6} h={w * 1.6} x={w * 0.1} y={h * 0.1} dx={w * 0.3} dy={h * 0.07} duration={d(pulse ? 6000 : 18000)} opacity={o(0.95)} motion={motion} />
      <Orb id={`${id}b`} color={c2} w={w * 1.5} h={w * 1.5} x={w * 1.0} y={h * 0.4} dx={-w * 0.35} dy={h * 0.1} duration={d(pulse ? 7500 : 22000)} opacity={o(0.85)} motion={motion} phase={pulse ? 0.4 : 0} />
      <Orb id={`${id}c`} color={c3} w={w * 1.3} h={w * 1.3} x={w * 0.15} y={h * 0.78} dx={w * 0.35} dy={-h * 0.08} duration={d(pulse ? 5200 : 26000)} opacity={o(0.8)} motion={motion} phase={pulse ? 0.7 : 0} />
      <Orb id={`${id}d`} color={c4} w={w} h={w} x={w * 0.85} y={h * 0.95} dx={-w * 0.3} dy={-h * 0.1} duration={d(pulse ? 8200 : 30000)} opacity={o(0.55)} motion={motion} phase={pulse ? 0.2 : 0} />
    </>
  );
}

/**
 * The same look frozen, drawn as one screen-sized picture. The moving version stacks several layers
 * larger than the screen and repaints them every frame, which is the heaviest thing the app can do.
 */
const StillScene = memo(function StillScene({ look, w, h }: { look: Look; w: number; h: number }) {
  const { anim, colors: [c1, c2, c3, c4], k } = look;
  const id = useRef(Math.random().toString(36).slice(2, 7)).current;
  const winter = anim === 'snow' || anim === 'santa';
  const lights = winter
    ? [{ c: c1, x: 0.1, y: 0.08, r: 0.8, o: 0.85 }, { c: c2, x: 1, y: 0.55, r: 0.75, o: 0.75 }, { c: '#D4A017', x: 0.2, y: 1, r: 0.5, o: 0.35 }]
    : [{ c: c1, x: 0.1, y: 0.1, r: 0.8, o: 0.95 }, { c: c2, x: 1, y: 0.4, r: 0.75, o: 0.85 }, { c: c3, x: 0.15, y: 0.78, r: 0.65, o: 0.8 }, { c: c4, x: 0.85, y: 0.95, r: 0.5, o: 0.55 }];
  const flakes = useMemo(() => {
    const at = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    return Array.from({ length: 60 }, (_, i) => ({ x: at(i * 3) * w, y: at(i * 3 + 1) * h, r: 1 + 2 * at(i * 3 + 2) }));
  }, [w, h]);
  return (
    <>
      <Svg width={w} height={h}>
        <Defs>
          {lights.map((l, i) => (
            <RadialGradient key={i} id={`${id}${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={l.c} stopOpacity="0.9" />
              <Stop offset="0.5" stopColor={l.c} stopOpacity="0.32" />
              <Stop offset="1" stopColor={l.c} stopOpacity="0" />
            </RadialGradient>
          ))}
        </Defs>
        {lights.map((l, i) => <Circle key={i} cx={l.x * w} cy={l.y * h} r={l.r * w} fill={`url(#${id}${i})`} opacity={Math.min(1, l.o * k)} />)}
        {winter ? flakes.map((f, i) => <Circle key={`f${i}`} cx={f.x} cy={f.y} r={f.r} fill="#FFFFFF" fillOpacity={0.6} />) : null}
      </Svg>
      {anim === 'santa' ? <Image source={SLEIGH} style={{ position: 'absolute', top: h * 0.12, right: w * 0.04, width: w * 0.5, height: w * 0.5 * (170 / 640) }} /> : null}
    </>
  );
});

/** A newly chosen look fades in over the previous one. */
function Layer({ look, w, h, fade, onShown }: { look: Look; w: number; h: number; fade: boolean; onShown: () => void }) {
  const v = useRef(new RNAnimated.Value(fade ? 0 : 1)).current;
  useEffect(() => {
    if (!fade) return;
    RNAnimated.timing(v, { toValue: 1, duration: 650, useNativeDriver: true }).start(({ finished }) => finished && onShown());
  }, []);
  return (
    <RNAnimated.View style={[StyleSheet.absoluteFill, { backgroundColor: look.base, opacity: v }]}>
      {look.anim === 'still' ? <StillScene look={{ ...look, anim: look.art ?? look.anim }} w={w} h={h} /> : <Scene look={look} w={w} h={h} />}
    </RNAnimated.View>
  );
}

/** Near-black base lit by the chosen colours. Colours, animation, speed and brightness are set in Profile. */
export function Backdrop() {
  const { width: w, height: h } = useWindowDimensions();
  const theme = useTheme();
  const picked = useStore((s) => s.anim);
  const { reduced, smooth } = useMotion();
  const anim: AnimStyle = reduced || smooth ? 'still' : picked;
  const vivid = useStore((s) => s.vividness);
  const speed = useStore((s) => s.speed);
  const look: Look = useMemo(
    () => ({ key: [anim, picked, theme.colors.join(), vivid, speed].join('|'), anim, art: picked, colors: theme.colors, base: theme.base, k: VIVID[vivid] * (theme.base.startsWith('#F') ? 0.34 : 1), speed: SPEEDS[speed] }),
    [anim, picked, theme, vivid, speed],
  );
  const seq = useRef(0);
  const [looks, setLooks] = useState<(Look & { n: number })[]>([{ ...look, n: 0 }]);
  useEffect(() => {
    setLooks((prev) => (prev[prev.length - 1].key === look.key ? prev : [...prev.slice(-1), { ...look, n: ++seq.current }]));
  }, [look]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.base, overflow: 'hidden' }]} pointerEvents="none">
      {looks.map((l, i) => (
        <Layer key={l.n} look={l} w={w} h={h} fade={i > 0} onShown={() => setLooks((prev) => { const at = prev.findIndex((p) => p.n === l.n); return at > 0 ? prev.slice(at) : prev; })} />
      ))}
    </View>
  );
}
