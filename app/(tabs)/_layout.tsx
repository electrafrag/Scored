import React, { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { TopTabs } from 'expo-router/js-top-tabs';
import { useMotion } from '@/state/useMotion';
import { getState } from '@/state/store';
import { TabBar } from '@/ui/TabBar';
import { SwipePage } from '@/ui/SwipePage';

// the chosen start screen applies to a fresh launch only, never to a link or notification that opened a page
let started = false;

/** A native pager: pages follow the finger, and the bar's highlight slides along with them. */
export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const motion = useMotion();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (started) return;
    started = true;
    const to = getState().startTab;
    if (to !== 'index' && path === '/') router.navigate(`/${to}` as never);
  }, [path, router]);
  // Only Home and its neighbour are built at first, so launch stays quick; the rest follow once it has finished.
  const [distance, setDistance] = useState(1);
  useEffect(() => {
    // one tab at a time, so they never all build in the same moment
    const timers = [2600, 4200, 5800, 7400].map((ms, i) => setTimeout(() => setDistance(i + 2), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <TopTabs
      tabBarPosition="bottom"
      initialLayout={{ width }}
      tabBar={(p) => <TabBar {...p} />}
      screenLayout={({ children, route, navigation }) => <SwipePage index={navigation.getState().routes.findIndex((x: { key: string }) => x.key === route.key)}>{children}</SwipePage>}
      screenOptions={{ lazy: true, lazyPreloadDistance: distance, sceneStyle: { backgroundColor: 'transparent' }, animationEnabled: motion.tabs }}
    >
      <TopTabs.Screen name="index" />
      <TopTabs.Screen name="scores" />
      <TopTabs.Screen name="search" />
      <TopTabs.Screen name="scorium" />
      <TopTabs.Screen name="news" />
      <TopTabs.Screen name="profile" />
    </TopTabs>
  );
}
