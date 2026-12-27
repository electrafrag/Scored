import React, { useEffect, useState } from 'react';
import { AppState, DeviceEventEmitter, Platform, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { useTheme } from '@/theme/theme';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const audio: { start: () => Promise<void>; stop: () => void } | null = require('scored-audio');

export const MUSIC_BAR_SUPPORTED = Platform.OS === 'android' && !!audio;

const APath = Animated.createAnimatedComponent(Path);
const H = 66;

function Layer({ levels, phase, width, color, opacity, shift, height }: { levels: SharedValue<number[]>; phase: SharedValue<number>; width: number; color: string; opacity: number; shift: number; height: number }) {
  const props = useAnimatedProps(() => {
    const l = levels.value;
    const n = 12;
    const ys: number[] = [];
    let total = 0;
    for (let i = 0; i < l.length; i++) total += l[i];
    const loud = total / l.length;
    for (let i = 0; i <= n; i++) {
      // bass in the middle, higher sounds towards the edges
      const band = Math.min(l.length - 1, Math.floor(Math.abs(i - n / 2) * (l.length / (n / 2 + 1))));
      const ripple = Math.sin(phase.value + shift + i * 1.15) * 5 * loud;
      ys.push(H - Math.max(0, l[band] * height + ripple));
    }
    const step = width / n;
    let d = 'M0 ' + H + ' L0 ' + ys[0];
    for (let i = 1; i <= n; i++) {
      const x = i * step;
      d += ' C' + (x - step / 2) + ' ' + ys[i - 1] + ' ' + (x - step / 2) + ' ' + ys[i] + ' ' + x + ' ' + ys[i];
    }
    return { d: d + ' L' + width + ' ' + H + ' Z' };
  });
  return <APath animatedProps={props} fill={color} fillOpacity={opacity} />;
}

/** Liquid at the bottom of the bar that rises and ripples with whatever the phone is playing. */
export function LiquidWave() {
  const on = useStore((s) => s.musicBar);
  const { reduced } = useMotion();
  return on && !reduced && MUSIC_BAR_SUPPORTED ? <Wave /> : null;
}

function Wave() {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const levels = useSharedValue([0, 0, 0, 0, 0, 0]);
  const phase = useSharedValue(0);
  useEffect(() => {
    let step = 0;
    let quiet = true;
    let shown = [0, 0, 0, 0, 0, 0];
    const sub = DeviceEventEmitter.addListener('ScoredAudio', (next: number[]) => {
      // rise at once, fall slowly, like something with weight
      shown = shown.map((v, i) => (next[i] > v ? next[i] : Math.max(next[i], v * 0.82 - 0.01)));
      const silent = shown.every((v) => v <= 0.01);
      if (silent && quiet) return; // nothing playing: leave the screen alone
      quiet = silent;
      levels.value = withTiming(silent ? [0, 0, 0, 0, 0, 0] : shown.slice(), { duration: 90, easing: Easing.linear });
      step += 0.55;
      phase.value = withTiming(step, { duration: 90, easing: Easing.linear });
    });
    // only listen while the app is on screen
    const run = () => void audio!.start().catch(() => {});
    run();
    const state = AppState.addEventListener('change', (s) => (s === 'active' ? run() : audio!.stop()));
    return () => {
      sub.remove();
      state.remove();
      audio!.stop();
    };
  }, [levels, phase]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 34 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width ? (
        <Svg width={width} height={H} style={{ position: 'absolute', bottom: 0 }}>
          <Layer levels={levels} phase={phase} width={width} color={theme.second} opacity={0.38} shift={2.4} height={54} />
          <Layer levels={levels} phase={phase} width={width} color={theme.accent} opacity={0.6} shift={0} height={40} />
        </Svg>
      ) : null}
    </View>
  );
}
