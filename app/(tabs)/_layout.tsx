import React from 'react';
import { View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TabBar } from '@/ui/TabBar';

const ORDER = ['/', '/scores', '/search', '/news', '/profile'];

export default function TabsLayout() {
  const path = usePathname();
  const router = useRouter();
  // swipe left for the next tab in the bar, right for the previous one; vertical scrolling wins otherwise
  const swipe = Gesture.Pan()
    .activeOffsetX([-28, 28])
    .failOffsetY([-18, 18])
    .runOnJS(true)
    .onEnd((e) => {
      const at = ORDER.indexOf(path);
      const far = Math.abs(e.translationX) > 70 || Math.abs(e.velocityX) > 700;
      const next = at + (e.translationX < 0 ? 1 : -1);
      if (at >= 0 && far && ORDER[next]) router.navigate(ORDER[next] as never);
    });

  return (
    <GestureDetector gesture={swipe}>
      <View style={{ flex: 1 }} collapsable={false}>
        <Tabs
          tabBar={(p) => <TabBar {...p} />}
          screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, animation: 'shift' }}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="scores" />
          <Tabs.Screen name="search" />
          <Tabs.Screen name="news" />
          <Tabs.Screen name="profile" />
        </Tabs>
      </View>
    </GestureDetector>
  );
}
