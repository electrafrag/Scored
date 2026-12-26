import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

export type Shot = { id: number; points: number; side: 1 | -1 }; // points 0 is a miss

const H = 300;
const GOAL = { edge: 0.09, top: 40, line: 136 };
const SPOT = 262;

type At = { x: number; y: number; s: number };
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const bend = (a: number, c: number, b: number, p: number) => mix(mix(a, c, p), mix(c, b, p), p);

/**
 * Where the ball is at each moment of its flight, measured from the free-kick spot. The rarer the answer,
 * the cleaner the strike: rare ones curl over the wall into the corner, common ones scrape in.
 */
function flight(points: number, side: number, half: number): (p: number) => At {
  const at = (x: number, y: number, p: number, far = 0.55): At => ({ x, y: y - SPOT, s: mix(1, far, p) });
  if (points >= 75) {
    const endX = side * half * (points >= 100 ? 0.9 : 0.74);
    const endY = points >= 100 ? GOAL.top + 13 : GOAL.top + 28;
    return (p) => at(bend(0, side * half * 1.25, endX, p), bend(SPOT, -5, endY, p), p);
  }
  if (points >= 50) return (p) => at(bend(0, side * half * 0.9, side * half * 0.7, p), bend(SPOT, 55, 88, p), p);
  if (points >= 25) // clips the wall and loops in the other way
    return (p) => {
      if (p < 0.4) { const q = p / 0.4; return at(side * 34 * q, mix(SPOT, 164, q), q * 0.4); }
      const q = (p - 0.4) / 0.6;
      return at(bend(side * 34, side * 10, -side * half * 0.55, q), bend(164, 60, 116, q), 0.4 + 0.6 * q);
    };
  if (points > 0) // scuffed along the grass, bobbling, in off the post
    return (p) => {
      const x = p < 0.85 ? mix(0, side * half * 0.98, p / 0.85) : mix(side * half * 0.98, side * half * 0.8, (p - 0.85) / 0.15);
      return at(x, mix(SPOT, GOAL.line - 9, p) - Math.abs(Math.sin(p * Math.PI * 4)) * 22 * (1 - p), p);
    };
  return (p) => { // straight into the wall and back out
    if (p < 0.45) { const q = p / 0.45; return at(side * 30 * q, mix(SPOT, 168, q), q * 0.4); }
    const q = (p - 0.45) / 0.55;
    return at(mix(side * 30, -side * 55, q), mix(168, 248, q) - Math.sin(q * Math.PI) * 40, 0.4 - 0.4 * q);
  };
}

function Player({ shirt, size }: { shirt: string; size: number }) {
  return (
    <Svg width={size * 0.62} height={size} viewBox="0 0 31 50">
      <Circle cx={15.5} cy={7} r={6} fill="#D9A97F" />
      <Path d="M6 16 Q15.5 12 25 16 L23 31 H8 Z" fill={shirt} />
      <Path d="M7 17 L3 28 M24 17 L28 28" stroke={shirt} strokeWidth={4} strokeLinecap="round" />
      <Path d="M9 30 H22 L23 37 H17 L15.5 33 L14 37 H8 Z" fill="#11151F" />
      <Path d="M11 37 L10 48 M20 37 L21 48" stroke="#E9ECF5" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}

/** A free kick seen from behind the taker: run-up, strike, wall, keeper and net. Runs on the native driver. */
export function FreeKick({ width, shot, accent }: { width: number; shot: Shot | null; accent: string }) {
  const run = useRef(new Animated.Value(0)).current;
  const fly = useRef(new Animated.Value(0)).current;
  const end = useRef(new Animated.Value(0)).current;
  const points = shot?.points ?? 0;
  const side = shot?.side ?? 1;
  useEffect(() => {
    run.setValue(0);
    fly.setValue(0);
    end.setValue(0);
    if (!shot) return;
    const native = { useNativeDriver: true, isInteraction: false };
    const a = Animated.sequence([
      Animated.delay(200),
      Animated.timing(run, { toValue: 1, duration: 520, easing: Easing.in(Easing.quad), ...native }),
      Animated.timing(fly, { toValue: 1, duration: shot.points >= 75 ? 950 : shot.points >= 50 ? 750 : 1150, easing: shot.points >= 50 ? Easing.out(Easing.sin) : Easing.linear, ...native }),
      Animated.timing(end, { toValue: 1, duration: 800, ...native }),
    ]);
    a.start();
    return () => a.stop();
  }, [shot, run, fly, end]);

  const centre = width / 2;
  const half = width * (0.5 - GOAL.edge);
  const path = useMemo(() => {
    const f = shot ? flight(points, side, half) : () => ({ x: 0, y: 0, s: 1 });
    const inputRange = Array.from({ length: 41 }, (_, i) => i / 40);
    const samples = inputRange.map(f);
    const to = (key: keyof At) => fly.interpolate({ inputRange, outputRange: samples.map((v) => v[key]) });
    return { x: to('x'), y: to('y'), s: to('s') };
  }, [shot, points, side, half, fly]);

  const goal = !!shot && points > 0;
  const last = shot ? flight(points, side, half)(1) : { x: 0, y: 0, s: 1 };
  // a great strike leaves the keeper stranded; a poor one he reaches for, too late
  const dive = !shot ? 0 : points >= 75 ? side * half * 0.45 : points >= 50 ? -side * half * 0.4 : points >= 25 ? side * half * 0.35 : points > 0 ? side * half * 0.55 : 0;
  const lean = dive ? Math.sign(dive) * (points >= 50 ? 70 : 82) : 0;
  const keeperDrop = points > 0 && points < 25 ? 22 : 0; // falls over a scuffed shot
  const step = (v: Animated.Value, inputRange: number[], outputRange: number[]) => v.interpolate({ inputRange, outputRange });
  const left = width * GOAL.edge;
  const right = width - left;
  const wallX = centre + side * 30 - 46;

  return (
    <View style={{ width, height: H, borderRadius: 18, overflow: 'hidden' }}>
      <Svg width={width} height={H} style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={width} height={GOAL.line} fill="#0A1020" />
        {Array.from({ length: 90 }, (_, i) => <Circle key={i} cx={((i * 47) % 101) / 101 * width} cy={6 + ((i * 29) % 53)} r={1.6} fill={i % 7 === 0 ? accent : '#8A93B5'} fillOpacity={0.45} />)}
        <Rect x={0} y={GOAL.line} width={width} height={H - GOAL.line} fill="#155B31" />
        {[0, 1, 2].map((i) => <Rect key={i} x={0} y={GOAL.line + 20 + i * 52} width={width} height={26} fill="#1B6B3B" />)}
        <Line x1={0} y1={GOAL.line} x2={width} y2={GOAL.line} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} />
        <Ellipse cx={centre} cy={SPOT + 6} rx={15} ry={5} fill="#FFFFFF" fillOpacity={0.18} />
        {Array.from({ length: 17 }, (_, i) => left + ((right - left) * i) / 16).map((x) => <Line key={x} x1={x} y1={GOAL.top} x2={x} y2={GOAL.line} stroke="#FFFFFF" strokeOpacity={0.14} />)}
        {Array.from({ length: 8 }, (_, i) => GOAL.top + i * 12).map((y) => <Line key={y} x1={left} y1={y} x2={right} y2={y} stroke="#FFFFFF" strokeOpacity={0.14} />)}
        <Path d={`M${left} ${GOAL.line} V${GOAL.top} H${right} V${GOAL.line}`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
        <SvgText x={centre} y={24} fill="#FFFFFF" fillOpacity={0.35} fontSize={12} fontWeight="bold" textAnchor="middle">SCORED</SvgText>
      </Svg>

      {/* keeper */}
      <Animated.View style={{ position: 'absolute', left: centre - 20, top: GOAL.line - 62, transform: [{ translateX: step(fly, [0, 0.3, 1], [0, 0, dive]) }, { translateY: step(fly, [0, 0.3, 0.7, 1], [0, 0, points >= 50 ? -14 : 0, keeperDrop]) }, { rotate: fly.interpolate({ inputRange: [0, 0.3, 1], outputRange: ['0deg', '0deg', `${lean}deg`] }) }] }}>
        <Player shirt="#F2B705" size={64} />
      </Animated.View>

      {/* wall */}
      <Animated.View style={{ position: 'absolute', left: wallX, top: GOAL.line + 2, flexDirection: 'row', transform: [{ translateY: step(fly, [0, 0.15, 0.35, 0.6, 1], [0, 0, -13, 0, 0]) }] }}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 23 }}><Player shirt="#B4213A" size={52} /></View>)}
      </Animated.View>

      {/* net flash where it lands */}
      {goal ? (
        <Animated.View style={{ position: 'absolute', left: centre + last.x - 30, top: SPOT + last.y - 30, width: 60, height: 60, borderRadius: 30, borderWidth: points >= 100 ? 5 : 2, borderColor: points >= 100 ? '#FFD54A' : '#FFFFFF', opacity: step(end, [0, 0.1, 0.8, 1], [0, 0.95, 0, 0]), transform: [{ scale: step(end, [0, 0.8, 1], [0.3, points >= 100 ? 2.4 : 1.4, 1.4]) }] }} />
      ) : null}

      {/* ball */}
      <Animated.View style={{ position: 'absolute', left: centre - 13, top: SPOT - 13, width: 26, height: 26, transform: [{ translateX: path.x }, { translateY: path.y }, { scale: path.s }, { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${side * (points >= 50 ? 900 : 260)}deg`] }) }] }}>
        <Svg width={26} height={26}>
          <Circle cx={13} cy={13} r={12} fill="#FFFFFF" stroke="#20242E" strokeWidth={1.2} />
          <Path d="M13 8 L18 11 L16 17 H10 L8 11 Z M13 8 V2 M18 11 L23 9 M16 17 L20 22 M10 17 L6 22 M8 11 L3 9" fill="#20242E" stroke="#20242E" strokeWidth={1.2} />
        </Svg>
      </Animated.View>

      {/* taker: runs up, strikes, then celebrates a goal */}
      <Animated.View style={{ position: 'absolute', left: centre - 46, top: SPOT - 56, transform: [{ translateX: step(run, [0, 1], [-52, 8]) }, { translateY: Animated.add(step(run, [0, 0.25, 0.5, 0.75, 1], [22, 12, 14, 3, 2]), step(end, [0, 0.2, 0.4, 0.6, 0.8, 1], goal ? [0, -20, 0, -20, 0, 0] : [0, 4, 6, 6, 6, 6])) }, { rotate: run.interpolate({ inputRange: [0, 0.8, 1], outputRange: ['0deg', '-8deg', '16deg'] }) }] }}>
        <Player shirt={accent} size={78} />
      </Animated.View>

      {/* call */}
      {shot ? (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 196, alignItems: 'center', opacity: step(end, [0, 0.15, 1], [0, 1, 1]), transform: [{ scale: step(end, [0, 0.15, 0.3, 1], [0.5, 1.2, 1, 1]) }] }}>
          <Svg width={width} height={44}>
            <SvgText x={centre} y={33} fill={points >= 100 ? '#FFD54A' : '#FFFFFF'} stroke="#05070D" strokeWidth={0.8} fontSize={points >= 100 ? 32 : 26} fontWeight="bold" textAnchor="middle">
              {points >= 100 ? 'TOP BINS!' : points >= 75 ? 'WHAT A STRIKE!' : points >= 50 ? 'GOAL!' : points >= 25 ? 'DEFLECTED IN!' : points > 0 ? 'SCRAPPY GOAL!' : 'BLOCKED!'}
            </SvgText>
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}
