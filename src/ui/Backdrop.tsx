import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useCovered } from './cover';
import { Easing, Image, Animated as RNAnimated, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { AnimStyle, SPEEDS, VIVID, useTheme } from '@/theme/theme';
import { useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';

type Motion = 'drift' | 'orbit' | 'pulse' | 'sway' | 'none';

/*
 * Everything that moves here uses the core native driver on small, ready-made pictures. The phone only
 * slides and scales them: no JavaScript runs per frame, nothing is redrawn and no layout is recalculated.
 */
function useLoop(duration: number, on = true) {
  const t = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    if (!on) return;
    const a = RNAnimated.loop(RNAnimated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false }));
    a.start();
    return () => a.stop();
  }, [t, duration, on]);
  return t;
}

/** Samples a curve over one loop, because the native driver only understands straight segments. */
function curve<T extends number | string>(t: RNAnimated.Value, f: (p: number) => T) {
  const inputRange = Array.from({ length: 33 }, (_, i) => i / 32);
  return t.interpolate({ inputRange, outputRange: inputRange.map(f) as number[] });
}

const GLOW = require('../../assets/glow.png');

/** One soft light: a tiny glow picture stretched large. `motion` picks how it moves. */
function Orb({ color, w, h, x, y, dx, dy, duration, opacity, motion, phase = 0, rotate = 0 }: {
  color: string; w: number; h: number; x: number; y: number; dx: number; dy: number; duration: number; opacity: number; id: string; motion: Motion; phase?: number; rotate?: number;
}) {
  const t = useLoop(duration, motion !== 'none');
  const style = useMemo(() => {
    const angle = (p: number) => (p + phase) * Math.PI * 2;
    const wave = (p: number) => (1 - Math.cos(angle(p))) / 2; // 0 -> 1 -> 0, seamless
    const turn = `${rotate}deg`;
    if (motion === 'orbit') return { opacity, transform: [{ translateX: curve(t, (p) => dx * Math.cos(angle(p))) }, { translateY: curve(t, (p) => dy * Math.sin(angle(p))) }, { rotate: turn }] };
    if (motion === 'pulse') return { opacity: curve(t, (p) => opacity * (0.45 + 0.55 * wave(p))), transform: [{ rotate: turn }, { scale: curve(t, (p) => 0.7 + 0.6 * wave(p)) }] };
    if (motion === 'sway') return { opacity: curve(t, (p) => opacity * (0.6 + 0.4 * wave(p))), transform: [{ translateX: curve(t, (p) => dx * Math.sin(angle(p))) }, { translateY: curve(t, (p) => dy * wave(p)) }, { rotate: curve(t, (p) => `${rotate + 9 * Math.sin(angle(p))}deg`) }, { scale: curve(t, (p) => 1 + 0.18 * wave(p)) }] };
    if (motion === 'none') return { opacity, transform: [{ rotate: turn }] };
    return { opacity, transform: [{ translateX: curve(t, (p) => dx * wave(p)) }, { translateY: curve(t, (p) => dy * wave(p)) }, { rotate: turn }, { scale: curve(t, (p) => 1 + 0.14 * wave(p)) }] };
  }, [t, motion, phase, rotate, opacity, dx, dy]);
  return (
    <RNAnimated.View pointerEvents="none" style={[{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h }, style]}>
      <Image source={GLOW} tintColor={color} resizeMode="stretch" fadeDuration={0} style={{ width: '100%', height: '100%' }} />
    </RNAnimated.View>
  );
}

/** A sine band twice the screen width that slides by exactly one screen, so the loop has no seam. */
function Wave({ color, w, h, level, amp, cycles, shift, duration, opacity, id, reverse }: {
  color: string; w: number; h: number; level: number; amp: number; cycles: number; shift: number; duration: number; opacity: number; id: string; reverse?: boolean;
}) {
  const t = useLoop(duration);
  // only the part from the crest downwards is drawn, to keep the picture small
  const top = level - amp;
  const tall = h - top;
  const d = useMemo(() => {
    let p = '';
    for (let x = 0; x <= w * 2 + 12; x += 12) {
      const y = amp + amp * Math.sin((x / w) * Math.PI * 2 * cycles + shift);
      p += `${p ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return `${p}L${w * 2 + 12} ${tall} L0 ${tall} Z`;
  }, [w, tall, amp, cycles, shift]);
  const translateX = t.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-w, 0] : [0, -w] });
  return (
    <RNAnimated.View pointerEvents="none" renderToHardwareTextureAndroid style={{ position: 'absolute', left: 0, top, width: w * 2 + 12, height: tall, transform: [{ translateX }] }}>
      <Svg width={w * 2 + 12} height={tall}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2={String(tall)} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color} stopOpacity={String(opacity)} />
            <Stop offset="1" stopColor={color} stopOpacity="0.04" />
          </LinearGradient>
        </Defs>
        <Path d={d} fill={`url(#${id})`} />
      </Svg>
    </RNAnimated.View>
  );
}

const SNOW_FAR = require('../../assets/snow-far.png');
const SNOW_NEAR = require('../../assets/snow-near.png');

/** The same sheet of flakes twice, one above the other, falling by exactly one screen. */
function Snow({ w, h, source, duration, opacity }: { w: number; h: number; source: number; duration: number; opacity: number }) {
  const t = useLoop(duration);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [-h, 0] });
  const translateX = useMemo(() => curve(t, (p) => 10 * Math.sin(p * Math.PI * 4)), [t]);
  return (
    <RNAnimated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h * 2, opacity, transform: [{ translateY }, { translateX }] }}>
      <Image source={source} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />
      <Image source={source} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />
    </RNAnimated.View>
  );
}

const SLEIGH = require('../../assets/sleigh.png');

/** Santa's sleigh crosses the sky, waits out of sight, and comes round again. */
function Sleigh({ w, h }: { w: number; h: number }) {
  const width = w * 0.62;
  const t = useLoop(13500);
  const transform = useMemo(() => {
    const go = (p: number) => Math.min(1, p / 0.815); // the rest of the loop is the pause off screen
    return [
      { translateX: curve(t, (p) => -width + (w + width) * go(p)) },
      { translateY: curve(t, (p) => -h * 0.04 * go(p) + 7 * Math.sin(go(p) * Math.PI * 8)) },
      { rotateZ: '-4deg' },
    ];
  }, [t, w, h, width]);
  return (
    <RNAnimated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: h * 0.12, width, height: width * (170 / 640), transform }}>
      <Image source={SLEIGH} style={{ width: '100%', height: '100%' }} />
    </RNAnimated.View>
  );
}

const SHEETS = {
  starsA: require('../../assets/stars-a.png'),
  starsB: require('../../assets/stars-b.png'),
  bokehA: require('../../assets/bokeh-a.png'),
  bokehB: require('../../assets/bokeh-b.png'),
  confettiA: require('../../assets/confetti-a.png'),
  confettiB: require('../../assets/confetti-b.png'),
  rainFar: require('../../assets/rain-far.png'),
  rainNear: require('../../assets/rain-near.png'),
  embersFar: require('../../assets/embers-far.png'),
  embersNear: require('../../assets/embers-near.png'),
  hex: require('../../assets/hex.png'),
};
const METEOR = require('../../assets/meteor.png');
const BURST = require('../../assets/burst.png');

/** A streak that crosses part of the sky, then stays dark until its next turn. */
function Meteor({ w, h, x, y, size, color, duration, phase }: { w: number; h: number; x: number; y: number; size: number; color: string; duration: number; phase: number }) {
  const t = useLoop(duration);
  const style = useMemo(() => {
    const q = (p: number) => Math.min(1, ((p + phase) % 1) / 0.3);
    return {
      opacity: curve(t, (p) => (q(p) >= 1 ? 0 : Math.sin(q(p) * Math.PI))),
      transform: [{ translateX: curve(t, (p) => w * 0.55 * q(p)) }, { translateY: curve(t, (p) => w * 0.55 * q(p)) }],
    };
  }, [t, w, phase]);
  return (
    <RNAnimated.View pointerEvents="none" style={[{ position: 'absolute', left: x * w, top: y * h, width: size, height: size }, style]}>
      <Image source={METEOR} tintColor={color} fadeDuration={0} style={{ width: size, height: size }} />
    </RNAnimated.View>
  );
}

/** A firework that opens, hangs and fades, then waits for the next one. */
function Firework({ w, h, x, y, size, color, duration, phase }: { w: number; h: number; x: number; y: number; size: number; color: string; duration: number; phase: number }) {
  const t = useLoop(duration);
  const style = useMemo(() => {
    const q = (p: number) => Math.min(1, ((p + phase) % 1) / 0.45);
    return {
      opacity: curve(t, (p) => (q(p) >= 1 ? 0 : Math.min(1, q(p) * 8) * (1 - q(p)))),
      transform: [{ scale: curve(t, (p) => 0.1 + 0.9 * (1 - (1 - q(p)) ** 3)) }, { translateY: curve(t, (p) => 30 * q(p) ** 2) }],
    };
  }, [t, phase]);
  return (
    <RNAnimated.View pointerEvents="none" style={[{ position: 'absolute', left: x * w - size / 2, top: y * h - size / 2, width: size, height: size }, style]}>
      <Image source={BURST} tintColor={color} fadeDuration={0} style={{ width: size, height: size }} />
    </RNAnimated.View>
  );
}

/** A striped sun over a floor of lines that run towards you. */
function Horizon({ w, h, color, line: ink, duration }: { w: number; h: number; color: string; line: string; duration: number }) {
  const t = useLoop(duration, duration > 0);
  const top = h * 0.62;
  const tall = h - top;
  const gap = 46;
  return (
    <>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFD54A" stopOpacity="0.8" />
            <Stop offset="1" stopColor={color} stopOpacity="0.6" />
          </LinearGradient>
        </Defs>
        <Circle cx={w / 2} cy={top} r={w * 0.3} fill="url(#sun)" />
        <Rect x={0} y={top} width={w} height={tall} fill="#000000" opacity={0.45} />
        {Array.from({ length: 11 }, (_, i) => <Path key={i} d={`M${w / 2 + (i - 5) * w * 0.04} ${top} L${w / 2 + (i - 5) * w * 0.34} ${h}`} stroke={ink} strokeWidth={1.2} strokeOpacity={0.45} />)}
        <Path d={`M0 ${top} H${w}`} stroke={ink} strokeWidth={2} strokeOpacity={0.8} />
      </Svg>
      <View style={{ position: 'absolute', left: 0, top, width: w, height: tall, overflow: 'hidden' }}>
        <RNAnimated.View style={{ transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, gap] }) }] }}>
          {Array.from({ length: Math.ceil(tall / gap) + 1 }, (_, i) => <View key={i} style={{ position: 'absolute', top: i * gap - gap / 2, width: w, height: 1.4, backgroundColor: ink, opacity: 0.4 }} />)}
        </RNAnimated.View>
      </View>
    </>
  );
}

/** A tinted sheet of particles that travels exactly one screen and repeats: `up` rises, otherwise it falls. */
function Drift({ w, h, source, color, duration, opacity, up, sway = 10 }: { w: number; h: number; source: number; color: string; duration: number; opacity: number; up?: boolean; sway?: number }) {
  const t = useLoop(duration);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: up ? [0, -h] : [-h, 0] });
  const translateX = useMemo(() => curve(t, (p) => sway * Math.sin(p * Math.PI * 4)), [t, sway]);
  const picture = <Image source={source} tintColor={color} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />;
  return (
    <RNAnimated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h * 2, opacity, transform: [{ translateY }, { translateX }] }}>
      {picture}
      {picture}
    </RNAnimated.View>
  );
}

function Twinkle({ w, h, source, color, duration, phase }: { w: number; h: number; source: number; color: string; duration: number; phase: number }) {
  const t = useLoop(duration);
  const opacity = useMemo(() => curve(t, (p) => 0.3 + 0.7 * (1 - Math.cos((p + phase) * Math.PI * 2)) / 2), [t, phase]);
  return (
    <RNAnimated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, opacity }}>
      <Image source={source} tintColor={color} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />
    </RNAnimated.View>
  );
}

/** A circle that grows out from the middle and fades away. */
function Ring({ w, h, color, duration, phase, opacity }: { w: number; h: number; color: string; duration: number; phase: number; opacity: number }) {
  const t = useLoop(duration);
  const size = w * 1.7;
  const style = useMemo(() => ({
    opacity: curve(t, (p) => { const q = (p + phase) % 1; return opacity * Math.sin(q * Math.PI); }),
    // the jump from full size back to the start happens while the ring is invisible
    transform: [{ scale: curve(t, (p) => 0.08 + 0.92 * ((p + phase) % 1)) }],
  }), [t, phase, opacity]);
  return <RNAnimated.View pointerEvents="none" style={[{ position: 'absolute', left: (w - size) / 2, top: h * 0.3 - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color }, style]} />;
}

/** Pitch markings, drawn once and left still; only the lights above them move. */
const PitchLines = memo(function PitchLines({ w, h, color }: { w: number; h: number; color: string }) {
  const m = 18;
  const bw = w * 0.56;
  const sw = w * 0.28;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute' }}>
      {Array.from({ length: 10 }, (_, i) => (i % 2 ? null : <Rect key={i} x={0} y={(h / 10) * i} width={w} height={h / 10} fill={color} opacity={0.07} />))}
      <Rect x={m} y={m} width={w - 2 * m} height={h - 2 * m} stroke={color} strokeWidth={1.5} strokeOpacity={0.32} fill="none" />
      <Path d={`M${m} ${h / 2} L${w - m} ${h / 2}`} stroke={color} strokeWidth={1.5} strokeOpacity={0.32} />
      <Circle cx={w / 2} cy={h / 2} r={w * 0.19} stroke={color} strokeWidth={1.5} strokeOpacity={0.32} fill="none" />
      {[m, h - m - h * 0.14].map((y) => <Rect key={y} x={(w - bw) / 2} y={y} width={bw} height={h * 0.14} stroke={color} strokeWidth={1.5} strokeOpacity={0.32} fill="none" />)}
      {[m, h - m - h * 0.055].map((y) => <Rect key={y} x={(w - sw) / 2} y={y} width={sw} height={h * 0.055} stroke={color} strokeWidth={1.5} strokeOpacity={0.32} fill="none" />)}
    </Svg>
  );
});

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
        <Snow w={w} h={h} source={SNOW_FAR} duration={d(22000)} opacity={0.55} />
        <Snow w={w} h={h} source={SNOW_NEAR} duration={d(14000)} opacity={0.8} />
        {anim === 'santa' ? <Sleigh w={w} h={h} /> : null}
      </>
    );
  }
  if (anim === 'floodlights') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 0.55} h={h * 1.2} x={w * 0.14} y={h * 0.3} dx={w * 0.14} dy={0} duration={d(9000)} opacity={o(0.95)} motion="sway" rotate={-28} />
        <Orb id={`${id}b`} color={c2} w={w * 0.55} h={h * 1.2} x={w * 0.86} y={h * 0.3} dx={-w * 0.14} dy={0} duration={d(11000)} opacity={o(0.95)} motion="sway" phase={0.4} rotate={28} />
        <Orb id={`${id}c`} color={c4} w={w * 0.75} h={w * 0.75} x={w * 0.02} y={0} dx={0} dy={0} duration={d(5000)} opacity={o(0.8)} motion="pulse" />
        <Orb id={`${id}d`} color={c4} w={w * 0.75} h={w * 0.75} x={w * 0.98} y={0} dx={0} dy={0} duration={d(5600)} opacity={o(0.8)} motion="pulse" phase={0.5} />
        <Orb id={`${id}e`} color={c3} w={w * 1.7} h={w} x={w * 0.5} y={h} dx={0} dy={0} duration={d(9000)} opacity={o(0.7)} motion="none" />
      </>
    );
  }
  if (anim === 'pitch') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.5} h={w * 1.5} x={w * 0.2} y={h * 0.2} dx={w * 0.5} dy={h * 0.12} duration={d(17000)} opacity={o(0.8)} motion="drift" />
        <Orb id={`${id}b`} color={c2} w={w * 1.5} h={w * 1.5} x={w * 0.8} y={h * 0.82} dx={-w * 0.5} dy={-h * 0.12} duration={d(21000)} opacity={o(0.75)} motion="drift" />
        <PitchLines w={w} h={h} color={c4} />
      </>
    );
  }
  if (anim === 'stars' || anim === 'bokeh' || anim === 'confetti' || anim === 'rings') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.6} h={w * 1.6} x={w * 0.1} y={h * 0.1} dx={0} dy={0} duration={d(9000)} opacity={o(anim === 'stars' ? 0.6 : 0.8)} motion="none" />
        <Orb id={`${id}b`} color={c2} w={w * 1.5} h={w * 1.5} x={w} y={h * 0.62} dx={0} dy={0} duration={d(9000)} opacity={o(anim === 'stars' ? 0.45 : 0.7)} motion="none" />
        {anim === 'stars' ? (
          <>
            <Twinkle w={w} h={h} source={SHEETS.starsA} color="#FFFFFF" duration={d(5200)} phase={0} />
            <Twinkle w={w} h={h} source={SHEETS.starsB} color={c4} duration={d(3800)} phase={0.5} />
          </>
        ) : anim === 'bokeh' ? (
          <>
            <Drift up w={w} h={h} source={SHEETS.bokehB} color={c2} duration={d(34000)} opacity={o(0.9)} sway={18} />
            <Drift up w={w} h={h} source={SHEETS.bokehA} color={c4} duration={d(22000)} opacity={o(0.8)} sway={14} />
          </>
        ) : anim === 'confetti' ? (
          <>
            <Drift w={w} h={h} source={SHEETS.confettiB} color={c2} duration={d(19000)} opacity={o(0.6)} sway={22} />
            <Drift w={w} h={h} source={SHEETS.confettiA} color={c4} duration={d(12000)} opacity={o(0.8)} sway={16} />
          </>
        ) : (
          [0, 0.25, 0.5, 0.75].map((phase, i) => <Ring key={phase} w={w} h={h} color={i % 2 ? c2 : c4} duration={d(12000)} phase={phase} opacity={o(0.55)} />)
        )}
      </>
    );
  }
  if (anim === 'rain' || anim === 'embers' || anim === 'meteors' || anim === 'fireworks' || anim === 'hexagons' || anim === 'sunset') {
    return (
      <>
        <Orb id={`${id}a`} color={c1} w={w * 1.6} h={w * 1.6} x={w * 0.15} y={h * 0.1} dx={0} dy={0} duration={d(9000)} opacity={o(anim === 'fireworks' || anim === 'meteors' ? 0.45 : 0.75)} motion="none" />
        <Orb id={`${id}b`} color={c2} w={w * 1.5} h={w * 1.5} x={w} y={h * 0.58} dx={0} dy={0} duration={d(9000)} opacity={o(anim === 'fireworks' || anim === 'meteors' ? 0.35 : 0.65)} motion="none" />
        {anim === 'rain' ? (
          <>
            <Drift w={w} h={h} source={SHEETS.rainFar} color="#CFE0FF" duration={d(1900)} opacity={0.4} sway={0} />
            <Drift w={w} h={h} source={SHEETS.rainNear} color="#FFFFFF" duration={d(1100)} opacity={0.45} sway={0} />
          </>
        ) : anim === 'embers' ? (
          <>
            <Orb id={`${id}c`} color="#FF5A1F" w={w * 1.6} h={w} x={w * 0.5} y={h} dx={0} dy={0} duration={d(2600)} opacity={o(0.8)} motion="pulse" />
            <Drift up w={w} h={h} source={SHEETS.embersFar} color="#FFB347" duration={d(16000)} opacity={o(0.75)} sway={20} />
            <Drift up w={w} h={h} source={SHEETS.embersNear} color="#FF6A3D" duration={d(9000)} opacity={o(0.85)} sway={28} />
          </>
        ) : anim === 'meteors' ? (
          <>
            <Twinkle w={w} h={h} source={SHEETS.starsA} color="#FFFFFF" duration={d(5200)} phase={0} />
            {([[0.05, 0.05, 150, 0], [0.4, 0.18, 110, 0.37], [-0.1, 0.45, 130, 0.68], [0.3, 0.62, 90, 0.2]] as const).map(([x, y, size, phase], i) => (
              <Meteor key={i} w={w} h={h} x={x} y={y} size={size} color={i % 2 ? c4 : '#FFFFFF'} duration={d(6500 + i * 900)} phase={phase} />
            ))}
          </>
        ) : anim === 'fireworks' ? (
          ([[0.26, 0.2, 0.62, 0], [0.74, 0.33, 0.5, 0.3], [0.46, 0.56, 0.7, 0.55], [0.8, 0.76, 0.46, 0.8], [0.2, 0.72, 0.4, 0.14]] as const).map(([x, y, size, phase], i) => (
            <Firework key={i} w={w} h={h} x={x} y={y} size={w * size} color={[c4, c2, '#FFD54A', c1, '#FFFFFF'][i]} duration={d(4200 + i * 500)} phase={phase} />
          ))
        ) : anim === 'sunset' ? (
          <Horizon w={w} h={h} color={c1} line={c4} duration={d(1400)} />
        ) : (
          <>
            <Image source={SHEETS.hex} tintColor={c4} resizeMode="stretch" fadeDuration={0} style={{ position: 'absolute', width: w, height: h, opacity: 0.45 }} />
            <Orb id={`${id}c`} color={c4} w={w * 1.1} h={w * 1.1} x={w * 0.5} y={h * 0.45} dx={w * 0.45} dy={h * 0.35} duration={d(13000)} opacity={o(0.6)} motion="orbit" />
          </>
        )}
      </>
    );
  }
  if (anim === 'lava') {
    return (
      <>
        {([[c1, 0.2, 0.85, 0.9, 0], [c2, 0.8, 0.7, 0.75, 0.3], [c3, 0.35, 0.45, 0.6, 0.6], [c4, 0.75, 0.25, 0.55, 0.15], [c1, 0.15, 0.15, 0.5, 0.75]] as const).map(([color, x, y, size, phase], i) => (
          <Orb key={i} id={`${id}${i}`} color={color} w={w * size} h={w * size * 1.25} x={w * x} y={h * y} dx={w * (i % 2 ? -0.12 : 0.12)} dy={h * (i % 2 ? 0.26 : -0.26)} duration={d(14000 + i * 2300)} opacity={o(0.95)} motion="sway" phase={phase} />
        ))}
      </>
    );
  }
  if (anim === 'beams') {
    return (
      <>
        {([[c1, 0.1, -36, 0], [c2, 0.36, -14, 0.25], [c3, 0.64, 14, 0.5], [c4, 0.9, 36, 0.75]] as const).map(([color, x, turn, phase], i) => (
          <Orb key={i} id={`${id}${i}`} color={color} w={w * 0.3} h={h * 1.5} x={w * x} y={h * 0.28} dx={w * 0.28} dy={0} duration={d(5200 + i * 700)} opacity={o(0.9)} motion="sway" phase={phase} rotate={turn} />
        ))}
        <Orb id={`${id}f`} color={c2} w={w * 1.8} h={w} x={w * 0.5} y={h} dx={0} dy={0} duration={d(2400)} opacity={o(0.6)} motion="pulse" />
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

const STILL_SHEET: Partial<Record<AnimStyle, number>> = { stars: SHEETS.starsA, bokeh: SHEETS.bokehA, confetti: SHEETS.confettiA, rain: SHEETS.rainNear, embers: SHEETS.embersNear, meteors: SHEETS.starsB, hexagons: SHEETS.hex };

/** The same look frozen, drawn as one screen-sized picture, for the Still setting and reduced motion. */
export const StillScene = memo(function StillScene({ look, w, h }: { look: Look; w: number; h: number }) {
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
      {anim === 'pitch' ? <PitchLines w={w} h={h} color={c4} /> : null}
      {anim === 'sunset' ? <Horizon w={w} h={h} color={c1} line={c4} duration={0} /> : null}
      {anim === 'fireworks' ? <Image source={BURST} tintColor={c4} fadeDuration={0} style={{ position: 'absolute', left: w * 0.1, top: h * 0.1, width: w * 0.6, height: w * 0.6 }} /> : null}
      {STILL_SHEET[anim] ? <Image source={STILL_SHEET[anim]} tintColor={c4} resizeMode="stretch" fadeDuration={0} style={{ position: 'absolute', width: w, height: h, opacity: 0.6 }} /> : null}
      {anim === 'santa' ? <Image source={SLEIGH} style={{ position: 'absolute', top: h * 0.12, right: w * 0.04, width: w * 0.5, height: w * 0.5 * (170 / 640) }} /> : null}
    </>
  );
});

/** A small picture of a look. It takes plain values so that it is drawn once, not again on every tap. */
export const Thumb = memo(function Thumb({ anim, c1, c2, c3, c4, base, w, h }: { anim: AnimStyle; c1: string; c2: string; c3: string; c4: string; base: string; w: number; h: number }) {
  return <StillScene look={{ key: anim, anim: anim === 'still' ? 'drift' : anim, colors: [c1, c2, c3, c4], base, k: 0.9, speed: 1 }} w={w} h={h} />;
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
  const { reduced } = useMotion();
  const covered = useCovered();
  const anim: AnimStyle = reduced ? 'still' : picked;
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

  if (covered) return <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.base }]} pointerEvents="none" />;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.base, overflow: 'hidden' }]} pointerEvents="none">
      {looks.map((l, i) => (
        <Layer key={l.n} look={l} w={w} h={h} fade={i > 0} onShown={() => setLooks((prev) => { const at = prev.findIndex((p) => p.n === l.n); return at > 0 ? prev.slice(at) : prev; })} />
      ))}
    </View>
  );
}
