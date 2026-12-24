import React from 'react';
import { useWindowDimensions } from 'react-native';
import { TopTabs } from 'expo-router/js-top-tabs';
import { useMotion } from '@/state/useMotion';
import { TabBar } from '@/ui/TabBar';

/** A native pager: pages follow the finger, and the bar's highlight slides along with them. */
export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const motion = useMotion();
  return (
    <TopTabs
      tabBarPosition="bottom"
      initialLayout={{ width }}
      tabBar={(p) => <TabBar {...p} />}
      screenOptions={{ lazy: true, lazyPreloadDistance: 1, sceneStyle: { backgroundColor: 'transparent' }, animationEnabled: motion.tabs }}
    >
      <TopTabs.Screen name="index" />
      <TopTabs.Screen name="scores" />
      <TopTabs.Screen name="search" />
      <TopTabs.Screen name="news" />
      <TopTabs.Screen name="profile" />
    </TopTabs>
  );
}
