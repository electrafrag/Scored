import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { camera, fly, kindOf, WALL, type Kind, type Scene } from '@/data/ballFlight';
import { font } from '@/theme/tokens';

export type Shot = { id: number; points: number; side: 1 | -1 }; // points 0 is a miss

const ART = {
  close: require('../../assets/kick/stadium.jpg'),
  far: require('../../assets/kick/stadium-far.jpg'),
  idle: require('../../assets/kick/kicker.png'),
  run1: require('../../assets/kick/run-1.png'),
  run2: require('../../assets/kick/run-2.png'),
  run3: require('../../assets/kick/run-3.png'),
  plant: require('../../assets/kick/kicker-plant.png'),
  strike: require('../../assets/kick/kicker-strike.png'),
  follow: require('../../assets/kick/kicker-follow.png'),
  joy: require('../../assets/kick/kicker-joy.png'),
  wall: require('../../assets/kick/wall.png'),
  keeper: require('../../assets/kick/keeper.png'),
  push: require('../../assets/kick/keeper-push.png'),
  dive: require('../../assets/kick/keeper-dive.png'),
  ball: require('../../assets/kick/ball.png'),
  shadow: require('../../assets/kick/shadow.png'),
  net: require('../../assets/kick/net.png'),
};

// Both grounds are painted 340 wide. The numbers say where the goal line and the spot are, and how many points a metre is at each.
const W = 340;
const H = 760;
type Ground = Scene & { up: number }; // `up` is the extra stand above the goal
const C = W / 2;
const CLOSE: Ground = { up: 180, near: 67.6, far: 37.2, spot: 472, line: 330, dist: 20, tall: 1.08 };
const FAR: Ground = { up: 112, near: 70, far: 18, spot: 520, line: 230, dist: 50, tall: 1.13 };
const COLOURS = ['#FFD54A', '#FFFFFF', '#FF5A36', '#3E66E8', '#34D399', '#F472B6'];

const KICK = 1.25; // seconds from the answer to the boot meeting the ball
const SLOW = 1.12; // the flight plays slightly slower than life so it can be followed
const plans = new Map<string, ReturnType<typeof fly>>();
function plan(points: number, id: number, side: 1 | -1) {
  const kind = kindOf(points, id);
  const key = `${kind}${side}${kind === 'curl' ? points : ''}`;
  let f = plans.get(key);
  if (!f) plans.set(key, (f = fly(kind, side, Math.min(1, (points - 70) / 20))));
  return f;
}
/** Milliseconds until the ball arrives, so the phone can buzz and the points can appear with it. */
export const hitAfter = (s: Shot) => Math.round((KICK + plan(s.points, s.id, s.side).hit * SLOW) * 1000);

/** What each finish is called on the result panel, from the commonest answer to the rarest. */
export const FINISHES = [{ from: 1, name: 'Tap-in' }, { from: 22, name: 'Lucky deflection' }, { from: 45, name: 'Clean strike' }, { from: 70, name: 'Curler' }, { from: 90, name: 'Top bins' }];
export const finishOf = (points: number) => [...FINISHES].reverse().find((f) => points >= f.from)?.name ?? 'No goal';

const CALL: Record<Kind, string> = { halfway: 'TOP BINS!', curl: 'WHAT A STRIKE!', drive: 'GOAL!', deflect: 'DEFLECTED IN!', scuff: 'TAP-IN!', wall: 'BLOCKED!', save: 'SAVED!', bar: 'OFF THE BAR!' };

type Size = { width: number; height: number };
/** One kick. Everything hangs off a single clock in seconds, moved on the native driver. */
function Kick({ width, height, shot }: Size & { shot: Shot }) {
  const [clock] = useState(() => new Animated.Value(0));
  const { points, side, id } = shot;
  const view = useMemo(() => {
    const f = plan(points, id, side);
    const long = f.kind === 'halfway';
    const scene = long ? FAR : CLOSE;
    const see = camera(scene);
    const k = width / W;
    const hit = KICK + f.hit * SLOW;
    const end = KICK + f.end * SLOW + (long ? 1.1 : 0.5);
    // at most 90 points of the path, always keeping the moment of contact
    const every = Math.ceil(f.samples.length / 90);
    const kept = f.samples.filter((s, i) => i % every === 0 || i === f.samples.length - 1);
    const at = kept.map((s) => ({ t: KICK + s.t * SLOW, ...see(s), height: s.y }));
    const track = (get: (p: (typeof at)[number]) => number, lag = 0) =>
      clock.interpolate({ inputRange: at.map((p) => p.t + lag), outputRange: at.map(get), extrapolate: 'clamp' });
    const ramp = (inputRange: number[], outputRange: number[]) => clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
    const during = (from: number, to: number) => ramp([from - 0.001, from, to - 0.001, to], [0, 1, 1, 0]);
    const arrive = f.samples.find((s) => s.t >= f.hit)!;
    return { f, long, scene, see, k, hit, end, at, track, ramp, during, arrive: see(arrive) };
  }, [points, id, side, width, clock]);
  const { f, long, scene, see, k, hit, end, at, track, ramp, during, arrive } = view;

  useEffect(() => {
    clock.setValue(0);
    const a = Animated.timing(clock, { toValue: end, duration: end * 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [clock, end]);

  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const full = { position: 'absolute' as const, width: '100%' as const, height: '100%' as const };

  // ---- the taker: 1.6 m by 2 m of picture, standing at the spot
  const kw = scene.near * 1.6;
  const kh = scene.near * 2;
  const celebrate = hit + 0.25;
  const frames: [number, number, number][] = [
    [ART.idle, -1, 0.3],
    [ART.run1, 0.3, 0.46], [ART.run2, 0.46, 0.6], [ART.run3, 0.6, 0.74], [ART.run2, 0.74, 0.86], [ART.run1, 0.86, 0.98],
    [ART.plant, 0.98, KICK - 0.03],
    [ART.strike, KICK - 0.03, KICK + 0.1],
    [ART.follow, KICK + 0.1, KICK + 0.5],
    [ART.idle, KICK + 0.5, f.goal ? celebrate : 99],
    ...(f.goal ? [[ART.joy, celebrate, 99] as [number, number, number]] : []),
  ];
  const stride = ramp([0.3, 0.46, 0.53, 0.6, 0.74, 0.8, 0.86, 0.98, KICK], [0, -5, 0, -5, 0, -5, 0, -3, 0].map((v) => v * k));
  const jump = f.goal ? ramp([celebrate, celebrate + 0.18, celebrate + 0.4, celebrate + 0.58, celebrate + 0.8], [0, -16 * k, 0, -11 * k, 0]) : ramp([0, 1], [0, 0]);

  // ---- the keeper: reads the flight, pushes off, and throws himself at where it is going
  const gx = scene.far;
  const way = f.kind === 'deflect' ? side : Math.sign(arrive.x) || 1; // a deflection sends him the wrong way
  const react = KICK + (long ? f.hit * SLOW * 0.72 : f.kind === 'deflect' ? 0.3 : 0.24);
  const off = Math.min(react + 0.18, hit - 0.12);
  const stretch = 1.01 * gx; // from the middle of the dive picture to his gloves
  const short = f.kind === 'save' ? 0 : f.kind === 'deflect' ? 0 : gx * (f.kind === 'drive' ? 0.42 : f.kind === 'scuff' ? 0.5 : 0.8);
  const beaten = f.kind === 'wall' || f.kind === 'bar';
  const reach = beaten ? way * gx * 0.5 : f.kind === 'deflect' ? side * gx * 1.4 : arrive.x - way * (stretch + short);
  const high = f.kind === 'save' ? arrive.y + 0.41 * gx : Math.max(arrive.y + 0.41 * gx + (f.kind === 'drive' ? -5 : 5), scene.line - gx * 2);
  const lying = scene.line - gx * 0.3;
  const diveH = 1.3 * gx;
  const keeperX = ramp([react, off, hit, hit + 0.45], [0, reach * 0.3, reach, reach * 1.12].map((v) => v * k));

  // ---- the wall jumps as the ball is struck, 9.15 m away
  const wall = see({ x: side * 1.15, y: 0.11, z: scene.dist - WALL });

  // ---- the camera leans in with the ball, and jolts when something is hit
  const push = long ? 1.34 : 1.1;
  const zoom = ramp([KICK, hit, hit + 0.9, hit + 1.6], [1, push, push, long ? 1 : push]);
  const pan = ramp([KICK, hit, hit + 0.9, hit + 1.6], [0, -arrive.x * 0.16 * k, -arrive.x * 0.16 * k, long ? 0 : -arrive.x * 0.16 * k]);
  const tilt = ramp([KICK, hit, hit + 0.9, hit + 1.6], [0, (long ? 44 : 9) * k, (long ? 44 : 9) * k, long ? 0 : 9 * k]);
  const jolt = long ? 7 : f.kind === 'scuff' ? 1.5 : 3.5;
  const shake = ramp([KICK, KICK + 0.03, KICK + 0.08, hit, hit + 0.04, hit + 0.09, hit + 0.14, hit + 0.2], [0, 1.5 * k, 0, 0, -jolt * k, jolt * 0.8 * k, -jolt * 0.4 * k, 0]);

  const ball = long ? 20 : 21;
  const spinning = clock.interpolate({ inputRange: [KICK, hit, end], outputRange: ['0deg', `${side * (long ? 1500 : f.kind === 'scuff' ? 900 : 720)}deg`, `${side * (long ? 1560 : f.kind === 'scuff' ? 940 : 760)}deg`], extrapolate: 'clamp' });
  const size = track((p) => p.s / scene.near);
  const follow = (lag: number) => [{ translateX: track((p) => p.x * k, lag) }, { translateY: track((p) => (p.y - scene.spot) * k, lag) }, { scale: track((p) => p.s / scene.near, lag) }];
  const gold = long;
  const confetti = useMemo(() => {
    const rnd = (n: number) => { const v = Math.sin(n * 91.733) * 43758.5453; return v - Math.floor(v); };
    return Array.from({ length: 28 }, (_, i) => ({ x: (rnd(i * 3) - 0.5) * 300, up: 30 + rnd(i * 3 + 1) * 110, down: 120 + rnd(i * 3 + 2) * 220, turn: (rnd(i) - 0.5) * 900, c: COLOURS[i % COLOURS.length] }));
  }, []);

  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: '#04060E' }}>
      <Animated.View style={{ width, height: H * k, transformOrigin: [width / 2, (scene.up + 190) * k, 0], transform: [{ translateX: Animated.add(pan, shake) }, { translateY: tilt }, { scale: zoom }] }}>
        <Image source={long ? ART.far : ART.close} fadeDuration={0} style={full} />

        {/* phones and cameras in the stands when it goes in */}
        {f.goal ? [[40, 90], [96, 130], [150, 84], [214, 122], [268, 92], [312, 150], [20, 166]].map(([x, y], i) => (
          <Animated.View key={i} style={[box(x, y, 3, 3), { borderRadius: 3, backgroundColor: '#FFFFFF', opacity: ramp([hit + i * 0.07, hit + 0.04 + i * 0.07, hit + 0.16 + i * 0.07, hit + 0.5 + i * 0.05, hit + 0.54 + i * 0.05, hit + 0.66 + i * 0.05], [0, 1, 0, 0, 1, 0]) }]} />
        )) : null}

        {f.goal ? (
          <Animated.View style={[box(C + arrive.x - gx, arrive.y - gx, gx * 2, gx * 2), { opacity: ramp([hit, hit + 0.05, hit + 0.3, hit + 0.9], [0, 0.9, 0.55, 0]), transform: [{ scale: ramp([hit, hit + 0.1, hit + 0.24, hit + 0.42], [0.5, 1.15, 0.92, 1]) }] }]}>
            <Image source={ART.net} fadeDuration={0} style={full} />
          </Animated.View>
        ) : null}

        <Animated.View style={[box(C - gx * 0.9, scene.line - gx * 1.93, gx * 1.8, gx * 2), { transform: [{ translateX: keeperX }, { translateY: ramp([0, 0.4, 0.7, 1, KICK, react], [0, -1.5 * k, 0, -1.5 * k, 1.5 * k, 2 * k]) }, { scaleX: way }] }]}>
          <Animated.View style={[full, { opacity: during(-1, beaten ? 99 : react) }]}><Image source={ART.keeper} fadeDuration={0} style={full} /></Animated.View>
          {beaten ? null : <Animated.View style={[full, { opacity: during(react, off) }]}><Image source={ART.push} fadeDuration={0} style={full} /></Animated.View>}
        </Animated.View>
        {beaten ? null : (
          <Animated.View style={[box(C - gx * 1.25, 0, gx * 2.5, diveH), { opacity: during(off, 99), transform: [
            { translateX: keeperX },
            { translateY: ramp([off, hit, hit + 0.16, hit + 0.45], [scene.line - gx * 1.15 - diveH / 2, high - diveH / 2, high - diveH / 2 + gx * 0.12, Math.max(high, lying) - diveH / 2].map((v) => v * k)) },
            { rotate: clock.interpolate({ inputRange: [off, hit, hit + 0.45], outputRange: [`${-way * 16}deg`, f.kind === 'scuff' ? `${way * 14}deg` : '0deg', `${way * 15}deg`], extrapolate: 'clamp' }) },
            { scaleX: way },
          ] }]}>
            <Image source={ART.dive} fadeDuration={0} style={full} />
          </Animated.View>
        )}

        {/* behind the wall the ball is hidden by it; once past, it is drawn in front of the goal only */}
        {[0.05, 0.1, 0.15].map((lag, i) => (
          <Animated.View key={lag} style={[box(C - ball / 2, scene.spot - ball / 2, ball, ball), { borderRadius: ball * k, backgroundColor: gold ? '#FFD54A' : '#FFFFFF', opacity: f.kind === 'scuff' || f.kind === 'wall' ? 0 : ramp([KICK + lag, KICK + lag + 0.05, hit - 0.04, hit + 0.02], [0, 0.2 - i * 0.05, 0.2 - i * 0.05, 0]), transform: follow(lag) }]} />
        ))}
        <Animated.View style={[box(C - ball * 0.9, scene.spot - ball * 0.1, ball * 1.8, ball * 0.72), {
          opacity: track((p) => Math.max(0.12, 0.85 - p.height * 0.28)),
          transform: [{ translateX: track((p) => p.x * k) }, { translateY: track((p) => (p.ground - scene.spot) * k) }, { scale: size }],
        }]}>
          <Image source={ART.shadow} fadeDuration={0} style={full} />
        </Animated.View>
        <Animated.View style={[box(C - ball / 2, scene.spot - ball / 2, ball, ball), { transform: [...follow(0), { rotate: spinning }] }]}>
          <Image source={ART.ball} fadeDuration={0} style={full} />
        </Animated.View>

        {long ? null : (
          <Animated.View style={[box(C + wall.x - wall.s * 1.05, wall.ground - wall.s * 1.93, wall.s * 2.1, wall.s * 2), { opacity: 1, transform: [{ translateY: ramp([KICK + 0.02, KICK + 0.22, KICK + 0.34, KICK + 0.58], [0, -wall.s * 0.3 * k, -wall.s * 0.3 * k, 0]) }] }]}>
            <Image source={ART.wall} fadeDuration={0} style={full} />
          </Animated.View>
        )}
        {/* the same ball again, over the wall, from the moment it is above or back in front of it */}
        {long ? null : (
          <Animated.View style={[box(C - ball / 2, scene.spot - ball / 2, ball, ball), { opacity: f.kind === 'wall' ? 1 : during(-1, KICK + 0.42 * SLOW), transform: [...follow(0), { rotate: spinning }] }]}>
            <Image source={ART.ball} fadeDuration={0} style={full} />
          </Animated.View>
        )}

        {/* turf kicked up by the strike */}
        {[-1, 0.2, 1.3].map((d, i) => (
          <Animated.View key={d} style={[box(C - 2, scene.spot + 6, 4, 3), { borderRadius: 2, backgroundColor: i % 2 ? '#2F7D43' : '#4A3B24', opacity: ramp([KICK - 0.01, KICK, KICK + 0.3, KICK + 0.42], [0, 1, 1, 0]), transform: [{ translateX: ramp([KICK, KICK + 0.42], [0, d * 20 * k]) }, { translateY: ramp([KICK, KICK + 0.16, KICK + 0.42], [0, (-20 + i * 5) * k, 6 * k]) }] }]} />
        ))}

        <Animated.View style={[box(C - kw * 0.8, scene.spot - kh * 0.925, kw, kh), { transform: [{ translateX: ramp([0.3, KICK - 0.2, KICK, KICK + 0.35], [-96 * k, -18 * k, 0, 7 * k]) }, { translateY: Animated.add(Animated.add(ramp([0.3, KICK], [26 * k, 0]), stride), jump) }, { scale: ramp([0.3, KICK], [1.08, 1]) }] }]}>
          {frames.map(([source, from, to], i) => (
            <Animated.View key={i} style={[full, { opacity: during(from, to) }]}><Image source={source} fadeDuration={0} style={full} /></Animated.View>
          ))}
        </Animated.View>
      </Animated.View>

      {gold ? confetti.map((c, i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: (C + arrive.x) * k, top: (scene.up + 150) * k, width: 6 * k, height: 10 * k, backgroundColor: c.c, opacity: ramp([hit, hit + 0.04, hit + 1.5, hit + 2], [0, 1, 1, 0]), transform: [{ translateX: ramp([hit, hit + 0.7, hit + 2], [0, c.x * 0.7 * k, c.x * k]) }, { translateY: ramp([hit, hit + 0.55, hit + 2], [0, -c.up * k, c.down * k]) }, { rotate: clock.interpolate({ inputRange: [hit, hit + 2], outputRange: ['0deg', `${c.turn}deg`], extrapolate: 'clamp' }) }] }} />
      )) : null}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: (scene.up + (long ? 196 : 176)) * k, alignItems: 'center', opacity: ramp([hit + 0.12, hit + 0.26], [0, 1]), transform: [{ scale: ramp([hit + 0.12, hit + 0.3], [1.5, 1]) }] }}>
        <Text style={{ fontFamily: font.display, fontSize: (gold ? 42 : 28) * k, color: gold ? '#FFD54A' : '#FFFFFF', textShadowColor: '#000', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 }}>{CALL[f.kind]}</Text>
        {gold ? <Text style={{ fontFamily: font.display, fontSize: 18 * k, color: '#FFFFFF', textShadowColor: '#000', textShadowRadius: 8 }}>FROM HALFWAY</Text> : null}
      </Animated.View>
    </View>
  );
}

/** Before an answer: the same ground, waiting. */
function Ready({ width, height }: Size) {
  const k = width / W;
  const see = camera(CLOSE);
  const wall = see({ x: 1.15, y: 0.11, z: CLOSE.dist - WALL });
  const g = CLOSE.far;
  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const kw = CLOSE.near * 1.6;
  const kh = CLOSE.near * 2;
  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: '#04060E' }}>
      <Image source={ART.close} fadeDuration={0} style={{ position: 'absolute', width, height: H * k }} />
      <Image source={ART.keeper} fadeDuration={0} style={box(C - g * 0.9, CLOSE.line - g * 1.93, g * 1.8, g * 2)} />
      <Image source={ART.wall} fadeDuration={0} style={box(C + wall.x - wall.s * 1.05, wall.ground - wall.s * 1.93, wall.s * 2.1, wall.s * 2)} />
      <Image source={ART.shadow} fadeDuration={0} style={box(C - 19, CLOSE.spot - 2, 38, 15)} />
      <Image source={ART.ball} fadeDuration={0} style={box(C - 10.5, CLOSE.spot - 10.5, 21, 21)} />
      <Image source={ART.idle} fadeDuration={0} style={[box(C - kw * 0.8 - 96, CLOSE.spot - kh * 0.925 + 26, kw, kh), { transform: [{ scale: 1.08 }] }]} />
    </View>
  );
}

/** A free kick for most answers; the rarest are hit from halfway. */
export function FreeKick({ width, height, shot }: Size & { shot: Shot | null }) {
  return shot ? <Kick key={shot.id} width={width} height={height} shot={shot} /> : <Ready width={width} height={height} />;
}
