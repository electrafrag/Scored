import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useMotion } from '@/state/useMotion';
import type { Motion } from '@/theme/look';
import { useTheme } from '@/theme/theme';
import { festiveMode, useStore } from '@/state/store';
import { Festivities } from './Festivities';
import { T } from './Text';

const glide = Easing.bezier(0.65, 0, 0.15, 1);

/**
 * Opening animation. The splash "S" slides left and the rest of the word comes out from behind it,
 * a line sweeps underneath, then the whole thing opens into the app. Only movement and fades, all on the UI thread.
 */
export function Launch({ demo }: { demo?: Motion['opening'] }) {
  const theme = useTheme();
  const [gone, setGone] = useState(false);
  const [go, setGo] = useState(false);
  const [wordW, setWordW] = useState(0);
  const slide = useSharedValue(0);
  const line = useSharedValue(0);
  const exit = useSharedValue(0);
  const motion = useMotion();
  const kind = demo ?? motion.opening;
  const off = kind === 'off';
  const theme_ = useStore(festiveMode);
  // the Christmas openings can be picked, and the Christmas theme brings them by itself
  const festive = kind === 'snow' || kind === 'santa' ? kind : !demo && theme_ !== 'off' ? theme_ : null;
  const hold = festive ? 700 : 0;
  useEffect(() => {
    if (off && !demo) SplashScreen.hideAsync().catch(() => {});
  }, [off, demo]);

  // hold the splash until the first screen has had time to draw, so nothing stutters or plays unseen
  const reveal = () => {
    if (demo) return setGo(true);
    setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {}).finally(() => setTimeout(() => setGo(true), 150));
    }, 250);
  };

  useEffect(() => {
    if (!go || !wordW) return;
    slide.value = withTiming(1, { duration: 700, easing: glide });
    line.value = withDelay(420, withTiming(1, { duration: 520, easing: glide }));
    exit.value = withDelay(1350 + hold, withTiming(1, { duration: 420, easing: Easing.in(Easing.cubic) }));
    const t = setTimeout(() => setGone(true), 1850 + hold);
    return () => clearTimeout(t);
  }, [go, wordW, slide, line, exit, hold]);

  const MARK = 46; // visible width of the S once scaled
  const total = MARK + 4 + wordW;
  const sheet = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
  const reveals = kind === 'reveal' || kind === 'snow' || kind === 'santa';
  const entry = useAnimatedStyle(() => {
    const v = slide.value;
    if (kind === 'zoom') return { opacity: v, transform: [{ translateY: 0 }, { rotateZ: '0deg' }, { scale: 0.6 + 0.4 * v }] };
    if (kind === 'spin') return { opacity: v, transform: [{ translateY: 0 }, { rotateZ: `${(v - 1) * 180}deg` }, { scale: 0.5 + 0.5 * v }] };
    if (kind === 'drop') return { opacity: Math.min(1, v * 2), transform: [{ translateY: (v - 1) * 140 }, { rotateZ: '0deg' }, { scale: 1 }] };
    return { opacity: kind === 'fade' ? v : 1, transform: [{ translateY: 0 }, { rotateZ: '0deg' }, { scale: 1 }] };
  }, [kind]);
  const stage = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.35 * exit.value }] }));
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: (reveals ? slide.value : 1) * (-total / 2 + MARK / 2) }, { scale: 1 - 0.25 * (reveals ? slide.value : 1) }] }), [total, reveals]);
  const word = useAnimatedStyle(() => ({ opacity: reveals ? Math.min(1, slide.value * 1.6) : 1, transform: [{ translateX: reveals ? (slide.value - 1) * wordW : 0 }] }), [wordW, reveals]);
  const rule = useAnimatedStyle(() => ({ transform: [{ scaleX: line.value }] }));

  if (gone || off) return null;
  return (
    <Animated.View onLayout={reveal} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#06050C' }, sheet]}>
      {festive && go ? <Festivities sleigh={festive === 'santa'} /> : null}
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, stage]}>
        <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, entry]}>
        {/* the word is clipped just right of where the S ends up */}
        <View style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -total / 2 + MARK + 4, marginTop: -26, width: wordW || undefined, height: 52, overflow: 'hidden', opacity: wordW ? 1 : 0 }}>
          <Animated.View style={[{ flexDirection: 'row', alignSelf: 'flex-start' }, word]}>
            <View onLayout={(e) => setWordW(Math.ceil(e.nativeEvent.layout.width))}>
              <T k="display" numberOfLines={1} style={{ fontSize: 40, lineHeight: 50, fontStyle: 'italic', color: '#fff', paddingRight: 6 }}>cored</T>
            </View>
          </Animated.View>
        </View>
        <Animated.View style={mark}>
          <Image source={require('../../assets/splash-icon.png')} style={{ width: 160, height: 160 }} contentFit="contain" />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', top: '50%', marginTop: 34, width: total || 120, height: 3, borderRadius: 2, backgroundColor: theme.accent }, rule]} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
