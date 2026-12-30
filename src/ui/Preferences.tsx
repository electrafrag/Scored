import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUp, Star, Users } from 'lucide-react-native';
import { leagueDirectory, TOP_FOOTBALL } from '@/data/leagues';
import { SPORTS, type Sport } from '@/data/types';
import { patch, toggleLeague, useStore, type State } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { orderSports } from '@/state/useSports';
import { tap } from '@/services/haptics';
import { useTheme } from '@/theme/theme';
import { colors } from '@/theme/tokens';
import { Chips } from './Chips';
import { Img } from './Img';
import { Press } from './Press';
import { Section } from './Screen';
import { Group, SettingsRow } from './SettingsRow';
import { T } from './Text';

const Note = ({ children }: { children: string }) => <T k="caption" style={{ marginTop: 10, marginHorizontal: 4 }}>{children}</T>;

/** How the app behaves, and what it puts in front of you. Everything here applies at once. */
export function Preferences() {
  const r = useRouter();
  const theme = useTheme();
  const density = useStore((s) => s.density);
  const haptics = useStore((s) => s.haptics);
  const refresh = useStore((s) => s.refresh);
  const startTab = useStore((s) => s.startTab);
  const motion = useStore((s) => s.motion);
  const chosen = useStore((s) => s.sports);
  const sport = useStore((s) => s.sport);
  const favLeagues = useStore((s) => s.favLeagues);
  const favTeams = useStore((s) => s.favTeams);
  const dir = useAsync(leagueDirectory, [], { keep: 'leagues' });
  const shown = orderSports(chosen).map((s) => s.id);

  const setSports = (next: Sport[]) => patch({ sports: next, sport: next.includes(sport) ? sport : next[0] });
  const toggleSport = (id: Sport, on: boolean) => {
    const next = on ? [...shown, id] : shown.filter((x) => x !== id);
    if (next.length) setSports(next);
  };
  const first = (id: Sport) => setSports([id, ...shown.filter((x) => x !== id)]);
  const leagues = [...new Set([...favLeagues, ...TOP_FOOTBALL.slice(0, 10)])].flatMap((slug) => dir.data?.find((l) => l.slug === slug) ?? []);

  return (
    <>
      <Section title="Spacing">
        <Chips<State['density']> items={[{ id: 'compact', label: 'Compact' }, { id: 'comfortable', label: 'Comfortable' }, { id: 'roomy', label: 'Roomy' }]} value={density} onChange={(v) => patch({ density: v })} />
        <Note>How tall match rows are on every list.</Note>
      </Section>
      <Section title="Animation strength">
        <Chips<'full' | 'subtle'> items={[{ id: 'full', label: 'Full' }, { id: 'subtle', label: 'Subtle' }]} value={motion.intensity} onChange={(v) => patch({ motion: { ...motion, intensity: v } })} />
        <View style={{ marginTop: 10 }}>
          <Chips<'system' | 'on' | 'off'> items={[{ id: 'system', label: 'Follow phone' }, { id: 'on', label: 'Reduce motion' }, { id: 'off', label: 'Always animate' }]} value={motion.reduce} onChange={(v) => patch({ motion: { ...motion, reduce: v } })} />
        </View>
      </Section>
      <Section title="Vibration">
        <Chips<State['haptics']> items={[{ id: 'full', label: 'Every tap' }, { id: 'light', label: 'Important only' }, { id: 'off', label: 'Off' }]} value={haptics} onChange={(v) => { patch({ haptics: v }); tap('light'); }} />
      </Section>
      <Section title="Live updates">
        <Chips<State['refresh']> items={[{ id: 'fast', label: 'Faster' }, { id: 'normal', label: 'Normal' }, { id: 'saver', label: 'Save data' }, { id: 'off', label: 'Manual' }]} value={refresh} onChange={(v) => patch({ refresh: v })} />
        <Note>How often open scores refresh by themselves. With Manual, pull down to refresh.</Note>
      </Section>
      <Section title="Open the app on">
        <Chips<State['startTab']> items={[{ id: 'index', label: 'Home' }, { id: 'scores', label: 'Scores' }, { id: 'news', label: 'News' }]} value={startTab} onChange={(v) => patch({ startTab: v })} />
      </Section>
      <Section title="Sports">
        <Group>
          {[...shown, ...SPORTS.map((s) => s.id).filter((id) => !shown.includes(id))].map((id) => {
            const on = shown.includes(id);
            const at = shown.indexOf(id);
            return (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <SettingsRow label={SPORTS.find((s) => s.id === id)!.label} value={on} onValue={(v) => toggleSport(id, v)} />
                </View>
                <Press onPress={() => first(id)} disabled={!on || at === 0} accessibilityLabel={`Put ${id} first`} style={{ paddingHorizontal: 14, paddingVertical: 10, opacity: on && at > 0 ? 1 : 0.25 }}>
                  <ArrowUp size={17} color={colors.ink} />
                </Press>
              </View>
            );
          })}
        </Group>
        <Note>Hidden sports leave Scores and News. The arrow moves a sport to the front.</Note>
      </Section>
      <Section title="Leagues you follow">
        <Group>
          {leagues.map((l) => {
            const on = favLeagues.includes(l.slug);
            return (
              <Press key={l.slug} onPress={() => toggleLeague(l.slug)} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 50 }}>
                  <Img uri={l.logo} size={24} label={l.name} />
                  <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{l.name}</T>
                  <Star size={17} color={on ? theme.accentSoft : colors.inkFaint} fill={on ? theme.accentSoft : 'transparent'} />
                </View>
              </Press>
            );
          })}
        </Group>
        <Note>Followed leagues come first on Home and Scores.</Note>
      </Section>
      <Section title="Teams and players">
        <Group>
          <SettingsRow Icon={Users} label="Manage who you follow" detail={favTeams.length ? `${favTeams.length} ${favTeams.length === 1 ? 'team' : 'teams'}` : 'No teams yet'} onPress={() => r.push('/following')} />
        </Group>
      </Section>
    </>
  );
}
