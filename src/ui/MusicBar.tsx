import React, { useEffect, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter, Platform } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '@/state/store';
import { useMotion } from '@/state/useMotion';
import { mix } from '@/theme/theme';

type Native = {
  start: () => Promise<void>;
  stop: () => void;
  hasCoverAccess: () => Promise<boolean>;
  openCoverAccess: () => void;
  nowPlaying: () => Promise<{ playing: boolean; color?: string } | null>;
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const audio: Native | null = require('scored-audio');
export const MUSIC_BAR_SUPPORTED = Platform.OS === 'android' && !!audio;

const APath = Animated.createAnimatedComponent(Path);
const FLAT = [0, 0, 0, 0, 0, 0];
const RISE = 30; // how far the liquid can stand above the bar
const R = 33;

/** Follows the phone's sound and the song that is playing. `playing` is false whenever both features are quiet or off. */
export function useMusic() {
  const { reduced } = useMotion();
  const wave = useStore((s) => s.musicBar);
  const cover = useStore((s) => s.coverTint);
  const listening = wave && !reduced && MUSIC_BAR_SUPPORTED;
  const covering = cover && MUSIC_BAR_SUPPORTED;
  const levels = useSharedValue(FLAT);
  const phase = useSharedValue(0);
  const [heard, setHeard] = useState(false);
  const [song, setSong] = useState<{ playing: boolean; color?: string } | null>(null);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const quietSince = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!listening || !active) return;
    let step = 0;
    let shown = FLAT;
    let silent = true;
    const sub = DeviceEventEmitter.addListener('ScoredAudio', (next: number[]) => {
      // rise at once, fall slowly, like something with weight
      shown = shown.map((v, i) => Math.max(next[i], v * 0.82 - 0.01, 0));
      const now = Date.now();
      const still = shown.every((v) => v <= 0.02);
      if (!still) {
        quietSince.current = now;
        setHeard(true);
      } else if (now - quietSince.current > 2500) setHeard(false);
      if (still && silent) return;
      silent = still;
      step += 0.55;
      levels.value = withTiming(still ? FLAT : shown.slice(), { duration: 90, easing: Easing.linear });
      phase.value = withTiming(step, { duration: 90, easing: Easing.linear });
    });
    void audio!.start().catch(() => {});
    return () => {
      sub.remove();
      audio!.stop();
      setHeard(false);
      levels.value = FLAT;
    };
  }, [listening, active, levels, phase]);

  useEffect(() => {
    if (!covering || !active) return;
    let live = true;
    const ask = () => void audio!.nowPlaying().then((n) => {
      if (live) setSong((was) => (was?.playing === n?.playing && was?.color === n?.color ? was : n));
    }).catch(() => {});
    ask();
    const t = setInterval(ask, 2000);
    return () => {
      live = false;
      clearInterval(t);
      setSong(null);
    };
  }, [covering, active]);

  const tint = covering && song?.playing ? song.color ?? null : null;
  return { playing: (listening && heard) || !!tint, tint, levels, phase };
}

/** The bar's own background as liquid: its top edge rises and ripples, the rest keeps the bar's shape. */
export function LiquidShape({ width, height, color, levels, phase }: { width: number; height: number; color: string; levels: SharedValue<number[]>; phase: SharedValue<number> }) {
  const total = height + RISE;
  const shape = (scale: number, shift: number) => {
    'worklet';
    const l = levels.value;
    let loud = 0;
    for (let i = 0; i < l.length; i++) loud += l[i];
    loud /= l.length;
    const n = 10;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= n; i++) {
      // bass in the middle, higher sounds towards the ends, which stay lower so the corners keep their shape
      const band = Math.min(l.length - 1, Math.floor(Math.abs(i - n / 2)));
      const edge = i === 0 || i === n ? 0.3 : 1;
      const ripple = Math.sin(phase.value + shift + i * 1.2) * 7 * loud;
      xs.push(R + ((width - 2 * R) * i) / n);
      ys.push(RISE - Math.max(-4, Math.min(RISE - 1, (l[band] * scale + ripple) * edge)));
    }
    let d = 'M0 ' + (total - R) + ' L0 ' + (ys[0] + R) + ' Q0 ' + ys[0] + ' ' + xs[0] + ' ' + ys[0];
    for (let i = 1; i <= n; i++) {
      const half = (xs[i] - xs[i - 1]) / 2;
      d += ' C' + (xs[i - 1] + half) + ' ' + ys[i - 1] + ' ' + (xs[i] - half) + ' ' + ys[i] + ' ' + xs[i] + ' ' + ys[i];
    }
    d += ' Q' + width + ' ' + ys[n] + ' ' + width + ' ' + (ys[n] + R) + ' L' + width + ' ' + (total - R);
    d += ' Q' + width + ' ' + total + ' ' + (width - R) + ' ' + total + ' L' + R + ' ' + total + ' Q0 ' + total + ' 0 ' + (total - R) + ' Z';
    return d;
  };
  const back = useAnimatedProps(() => ({ d: shape(34, 2.6) }));
  const front = useAnimatedProps(() => ({ d: shape(24, 0) }));
  return (
    <Svg width={width} height={total} style={{ position: 'absolute', left: 0, bottom: 0 }} pointerEvents="none">
      <APath animatedProps={back} fill={mix(color, '#FFFFFF', 0.25)} fillOpacity={0.45} />
      <APath animatedProps={front} fill={color} fillOpacity={0.95} />
    </Svg>
  );
}
