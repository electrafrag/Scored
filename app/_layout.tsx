import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { Backdrop } from '@/ui/Backdrop';
import { TopScrim } from '@/ui/TopScrim';
import { Launch } from '@/ui/Launch';
import { UpdatePrompt } from '@/ui/UpdatePrompt';
import { getState, hydrate, useStore } from '@/state/store';
import { newsFor } from '@/data/espn';
import { prune } from '@/data/cache';
import { useScheme } from '@/theme/theme';
import { applyScheme, colors } from '@/theme/tokens';
import { applyLanguage } from '@/i18n';
import { useMotion } from '@/state/useMotion';
import { registerBackgroundAlerts, setupNotifications } from '@/services/alerts';
import { syncNative } from '@/services/native';
import { OfflineNote } from '@/ui/OfflineNote';

export { CrashScreen as ErrorBoundary } from '@/ui/CrashScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  'use no memo'; // sets the palette and language while rendering
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Archivo_500Medium, Archivo_700Bold });
  const ready = useStore((s) => s.ready);
  const onboarded = useStore((s) => s.onboarded);
  const segments = useSegments();
  const router = useRouter();
  const motion = useMotion();
  // set before anything below renders, so every screen reads the right palette
  const scheme = useScheme();
  applyScheme(scheme);
  const lang = useStore((s) => s.lang);
  applyLanguage(lang);
  const teams = useStore((s) => s.favTeams);
  const alerts = useStore((s) => s.alerts);
  const liveAlerts = useStore((s) => s.liveAlerts);
  // the widget and the live alerts keep their own copy of who is followed
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(syncNative, 3000);
    return () => clearTimeout(t);
  }, [ready, teams, alerts, liveAlerts]);

  useEffect(() => {
    hydrate().then(() => {
      if (getState().onboarded) setupNotifications().catch(() => {}); // new users are asked at the end of the introduction
      registerBackgroundAlerts().catch(() => {});
      // once the first screen is up: tidy old saved data and have headlines ready for the News tab
      setTimeout(() => {
        prune();
        newsFor(getState().sport).catch(() => {});
      }, 2500);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) router.replace('/onboarding');
    if (onboarded && inOnboarding) router.replace('/');
  }, [ready, onboarded, segments, router]);

  if (!fontsLoaded || !ready) return <View style={{ flex: 1, backgroundColor: '#06050C' }} />;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <View style={styles.root}>
          <View key={`${scheme}${lang}`} style={[styles.root, { backgroundColor: colors.base }]}>
            <Backdrop />
            <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: 'transparent' },
                animation: ({ slide: 'slide_from_right', ios: 'ios_from_right', left: 'slide_from_left', bottom: 'slide_from_bottom', rise: 'fade_from_bottom', fade: 'fade', none: 'none' } as const)[motion.transition],
                animationDuration: 260 * motion.scale,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: motion.transition === 'none' ? 'none' : 'fade' }} />
              <Stack.Screen name="onboarding" options={{ animation: motion.transition === 'none' ? 'none' : 'fade' }} />
            </Stack>
            <TopScrim />
            <OfflineNote />
          </View>
          <UpdatePrompt />
          <Launch />
          </View>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#06050C' } });
