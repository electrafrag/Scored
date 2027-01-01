import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useMotion } from '@/state/useMotion';
import { T } from './Text';

/* Small one-off movements on top of the chosen entrance style. All of them stop when animations are off. */

const out = Easing.out(Easing.cubic);

/** Fades and scales in once. */
export function Pop({ i = 0, from = 0.7, style, children }: { i?: number; from?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { entrance, scale } = useMotion();
  const v = useRef(new Animated.Value(entrance === 'off' ? 1 : 0)).current;
  useEffect(() => {
    if (entrance === 'off') return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 340 * scale, delay: (80 + i * 60) * scale, easing: out, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, i, entrance, scale]);
  return <Animated.View style={[style, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }] }]}>{children}</Animated.View>;
}

/** Swells once each time `on` changes: a new score, a chosen chip, a followed heart. */
export function Beat({ on, size = 1.18, style, children }: { on: unknown; size?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { entrance, scale } = useMotion();
  const v = useRef(new Animated.Value(0)).current;
  const last = useRef(on);
  useEffect(() => {
    if (last.current === on) return;
    last.current = on;
    if (entrance === 'off') return;
    const to = (toValue: number, duration: number) => Animated.timing(v, { toValue, duration: duration * scale, easing: out, useNativeDriver: true });
    const a = Animated.sequence([to(1, 140), to(0, 260)]);
    a.start();
    return () => {
      a.stop();
      v.setValue(0);
    };
  }, [on, v, entrance, scale]);
  return <Animated.View style={[style, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, size] }) }] }]}>{children}</Animated.View>;
}

/** A bar that fills from the left. */
export function Fill({ i = 0, style }: { i?: number; style: StyleProp<ViewStyle> }) {
  const { entrance, scale } = useMotion();
  const v = useRef(new Animated.Value(entrance === 'off' ? 1 : 0)).current;
  useEffect(() => {
    if (entrance === 'off') return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 600 * scale, delay: (120 + Math.min(i, 9) * 45) * scale, easing: out, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, i, entrance, scale]);
  return <Animated.View style={[style, { transformOrigin: 'left', transform: [{ scaleX: v }] }]} />;
}

/** Rises from below, for podium steps. */
export function Rise({ delay = 0, by = 60, children, style }: { delay?: number; by?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { entrance, scale } = useMotion();
  const v = useRef(new Animated.Value(entrance === 'off' ? 1 : 0)).current;
  useEffect(() => {
    if (entrance === 'off') return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 480 * scale, delay: delay * scale, easing: out, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, entrance, scale]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [by, 0] }) }] }]}>{children}</Animated.View>;
}

/** A whole number or one-decimal figure that counts up. Anything else is shown as it is. */
export function CountUp({ value, style, format }: { value: string | number; style?: StyleProp<TextStyle>; format?: (n: number) => string }) {
  const { entrance, scale } = useMotion();
  const text = String(value);
  const target = /^\d+(\.\d)?$/.test(text) ? Number(text) : null;
  const run = target !== null && target > 1 && entrance !== 'off';
  const [n, setN] = useState(run ? 0 : target ?? 0);
  useEffect(() => {
    if (!run) return setN(target ?? 0);
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      start = start || now;
      const t = Math.min(1, (now - start) / (650 * scale));
      setN(target! * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run, target, scale]);
  const shown = target === null ? text : format ? format(n) : text.includes('.') ? n.toFixed(1) : String(Math.round(n));
  return <T k="num" numberOfLines={1} style={style}>{shown}</T>;
}

/** A figure that rolls: the old one leaves upwards as the new one comes in from below. Still until it changes. */
export function Roll({ value, style, box }: { value: string | number; style?: StyleProp<TextStyle>; box?: StyleProp<ViewStyle> }) {
  const { entrance, scale } = useMotion();
  const v = useRef(new Animated.Value(1)).current;
  const [pair, setPair] = useState({ now: value, old: value });
  if (pair.now !== value) setPair({ now: value, old: pair.now });
  const moved = pair.old !== pair.now;
  useEffect(() => {
    if (!moved) return;
    if (entrance === 'off') return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 420 * scale, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true });
    a.start();
    return () => {
      a.stop();
      v.setValue(1);
    };
  }, [pair, moved, v, entrance, scale]);
  return (
    <Animated.View style={[{ overflow: 'hidden' }, box]}>
      <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}><T k="headline" style={style}>{pair.now}</T></Animated.View>
      {moved ? <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }] }}><T k="headline" style={style}>{pair.old}</T></Animated.View> : null}
    </Animated.View>
  );
}
