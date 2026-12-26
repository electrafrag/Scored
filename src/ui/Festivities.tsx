import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

const SNOW_FAR = require('../../assets/snow-far.png');
const SNOW_NEAR = require('../../assets/snow-near.png');
const SLEIGH = require('../../assets/sleigh.png');
const GLOW = require('../../assets/glow.png');

/** The Christmas part of the opening: red and green light, falling snow and, for Santa, the sleigh crossing over. */
export function Festivities({ sleigh }: { sleigh: boolean }) {
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!w) return;
    const a = Animated.timing(t, { toValue: 1, duration: 2500, easing: Easing.linear, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [t, w]);
  const sheet = (source: number, fall: number, opacity: number) => (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: w, opacity, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-h, -h + h * fall] }) }] }}>
      <Image source={source} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />
      <Image source={source} resizeMode="stretch" fadeDuration={0} style={{ width: w, height: h }} />
    </Animated.View>
  );
  const sw = w * 0.7;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {w ? (
        <>
          <Image source={GLOW} tintColor={sleigh ? '#24399A' : '#C8102E'} resizeMode="stretch" style={{ position: 'absolute', width: w * 1.6, height: w * 1.6, left: -w * 0.8, top: -w * 0.6, opacity: 0.8 }} />
          <Image source={GLOW} tintColor={sleigh ? '#B3122B' : '#0F7B3F'} resizeMode="stretch" style={{ position: 'absolute', width: w * 1.6, height: w * 1.6, left: w * 0.2, top: h - w, opacity: 0.8 }} />
          {sheet(SNOW_FAR, 0.45, 0.6)}
          {sheet(SNOW_NEAR, 0.8, 0.9)}
          {sleigh ? (
            <Animated.Image
              source={SLEIGH}
              style={{ position: 'absolute', left: 0, top: h * 0.22, width: sw, height: sw * (170 / 640), transform: [{ translateX: t.interpolate({ inputRange: [0, 0.85, 1], outputRange: [-sw, w, w] }) }, { translateY: t.interpolate({ inputRange: [0, 0.4, 0.85, 1], outputRange: [20, -14, -30, -30] }) }] }}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}
