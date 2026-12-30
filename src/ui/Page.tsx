import React, { useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { ScrollView as Sideways } from 'react-native-gesture-handler';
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

/** The section bar every detail page shares: plain words with a line under the chosen one. */
export function PageTabs<V extends string>({ items, value, onChange }: { items: PageTab<V>[]; value: V; onChange: (v: V) => void }) {
  const theme = useTheme();
  const scroller = useRef<React.ComponentRef<typeof Sideways>>(null);
  const spots = useRef<Partial<Record<V, number>>>({});
  return (
    <Sideways ref={scroller} horizontal showsHorizontalScrollIndicator={false} style={{ borderBottomWidth: 0.5, borderColor: line(0.12) }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 8 }}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <View key={it.id} style={{ flexGrow: 1 }} onLayout={(e) => { spots.current[it.id] = e.nativeEvent.layout.x; }}>
            <Press
              onPress={() => {
                onChange(it.id);
                scroller.current?.scrollTo({ x: Math.max(0, (spots.current[it.id] ?? 0) - 90), animated: true });
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <View style={{ alignItems: 'center', paddingHorizontal: 12, paddingTop: 12 }}>
                <T k="headline" numberOfLines={1} style={{ fontSize: 13.5, color: on ? colors.ink : colors.inkDim }}>{it.label}</T>
                <View style={{ alignSelf: 'stretch', height: 3, marginTop: 9, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: on ? theme.accent : 'transparent' }} />
              </View>
            </Press>
          </View>
        );
      })}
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
  return (
    <View style={{ flex: 1, backgroundColor: black ? base : undefined }}>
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
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={tabs ? [1] : undefined}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <Refresh onRefresh={onRefresh} /> : undefined}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        <View onLayout={(e) => setHeroHeight(Math.round(e.nativeEvent.layout.height))} style={{ paddingHorizontal: 16, paddingBottom: 6 }}>{hero}</View>
        {tabs && tab !== undefined && onTab ? (
          <View>
            <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: base, opacity: stuck }} />
            <PageTabs items={tabs} value={tab} onChange={onTab} />
          </View>
        ) : null}
        <View style={{ paddingHorizontal: 14, paddingTop: 12 }}>{children}</View>
      </Animated.ScrollView>
    </View>
  );
}

