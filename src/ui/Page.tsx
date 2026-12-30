import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import Reanimated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useMotion } from '@/state/useMotion';
import { DUR } from '@/theme/motion';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Gesture, GestureDetector, ScrollView as Sideways } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, type BlackPage } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { useCover } from './cover';
import { MatchBackdrop, matchBase } from './MatchBackdrop';
import type { Tint } from './pageLook';
import { Press } from './Press';
import { BackButton, Refresh } from './Screen';
import { T } from './Text';

export type PageTab<V extends string> = { id: V; label: string };

const CURVE = Easing.bezier(0.22, 1, 0.36, 1);

/** The section bar every detail page shares: plain words with a line under the chosen one. */
export function PageTabs<V extends string>({ items, value, onChange }: { items: PageTab<V>[]; value: V; onChange: (v: V) => void }) {
  const theme = useTheme();
  const scroller = useRef<React.ComponentRef<typeof Sideways>>(null);
  const spots = useRef<Partial<Record<V, { x: number; width: number }>>>({});
  const [measured, setMeasured] = useState(0);
  const { reduced, scale } = useMotion();
  const x = useSharedValue(0);
  const w = useSharedValue(0);

  // the underline travels to the chosen section, and the bar keeps it in view, tapped or swiped to
  useEffect(() => {
    const at = spots.current[value];
    if (!at) return;
    const go = (to: number) => (reduced || w.value === 0 ? to : withTiming(to, { duration: DUR.base * scale, easing: CURVE }));
    x.value = go(at.x + 12);
    w.value = go(at.width - 24);
    scroller.current?.scrollTo({ x: Math.max(0, at.x - 90), animated: !reduced });
  }, [value, measured, reduced, scale, x, w]);
  const bar = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: x.value }] }));

  return (
    <Sideways ref={scroller} horizontal showsHorizontalScrollIndicator={false} style={{ borderBottomWidth: 0.5, borderColor: line(0.12) }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 8 }}>
      <View style={{ flexDirection: 'row', flexGrow: 1 }}>
        {items.map((it) => {
          const on = it.id === value;
          return (
            <View
              key={it.id}
              style={{ flexGrow: 1 }}
              onLayout={(e) => {
                const { x: at, width } = e.nativeEvent.layout;
                const old = spots.current[it.id];
                if (old && old.x === at && old.width === width) return;
                spots.current[it.id] = { x: at, width };
                setMeasured((n) => n + 1);
              }}
            >
              <Press onPress={() => onChange(it.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <View style={{ alignItems: 'center', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 12 }}>
                  <T k="headline" numberOfLines={1} style={{ fontSize: 13.5, color: on ? colors.ink : colors.inkDim }}>{it.label}</T>
                </View>
              </Press>
            </View>
          );
        })}
        <Reanimated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: theme.accent }, bar]} />
      </View>
    </Sideways>
  );
}

type Props<V extends string> = {
  page: BlackPage;
  tint?: Tint;
  right?: React.ReactNode;
  compact?: React.ReactNode; // takes the top bar once the hero has scrolled away
  hero?: React.ReactNode;
  tabs?: PageTab<V>[];
  tab?: V;
  onTab?: (v: V) => void;
  onRefresh?: () => void;
  children: React.ReactNode;
};

/**
 * One frame for matches, competitions, teams and players: the colours of whatever is open at the
 * top, a hero, a section bar that stays in reach, and the chosen section underneath.
 */
export function Page<V extends string>({ page, tint, right, compact, hero, tabs, tab, onTab, onRefresh, children }: Props<V>) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const black = useStore((s) => s.black[page]);
  useCover(black);
  const y = useRef(new Animated.Value(0)).current;
  const onScroll = useRef(Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })).current;
  const [heroHeight, setHeroHeight] = useState(180);
  const base = black ? matchBase() : theme.base;
  const fade = (from: number, to: number) => y.interpolate({ inputRange: [from, Math.max(from + 1, to)], outputRange: [0, 1], extrapolate: 'clamp' });
  const stuck = fade(heroHeight - 40, heroHeight);
  const left = tint?.[0] ?? theme.colors[0];
  const right_ = tint?.[1] ?? theme.colors[1];
  // a sideways swipe moves to the next section; upright scrolling and the sideways lists keep their own touches
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-28, 28])
    .failOffsetY([-16, 16])
    .onEnd((e) => {
      if (!tabs || !onTab || (Math.abs(e.translationX) < 60 && Math.abs(e.velocityX) < 600)) return;
      const next = tabs[tabs.findIndex((t) => t.id === tab) + (e.translationX < 0 ? 1 : -1)];
      if (next) onTab(next.id);
    });
  return (
    <View style={{ flex: 1, backgroundColor: black ? base : undefined }}>
      {black ? (
        // a faint, still wash of the same colours, so the glass cards further down have something to bend
        <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id="pagewash" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={left} stopOpacity="0.16" />
              <Stop offset="0.5" stopColor={left} stopOpacity="0.04" />
              <Stop offset="1" stopColor={right_} stopOpacity="0.18" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#pagewash)" />
        </Svg>
      ) : null}
      {black ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: [{ translateY: Animated.multiply(y, -1) }] }}>
          <MatchBackdrop home={tint?.[0] ?? theme.colors[0]} away={tint?.[1] ?? theme.colors[1]} height={insets.top + 330} />
        </Animated.View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8 }}>
        <BackButton />
        <Animated.View style={{ flex: 1, opacity: stuck }}>{compact}</Animated.View>
        {right ?? <View style={{ width: 44 }} />}
      </View>
      <GestureDetector gesture={swipe}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={tabs ? [1] : undefined}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <Refresh onRefresh={onRefresh} /> : undefined}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 32 }}
      >
        <View onLayout={(e) => setHeroHeight(Math.round(e.nativeEvent.layout.height))} style={{ paddingHorizontal: 16, paddingBottom: 6 }}>{hero}</View>
        {tabs && tab !== undefined && onTab ? (
          <View>
            <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: base, opacity: stuck }} />
            <PageTabs items={tabs} value={tab} onChange={onTab} />
          </View>
        ) : null}
        <View style={{ flexGrow: 1, paddingHorizontal: 14, paddingTop: 12 }}>{children}</View>
      </Animated.ScrollView>
      </GestureDetector>
    </View>
  );
}

