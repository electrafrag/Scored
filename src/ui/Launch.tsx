import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme';
import { T } from './Text';

const out = Easing.out(Easing.cubic);

function Letter({ ch, i, go }: { ch: string; i: number; go: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (go) p.value = withDelay(260 + i * 60, withTiming(1, { duration: 380, easing: out }));
  }, [p, i, go]);
  const a = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 18 }] }));
  return (
    <Animated.View style={a}>
      <T k="title" style={{ fontSize: 34, lineHeight: 42 }}>{ch}</T>
    </Animated.View>
  );
}

/** Opening animation: carries on from the system splash (same logo, same spot), then fades to the app. */
export function Launch() {
  const theme = useTheme();
  const [gone, setGone] = useState(false);
  const [go, setGo] = useState(false);
  const lift = useSharedValue(0);
  const ring = useSharedValue(0);
  const fade = useSharedValue(1);

  // Nothing moves until the system splash is really off the screen, or the animation plays unseen behind it.
  const reveal = () => requestAnimationFrame(() => {
    SplashScreen.hideAsync().catch(() => {}).finally(() => setTimeout(() => setGo(true), 120));
  });

  useEffect(() => {
    if (!go) return;
    lift.value = withTiming(1, { duration: 520, easing: out });
    ring.value = withDelay(120, withTiming(1, { duration: 900, easing: out }));
    fade.value = withDelay(1350, withTiming(0, { duration: 380, easing: Easing.inOut(Easing.quad) }));
    const t = setTimeout(() => setGone(true), 1800);
    return () => clearTimeout(t);
  }, [go, lift, ring, fade]);

  const sheet = useAnimatedStyle(() => ({ opacity: fade.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ translateY: -34 * lift.value }, { scale: 1 - 0.12 * lift.value + 0.08 * (1 - fade.value) }] }));
  const wave = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.7, transform: [{ translateY: -34 }, { scale: 0.6 + ring.value * 1.4 }] }));

  if (gone) return null;
  return (
    <Animated.View onLayout={reveal} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#06050C', alignItems: 'center', justifyContent: 'center' }, sheet]}>
      <Animated.View style={[{ position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 2, borderColor: theme.accentSoft }, wave]} />
      <Animated.View style={logo}>
        <Image source={require('../../assets/splash-icon.png')} style={{ width: 160, height: 160 }} contentFit="contain" />
      </Animated.View>
      <View style={{ position: 'absolute', top: '50%', marginTop: 56, flexDirection: 'row' }}>
        {'Scored'.split('').map((ch, i) => <Letter key={i} ch={ch} i={i} go={go} />)}
      </View>
    </Animated.View>
  );
}
