import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { font } from '@/theme/tokens';

const ART = {
  stadium: require('../../assets/kick/stadium-far.png'),
  kicker: require('../../assets/kick/kicker.png'),
  strike: require('../../assets/kick/kicker-strike.png'),
  joy: require('../../assets/kick/kicker-joy.png'),
  keeper: require('../../assets/kick/keeper.png'),
  dive: require('../../assets/kick/keeper-dive.png'),
  ball: require('../../assets/kick/ball.png'),
};

/** How long after the answer the ball hits the net, so the phone can buzz with it. */
export const LONG_SHOT_HIT = 2700;

const W = 340;
const H = 460;
const CENTRE = W / 2;
const SPOT = 408; // the centre spot
const COLOURS = ['#FFD54A', '#FFFFFF', '#FF5A36', '#3E66E8', '#34D399', '#F472B6'];
const bend = (a: number, c: number, b: number, p: number) => (a + (c - a) * p) * (1 - p) + (c + (b - c) * p) * p;

/** The rarest answers: struck from halfway, high over everyone and down into the top corner. */
export function LongShot({ width, side }: { width: number; side: 1 | -1 }) {
  const k = width / W;
  const run = useRef(new Animated.Value(0)).current;
  const fly = useRef(new Animated.Value(0)).current;
  const end = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    run.setValue(0);
    fly.setValue(0);
    end.setValue(0);
    const native = { useNativeDriver: true, isInteraction: false };
    const a = Animated.sequence([
      Animated.delay(150),
      Animated.timing(run, { toValue: 1, duration: 650, easing: Easing.in(Easing.quad), ...native }),
      // quick off the boot, hanging as it drops
      Animated.timing(fly, { toValue: 1, duration: 1900, easing: Easing.bezier(0.2, 0.55, 0.55, 0.9), ...native }),
      Animated.timing(end, { toValue: 1, duration: 1900, easing: Easing.linear, ...native }),
    ]);
    a.start();
    return () => a.stop();
  }, [side, run, fly, end]);

  const goalX = CENTRE + side * 54;
  const goalY = 79;
  const inputRange = useMemo(() => Array.from({ length: 41 }, (_, i) => i / 40), []);
  const path = (lag: number) => {
    const at = inputRange.map((t) => {
      const p = Math.max(0, t - lag);
      return { x: (bend(CENTRE, CENTRE - side * 150, goalX, p) - CENTRE) * k, y: (bend(SPOT, -110, goalY, p) - SPOT) * k, s: 1 + 0.75 * Math.sin(Math.PI * p) - 0.55 * p };
    });
    const to = (key: 'x' | 'y' | 's') => fly.interpolate({ inputRange, outputRange: at.map((v) => v[key]) });
    return [{ translateX: to('x') }, { translateY: to('y') }, { scale: to('s') }];
  };
  const confetti = useMemo(() => {
    const rnd = (n: number) => { const v = Math.sin(n * 91.733) * 43758.5453; return v - Math.floor(v); };
    return Array.from({ length: 34 }, (_, i) => ({ x: (rnd(i * 3) - 0.5) * 300, up: 30 + rnd(i * 3 + 1) * 110, down: 120 + rnd(i * 3 + 2) * 220, turn: (rnd(i) - 0.5) * 900, c: COLOURS[i % COLOURS.length] }));
  }, []);

  const step = (v: Animated.Value, i: number[], o: number[]) => v.interpolate({ inputRange: i, outputRange: o });
  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const full = { width: '100%' as const, height: '100%' as const };
  const ready = step(run, [0, 0.82, 0.83, 1], [1, 1, 0, 0]);
  const struck = step(run, [0, 0.82, 0.83, 1], [0, 0, 1, 1]);
  const joy = step(end, [0, 0.1, 0.11, 1], [0, 0, 1, 1]);

  // the camera pushes in towards the goal as the ball arrives, and shakes when the net is hit
  const zoom = Animated.add(step(fly, [0, 0.45, 1], [1, 1, 1.28]), step(end, [0, 0.55, 1], [0, 0, -0.28]));
  const lift = Animated.add(step(fly, [0, 0.45, 1], [0, 0, 40 * k]), step(end, [0, 0.55, 1], [0, 0, -40 * k]));
  const shake = step(end, [0, 0.02, 0.05, 0.08, 0.11, 0.14, 1], [0, -9 * k, 8 * k, -5 * k, 3 * k, 0, 0]);

  return (
    <View style={{ width, height: H * k, borderRadius: 22, overflow: 'hidden', backgroundColor: '#05070F' }}>
      <Animated.View style={{ width, height: H * k, transform: [{ translateX: shake }, { translateY: lift }, { scale: zoom }] }}>
        <Image source={ART.stadium} fadeDuration={0} style={{ position: 'absolute', width, height: H * k }} />
        <Animated.View style={[box(CENTRE - 15, 82, 30, 36), { opacity: step(fly, [0, 0.72, 0.73, 1], [1, 1, 0, 0]) }]}>
          <Image source={ART.keeper} fadeDuration={0} style={full} />
        </Animated.View>
        <Animated.View style={[box(CENTRE - 27, 80, 54, 37), { opacity: step(fly, [0, 0.72, 0.73, 1], [0, 0, 1, 1]), transform: [{ translateX: step(fly, [0, 0.72, 1], [0, 0, side * 30 * k]) }, { translateY: step(fly, [0, 0.72, 1], [0, 0, -8 * k]) }, { scaleX: side }] }]}>
          <Image source={ART.dive} fadeDuration={0} style={full} />
        </Animated.View>

        {[0, 1].map((ring) => (
          <Animated.View key={ring} style={[box(goalX - 22, goalY - 22, 44, 44), { borderRadius: 22 * k, borderWidth: 3, borderColor: ring ? '#FFFFFF' : '#FFD54A', opacity: step(end, [0, 0.03 + ring * 0.08, 0.4 + ring * 0.1, 1], [0, 0.95, 0, 0]), transform: [{ scale: step(end, [0, 0.4 + ring * 0.1, 1], [0.2, 3.4, 3.4]) }] }]} />
        ))}

        {[0.12, 0.08, 0.04].map((lag, i) => (
          <Animated.View key={lag} style={[box(CENTRE - 12, SPOT - 12, 24, 24), { borderRadius: 12 * k, backgroundColor: '#FFD54A', opacity: Animated.multiply(step(fly, [0, 0.05, 0.9, 1], [0, 0.18 + i * 0.14, 0.18 + i * 0.14, 0]), 1), transform: path(lag) }]} />
        ))}
        <Animated.View style={[box(CENTRE - 12, SPOT - 12, 24, 24), { transform: [...path(0), { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${side * 1500}deg`] }) }] }]}>
          <Image source={ART.ball} fadeDuration={0} style={full} />
        </Animated.View>

        <Animated.View style={[box(CENTRE - 66, 338, 62, 86), { transform: [{ translateX: step(run, [0, 1], [-44 * k, 6 * k]) }, { translateY: step(end, [0, 0.2, 0.3, 0.4, 0.5, 1], [0, 0, -16 * k, 0, -16 * k, 0]) }] }]}>
          <Animated.View style={[full, { position: 'absolute', opacity: ready }]}><Image source={ART.kicker} fadeDuration={0} style={full} /></Animated.View>
          <Animated.View style={[full, { position: 'absolute', opacity: Animated.multiply(struck, step(end, [0, 0.1, 0.11, 1], [1, 1, 0, 0])) }]}><Image source={ART.strike} fadeDuration={0} style={full} /></Animated.View>
          <Animated.View style={[full, { position: 'absolute', opacity: joy }]}><Image source={ART.joy} fadeDuration={0} style={full} /></Animated.View>
        </Animated.View>
      </Animated.View>

      {confetti.map((c, i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: goalX * k, top: (goalY + 30) * k, width: 6 * k, height: 10 * k, backgroundColor: c.c, opacity: step(end, [0, 0.02, 0.75, 1], [0, 1, 1, 0]), transform: [{ translateX: step(end, [0, 0.35, 1], [0, c.x * 0.7 * k, c.x * k]) }, { translateY: step(end, [0, 0.3, 1], [0, -c.up * k, c.down * k]) }, { rotate: end.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${c.turn}deg`] }) }] }} />
      ))}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#FFFFFF', opacity: step(end, [0, 0.02, 0.14, 1], [0, 0.75, 0, 0]) }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 170 * k, alignItems: 'center', opacity: step(end, [0, 0.08, 1], [0, 1, 1]), transform: [{ scale: step(end, [0, 0.1, 0.18, 1], [2.4, 0.9, 1, 1]) }] }}>
        <Text style={{ fontFamily: font.display, fontSize: 46 * k, color: '#FFD54A', textShadowColor: '#000', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 12 }}>TOP BINS!</Text>
        <Text style={{ fontFamily: font.display, fontSize: 18 * k, color: '#FFFFFF', textShadowColor: '#000', textShadowRadius: 8 }}>FROM HALFWAY</Text>
      </Animated.View>
    </View>
  );
}
