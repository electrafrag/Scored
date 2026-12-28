import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { font } from '@/theme/tokens';
import { LongShot } from './LongShot';

export type Shot = { id: number; points: number; side: 1 | -1 }; // points 0 is a miss

const ART = {
  stadium: require('../../assets/kick/stadium.png'),
  kicker: require('../../assets/kick/kicker.png'),
  strike: require('../../assets/kick/kicker-strike.png'),
  joy: require('../../assets/kick/kicker-joy.png'),
  wall: require('../../assets/kick/wall.png'),
  keeper: require('../../assets/kick/keeper.png'),
  dive: require('../../assets/kick/keeper-dive.png'),
  ball: require('../../assets/kick/ball.png'),
};

// everything is laid out on a 340 x 330 stage, the size the stadium picture is drawn at, then scaled to fit
const W = 340;
const H = 330;
const CENTRE = W / 2;
const SPOT = 292;
const HALF = 136; // half the goal mouth

type At = { x: number; y: number; s: number };
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const bend = (a: number, c: number, b: number, p: number) => mix(mix(a, c, p), mix(c, b, p), p);

/**
 * Where the ball is at each moment of its flight, measured from the free-kick spot. The rarer the answer,
 * the cleaner the strike: rare ones curl over the wall into the corner, common ones scrape in.
 */
function flight(points: number, side: number): (p: number) => At {
  const at = (x: number, y: number, p: number, far = 0.55): At => ({ x, y: y - SPOT, s: mix(1, far, p) });
  if (points >= 70) {
    const endX = side * HALF * (points >= 90 ? 0.87 : 0.72);
    const endY = points >= 90 ? 68 : 86;
    return (p) => at(bend(0, side * HALF * 1.2, endX, p), bend(SPOT, 12, endY, p), p);
  }
  if (points >= 45) return (p) => at(bend(0, side * HALF * 0.95, side * HALF * 0.68, p), bend(SPOT, 70, 112, p), p);
  if (points >= 22) // clips the wall and loops in the other way
    return (p) => {
      if (p < 0.4) { const q = p / 0.4; return at(side * 48 * q, mix(SPOT, 178, q), q * 0.4); }
      const q = (p - 0.4) / 0.6;
      return at(bend(side * 48, side * 14, -side * HALF * 0.55, q), bend(178, 66, 128, q), 0.4 + 0.6 * q);
    };
  if (points > 0) // scuffed along the grass, bobbling, in off the post
    return (p) => {
      const x = p < 0.85 ? mix(0, side * HALF * 0.96, p / 0.85) : mix(side * HALF * 0.96, side * HALF * 0.8, (p - 0.85) / 0.15);
      return at(x, mix(SPOT, 142, p) - Math.abs(Math.sin(p * Math.PI * 4)) * 26 * (1 - p), p);
    };
  return (p) => { // straight into the wall and back out
    if (p < 0.45) { const q = p / 0.45; return at(side * 50 * q, mix(SPOT, 180, q), q * 0.4); }
    const q = (p - 0.45) / 0.55;
    return at(mix(side * 50, -side * 70, q), mix(180, 286, q) - Math.sin(q * Math.PI) * 46, 0.4 - 0.4 * q);
  };
}

const call = (points: number) =>
  points >= 90 ? 'TOP BINS!' : points >= 70 ? 'WHAT A STRIKE!' : points >= 45 ? 'GOAL!' : points >= 22 ? 'DEFLECTED IN!' : points > 0 ? 'SCRAPPY GOAL!' : 'BLOCKED!';

/** A free kick: run-up, strike, wall, diving keeper. Ready-made pictures moved on the native driver. */
function CloseKick({ width, shot }: { width: number; shot: Shot | null }) {
  const run = useRef(new Animated.Value(0)).current;
  const fly = useRef(new Animated.Value(0)).current;
  const end = useRef(new Animated.Value(0)).current;
  const points = shot?.points ?? 0;
  const side = shot?.side ?? 1;
  const k = width / W;
  const goal = !!shot && points > 0;

  useEffect(() => {
    run.setValue(0);
    fly.setValue(0);
    end.setValue(0);
    if (!shot) return;
    const native = { useNativeDriver: true, isInteraction: false };
    const a = Animated.sequence([
      Animated.delay(200),
      Animated.timing(run, { toValue: 1, duration: 600, easing: Easing.in(Easing.quad), ...native }),
      Animated.timing(fly, { toValue: 1, duration: shot.points >= 70 ? 950 : shot.points >= 45 ? 750 : 1150, easing: shot.points >= 45 ? Easing.out(Easing.sin) : Easing.linear, ...native }),
      Animated.timing(end, { toValue: 1, duration: 900, ...native }),
    ]);
    a.start();
    return () => a.stop();
  }, [shot, run, fly, end]);

  const path = useMemo(() => {
    const f = shot ? flight(points, side) : () => ({ x: 0, y: 0, s: 1 });
    const inputRange = Array.from({ length: 41 }, (_, i) => i / 40);
    const samples = inputRange.map(f);
    const to = (key: keyof At, unit: number) => fly.interpolate({ inputRange, outputRange: samples.map((v) => v[key] * unit) });
    return { x: to('x', k), y: to('y', k), s: to('s', 1), last: samples[samples.length - 1] };
  }, [shot, points, side, fly, k]);

  const step = (v: Animated.Value, inputRange: number[], outputRange: number[]) => v.interpolate({ inputRange, outputRange });
  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const full = { width: '100%' as const, height: '100%' as const };

  // a great strike leaves the keeper stranded; a poor one he reaches for, too late
  const reach = !goal ? 0 : points >= 70 ? side * HALF * 0.42 : points >= 45 ? -side * HALF * 0.4 : points >= 22 ? side * HALF * 0.38 : side * HALF * 0.55;
  const lift = !goal ? 0 : points >= 70 ? -16 : points >= 22 ? -6 : 30; // low for a scuffed shot
  const dived = step(fly, [0, 0.3, 0.31, 1], [0, 0, goal ? 1 : 0, goal ? 1 : 0]);
  const standing = step(fly, [0, 0.3, 0.31, 1], [1, 1, goal ? 0 : 1, goal ? 0 : 1]);

  const struck = step(run, [0, 0.82, 0.83, 1], [0, 0, 1, 1]);
  const ready = step(run, [0, 0.82, 0.83, 1], [1, 1, 0, 0]);
  const joy = step(end, [0, 0.14, 0.15, 1], [0, 0, goal ? 1 : 0, goal ? 1 : 0]);
  const notJoy = step(end, [0, 0.14, 0.15, 1], [1, 1, goal ? 0 : 1, goal ? 0 : 1]);

  return (
    <View style={{ width, height: H * k, borderRadius: 22, overflow: 'hidden' }}>
      <Image source={ART.stadium} fadeDuration={0} style={{ position: 'absolute', width, height: H * k }} />

      <Animated.View style={[box(CENTRE - 27, 90, 54, 65), { opacity: standing }]}>
        <Image source={ART.keeper} fadeDuration={0} style={full} />
      </Animated.View>
      <Animated.View style={[box(CENTRE - 49.5, 88, 99, 68), { opacity: dived, transform: [{ translateX: step(fly, [0, 0.3, 1], [0, 0, reach * k]) }, { translateY: step(fly, [0, 0.3, 0.75, 1], [0, 0, lift * k, (lift > 0 ? lift : lift * 0.4) * k]) }, { scaleX: reach < 0 ? -1 : 1 }] }]}>
        <Image source={ART.dive} fadeDuration={0} style={full} />
      </Animated.View>

      <Animated.View style={[box(CENTRE + side * 54 - 49, 122, 97, 84), { transform: [{ translateY: step(fly, [0, 0.12, 0.34, 0.6, 1], [0, 0, -18 * k, 0, 0]) }] }]}>
        <Image source={ART.wall} fadeDuration={0} style={full} />
      </Animated.View>

      {goal ? (
        <Animated.View style={[box(CENTRE + path.last.x - 30, SPOT + path.last.y - 30, 60, 60), { borderRadius: 30 * k, borderWidth: points >= 90 ? 5 : 2, borderColor: points >= 90 ? '#FFD54A' : '#FFFFFF', opacity: step(end, [0, 0.08, 0.7, 1], [0, 0.95, 0, 0]), transform: [{ scale: step(end, [0, 0.7, 1], [0.3, points >= 90 ? 2.4 : 1.4, 1.4]) }] }]} />
      ) : null}

      <Animated.View style={[box(CENTRE - 14, SPOT - 14, 28, 28), { transform: [{ translateX: path.x }, { translateY: path.y }, { scale: path.s }, { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${side * (points >= 45 ? 900 : 300)}deg`] }) }] }]}>
        <Image source={ART.ball} fadeDuration={0} style={full} />
      </Animated.View>

      {/* the taker runs up, strikes and, after a goal, celebrates */}
      <Animated.View style={[box(CENTRE - 86, 188, 94, 130), { transform: [{ translateX: step(run, [0, 1], [-50 * k, 6 * k]) }, { translateY: Animated.add(step(run, [0, 0.25, 0.5, 0.75, 1], [10 * k, 0, 6 * k, -3 * k, 0]), step(end, [0, 0.3, 0.45, 0.6, 0.75, 1], goal ? [0, 0, -18 * k, 0, -18 * k, 0] : [0, 0, 0, 0, 0, 0])) }] }]}>
        <Animated.View style={[full, { position: 'absolute', opacity: ready }]}><Image source={ART.kicker} fadeDuration={0} style={full} /></Animated.View>
        <Animated.View style={[full, { position: 'absolute', opacity: Animated.multiply(struck, notJoy) }]}><Image source={ART.strike} fadeDuration={0} style={full} /></Animated.View>
        <Animated.View style={[full, { position: 'absolute', opacity: joy }]}><Image source={ART.joy} fadeDuration={0} style={full} /></Animated.View>
      </Animated.View>

      {shot ? (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 6 * k, alignItems: 'center', opacity: step(end, [0, 0.12, 1], [0, 1, 1]), transform: [{ scale: step(end, [0, 0.12, 0.26, 1], [0.5, 1.2, 1, 1]) }] }}>
          <Text style={{ fontFamily: font.display, fontSize: (points >= 90 ? 32 : 26) * k, color: points >= 90 ? '#FFD54A' : '#FFFFFF', textShadowColor: '#000', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 }}>{call(points)}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** A free kick for most answers; the rarest are hit from halfway. */
export function FreeKick({ width, shot }: { width: number; shot: Shot | null }) {
  return shot && shot.points >= 90 ? <LongShot key={shot.id} width={width} side={shot.side} /> : <CloseKick width={width} shot={shot} />;
}
