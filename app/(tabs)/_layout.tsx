import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/ui/TabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(p) => <TabBar {...p} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, animation: 'fade' }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="scores" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="news" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
