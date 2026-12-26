import React from 'react';
import { Animated as RNAnimated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { Home, Goal, Radio, Search, Newspaper, User } from 'lucide-react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';
import { colors, line, scheme } from '@/theme/tokens';
import { rgba, useTheme } from '@/theme/theme';

const ICONS: Record<string, any> = { index: Home, scores: Radio, search: Search, scorium: Goal, news: Newspaper, profile: User };
const LABEL: Record<string, string> = { index: 'Home', scores: 'Scores', search: 'Search', scorium: 'Scorium', news: 'News', profile: 'Profile' };

function Tab({ name, focused, onPress }: { name: string; focused: boolean; onPress: () => void }) {
  const Icon = ICONS[name];
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: withTiming(focused ? -1 : 0, { duration: 180 }) }, { scale: withTiming(focused ? 1.05 : 1, { duration: 180 }) }] }));
  return (
    <Press onPress={onPress} haptic={false} style={{ flex: 1 }} scale={0.9}>
      <View style={{ height: 54, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ alignItems: 'center', gap: 2 }, a]}>
          <Icon size={21} color={focused ? '#fff' : colors.inkDim} strokeWidth={focused ? 2.3 : 1.9} />
          <T k="micro" style={{ fontSize: 9, letterSpacing: 0.3, textTransform: 'none', color: focused ? '#fff' : colors.inkFaint }}>{LABEL[name]}</T>
        </Animated.View>
      </View>
    </Press>
  );
}

export function TabBar({ state, emitter, navigateToTab, position }: MaterialTopTabBarProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const cell = width / state.routes.length;
  const pill = Math.min(62, cell - 2); // six tabs leave narrower cells
  const at = state.routes.map((_, i) => i);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 6 }}>
      <Glass kind="nav" variant="liquid" radius={34} interactive={false} contentStyle={{ padding: 6 }}>
        <View style={{ flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {cell > 0 ? (
            // one highlight that follows the pager while you drag
            <RNAnimated.View style={{ position: 'absolute', top: 4, left: (cell - pill) / 2, width: pill, height: 46, borderRadius: 23, backgroundColor: rgba(theme.accent, scheme === 'light' ? 0.92 : 0.4), borderWidth: 0.6, borderColor: line(0.28), transform: [{ translateX: position.interpolate({ inputRange: at, outputRange: at.map((i) => i * cell) }) }] }} />
          ) : null}
          {state.routes.map((route, i) => (
            <Tab
              key={route.key}
              name={route.name}
              focused={state.index === i}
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
      </Glass>
    </View>
  );
}
