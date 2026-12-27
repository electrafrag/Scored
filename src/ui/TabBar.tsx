import React from 'react';
import { Animated as RNAnimated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { Home, Goal, Radio, Search, Newspaper, User } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Glass } from './Glass';
import { Press } from './Press';
import { LiquidShape, useMusic } from './MusicBar';
import { T } from './Text';
import { colors, line, scheme } from '@/theme/tokens';
import { mix, rgba, useTheme } from '@/theme/theme';
import { useMotion } from '@/state/useMotion';

const ICONS: Record<string, any> = { index: Home, scores: Radio, search: Search, scorium: Goal, news: Newspaper, profile: User };
const LABEL: Record<string, string> = { index: 'Home', scores: 'Scores', search: 'Search', scorium: 'Scorium', news: 'News', profile: 'Profile' };

function Tab({ name, focused, onPress, grow }: { name: string; focused: boolean; onPress: () => void; grow: { scale: RNAnimated.AnimatedInterpolation<number>; lift: RNAnimated.AnimatedInterpolation<number> } | null }) {
  const Icon = ICONS[name];
  return (
    <Press onPress={onPress} haptic={false} style={{ flex: 1 }} scale={0.9}>
      <View style={{ height: 54, alignItems: 'center', justifyContent: 'center' }}>
        <RNAnimated.View style={{ alignItems: 'center', gap: 2, transform: grow ? [{ translateY: grow.lift }, { scale: grow.scale }] : [] }}>
          <Icon size={21} color={focused ? '#fff' : colors.inkDim} strokeWidth={focused ? 2.3 : 1.9} />
          <T k="micro" style={{ fontSize: 9, letterSpacing: 0.3, textTransform: 'none', color: focused ? '#fff' : colors.inkFaint }}>{LABEL[name]}</T>
        </RNAnimated.View>
      </View>
    </Press>
  );
}

export function TabBar({ state, emitter, navigateToTab, position }: MaterialTopTabBarProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const music = useMusic();
  // dark enough (or pale enough) for the icons to stay readable on any cover
  const liquid = mix(music.tint ?? theme.accent, scheme === 'light' ? '#FFFFFF' : '#000000', scheme === 'light' ? 0.55 : 0.4);
  const cell = width / state.routes.length;
  const pill = Math.min(62, cell - 2); // six tabs leave narrower cells
  const at = state.routes.map((_, i) => i);
  const { reduced } = useMotion();
  // halfway between two tabs the highlight stretches like a drop of liquid, then settles
  const halves = Array.from({ length: at.length * 2 - 1 }, (_, i) => i / 2);
  const stretch = (to: number) => position.interpolate({ inputRange: halves, outputRange: halves.map((h) => (!reduced && h % 1 ? to : 1)) });
  const grow = (i: number) => (reduced ? null : {
    scale: position.interpolate({ inputRange: at, outputRange: at.map((j) => (i === j ? 1.14 : 1)) }),
    lift: position.interpolate({ inputRange: at, outputRange: at.map((j) => (i === j ? -2 : 0)) }),
  });
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 6 }}>
      {/* the background is its own layer, so the liquid can replace the glass while music plays */}
      <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ padding: 6 }}>
        {music.playing && box.w ? <LiquidShape width={box.w} height={box.h} color={liquid} levels={music.levels} phase={music.phase} />
          : <Glass kind="nav" variant="liquid" radius={34} interactive={false} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} />}
        <View style={{ flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {cell > 0 ? (
            // one highlight that follows the pager while you drag
            <RNAnimated.View style={{ position: 'absolute', top: 4, left: (cell - pill) / 2, width: pill, height: 46, borderRadius: 23, backgroundColor: music.playing ? (scheme === 'light' ? rgba(mix(music.tint ?? theme.accent, '#000000', 0.25), 0.95) : 'rgba(255,255,255,0.2)') : rgba(theme.accent, scheme === 'light' ? 0.92 : 0.4), borderWidth: 0.6, borderColor: line(0.28), transform: [{ translateX: position.interpolate({ inputRange: at, outputRange: at.map((i) => i * cell) }) }, { scaleX: stretch(1.55) }, { scaleY: stretch(0.8) }] }} />
          ) : null}
          {state.routes.map((route, i) => (
            <Tab
              key={route.key}
              name={route.name}
              focused={state.index === i}
              grow={grow(i)}
              onPress={() => {
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (state.index !== i && !e.defaultPrevented) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  navigateToTab(route.key);
                }
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
