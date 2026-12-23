import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Home, Radio, Search, Newspaper, User } from 'lucide-react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';
import { colors } from '@/theme/tokens';
import { rgba, useTheme } from '@/theme/theme';

const ICONS: Record<string, any> = { index: Home, scores: Radio, search: Search, news: Newspaper, profile: User };
const LABEL: Record<string, string> = { index: 'Home', scores: 'Scores', search: 'Search', news: 'News', profile: 'Profile' };

function Tab({ name, focused, onPress }: { name: string; focused: boolean; onPress: () => void }) {
  const Icon = ICONS[name];
  const theme = useTheme();
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: withTiming(focused ? -1 : 0, { duration: 180 }) }, { scale: withTiming(focused ? 1.05 : 1, { duration: 180 }) }] }));
  const bg = useAnimatedStyle(() => ({ opacity: withTiming(focused ? 1 : 0, { duration: 200 }), transform: [{ scale: withTiming(focused ? 1 : 0.85, { duration: 200 }) }] }));
  return (
    <Press onPress={onPress} haptic={false} style={{ flex: 1 }} scale={0.9}>
      <View style={{ height: 54, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 62, height: 46, borderRadius: 23, backgroundColor: rgba(theme.accent, 0.4), borderWidth: 0.6, borderColor: 'rgba(255,255,255,0.28)' }, bg]} />
        <Animated.View style={[{ alignItems: 'center', gap: 2 }, a]}>
          <Icon size={21} color={focused ? '#fff' : colors.inkDim} strokeWidth={focused ? 2.3 : 1.9} />
          <T k="micro" style={{ fontSize: 9, letterSpacing: 0.3, textTransform: 'none', color: focused ? '#fff' : colors.inkFaint }}>{LABEL[name]}</T>
        </Animated.View>
      </View>
    </Press>
  );
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 6 }}>
      <Glass variant="liquid" radius={34} interactive={false} contentStyle={{ flexDirection: 'row', padding: 6 }}>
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
      </Glass>
    </View>
  );
}
