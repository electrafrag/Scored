import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { LEAGUES, leagueLogo } from '@/data/espnStats';
import { SPORTS } from '@/data/types';
import { useKept } from '@/state/useKept';
import { getState, patch, useStore } from '@/state/store';
import { Chips } from '@/ui/Chips';
import { setupNotifications } from '@/services/alerts';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { rgba, useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const appearance = useStore((s) => s.appearance);
  const [step, setStep] = useKept('start.step', 0);
  const [name, setName] = useState(getState().name); // kept in the store: changing theme redraws the app
  const [sport, setSport] = useKept('start.sport', getState().sport);
  const [leagues, setLeagues] = useKept<string[]>('start.leagues', ['eng.1', 'uefa.champions']);
  const last = 3;

  const next = async () => {
    if (step === last) {
      await setupNotifications().catch(() => {});
      patch({ name: name.trim(), sport, favLeagues: leagues, onboarded: true });
      return;
    }
    setStep(step + 1);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24, paddingHorizontal: 22 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: last + 1 }).map((_, i) => (
          <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= step ? theme.accentSoft : line(0.14) }} />
        ))}
      </View>
      <Animated.View key={step} entering={FadeInDown.duration(300)} exiting={FadeOut.duration(120)} style={{ flex: 1, marginTop: 48 }}>
        {step === 0 && (
          <>
            <T k="micro">Welcome to</T>
            <T k="display" style={{ fontSize: 56, lineHeight: 60, marginTop: 6 }}>Scored</T>
            <T k="body" style={{ marginTop: 14, fontSize: 16, lineHeight: 24 }}>Live scores, match centres, leagues, teams and players in one place.</T>
            <T k="micro" style={{ marginTop: 44 }}>What should we call you?</T>
            <Glass variant="liquid" radius={24} style={{ marginTop: 12 }} contentStyle={{ paddingHorizontal: 18, height: 56, justifyContent: 'center' }}>
              <TextInput value={name} onChangeText={(v) => { setName(v); patch({ name: v }); }} placeholder="Your name" placeholderTextColor={colors.inkFaint} style={{ color: colors.ink, fontFamily: font.medium, fontSize: 17 }} selectionColor={theme.accentSoft} />
            </Glass>
            <T k="micro" style={{ marginTop: 24, marginBottom: 10 }}>Theme</T>
            <Chips<'dark' | 'light' | 'system'> items={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'Follow phone' }]} value={appearance} onChange={(v) => patch({ appearance: v })} />
          </>
        )}
        {step === 1 && (
          <>
            <T k="title">Main sport</T>
            <T k="body" style={{ marginTop: 6 }}>You can switch any time on Scores.</T>
            <View style={{ gap: 12, marginTop: 28 }}>
              {SPORTS.map((s) => (
                <Press key={s.id} onPress={() => setSport(s.id)}>
                  <Glass variant="frost" radius={24} tint={sport === s.id ? 'accent' : undefined} contentStyle={{ padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <T k="headline" style={{ fontSize: 18, color: sport === s.id ? '#fff' : colors.ink }}>{s.label}</T>
                    {sport === s.id && <Check size={20} color="#fff" />}
                  </Glass>
                </Press>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <T k="title">Leagues you follow</T>
            <T k="body" style={{ marginTop: 6 }}>These show first. Star any other league or cup later.</T>
            <View style={{ gap: 10, marginTop: 24 }}>
              {LEAGUES.slice(0, 7).map((l) => {
                const on = leagues.includes(l.slug);
                return (
                  <Press key={l.slug} onPress={() => setLeagues(on ? leagues.filter((x) => x !== l.slug) : [...leagues, l.slug])}>
                    <Glass variant="flat" radius={20} tint={on ? 'accent' : undefined} contentStyle={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                      <Img uri={leagueLogo(l.slug)} size={30} label={l.name} />
                      <T k="headline" style={{ flex: 1, color: on ? '#fff' : colors.ink }}>{l.name}</T>
                      {on && <Check size={18} color="#fff" />}
                    </Glass>
                  </Press>
                );
              })}
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <T k="title">Stay in the game</T>
            <T k="body" style={{ marginTop: 10, fontSize: 16, lineHeight: 24 }}>Allow notifications to get goal, kick-off and full-time alerts for the teams you follow. Follow a team from its page and Scored will do the rest.</T>
          </>
        )}
      </Animated.View>
      <Press onPress={next}>
        <Glass variant="liquid" radius={28} tint={rgba(theme.accent, 0.9)} contentStyle={{ height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <T k="headline" style={{ fontSize: 16, color: '#fff' }}>{step === last ? 'Get started' : 'Continue'}</T>
        </Glass>
      </Press>
    </View>
  );
}
