import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Database, GitCompare, Globe, Info, Target, Trophy, Users, UserRound, Layers, LayoutDashboard, Palette, Square, Star, Wind } from 'lucide-react-native';
import { leagueName } from '@/data/espnStats';
import { leagueDirectory } from '@/data/leagues';
import { patch, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { Screen, Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Group, SettingsRow } from '@/ui/SettingsRow';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { colors, line } from '@/theme/tokens';

export default function Profile() {
  const r = useRouter();
  const s = useStore((x) => x);
  const unread = s.notices.filter((n) => !n.read).length;
  const theme = useTheme();
  const dir = useAsync(leagueDirectory, []);
  const competitionName = (slug: string) => dir.data?.find((l) => l.slug === slug)?.name ?? leagueName(slug);
  const competitionLogo = (slug: string) => dir.data?.find((l) => l.slug === slug)?.logo;

  return (
    <Screen title={s.name || 'Profile'} subtitle="Scored" tabs>
      <Section title="Following">
        <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 14 }}>
          {s.favTeams.length === 0 && s.favPlayers.length === 0 && s.favLeagues.length === 0 ? (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Star size={18} color={colors.inkDim} />
              <T k="body" style={{ flex: 1 }}>Follow a competition, team or player and they appear here. Followed teams drive your alerts.</T>
            </View>
          ) : (
            <>
              {s.favLeagues.map((slug) => (
                <Press key={slug} onPress={() => r.push({ pathname: '/league/[id]', params: { id: slug } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Img uri={competitionLogo(slug)} size={30} label={competitionName(slug)} />
                    <T k="headline" numberOfLines={1} style={{ flex: 1 }}>{competitionName(slug)}</T>
                  </View>
                </Press>
              ))}
              {s.favTeams.map((t) => (
                <Press key={String(t.id)} onPress={() => r.push({ pathname: '/team/[id]', params: { id: String(t.id), league: t.league ?? 'all' } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Img uri={t.logo} size={30} label={t.name} />
                    <T k="headline" numberOfLines={1} style={{ flex: 1 }}>{t.name}</T>
                  </View>
                </Press>
              ))}
              {s.favPlayers.map((p) => (
                <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: p.sport === 'basketball' ? { id: String(p.id), sport: p.sport, league: p.league ?? 'nba' } : { id: String(p.id) } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <PlayerImg name={p.name} direct={p.photo} sport={p.sport} size={30} />
                    <T k="headline" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
                  </View>
                </Press>
              ))}
            </>
          )}
        </Glass>
      </Section>

      <Section title={`Notifications${unread ? ` · ${unread} new` : ''}`} right={s.notices.length ? <Press onPress={() => patch({ notices: s.notices.map((n) => ({ ...n, read: true })) })}><T k="caption" style={{ color: theme.accentSoft }}>Mark read</T></Press> : undefined}>
        <Glass variant="frost" radius={26}>
          {s.notices.length === 0 ? (
            <View style={{ padding: 18, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Bell size={18} color={colors.inkDim} />
              <T k="body" style={{ flex: 1 }}>No alerts yet.</T>
            </View>
          ) : (
            s.notices.slice(0, 8).map((n, i) => (
              <View key={n.id} style={{ padding: 14, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                <T k="caption" style={{ color: n.read ? colors.inkDim : theme.accentSoft }}>{n.title} · {new Date(n.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
                <T k="headline" style={{ marginTop: 2 }}>{n.body}</T>
              </View>
            ))
          )}
        </Glass>
      </Section>

      <Section title="Play and tools">
        <Group>
          <SettingsRow Icon={Target} label="Predictions" onPress={() => r.push('/predictions' as never)} />
          <SettingsRow Icon={Users} label="Friends league" detail="Compete on predictions" onPress={() => r.push('/friends' as never)} />
          <SettingsRow Icon={UserRound} label="Followed players" detail="Their matches and news" onPress={() => r.push('/following' as never)} />
          <SettingsRow Icon={Trophy} label="Your season" detail="Recap you can share" onPress={() => r.push('/recap' as never)} />
          <SettingsRow Icon={GitCompare} label="Compare" detail="Two players or two teams" onPress={() => r.push('/compare' as never)} />
        </Group>
      </Section>

      <Section title="Settings">
        <Group>
          {([['language', 'Language', Globe], ['appearance', 'Appearance', Palette], ['cards', 'Card styles', Square], ['motion', 'Animations', Wind], ['layout', 'Layouts', LayoutDashboard], ['presets', 'Presets', Layers], ['notifications', 'Notifications', Bell], ['data', 'Data and backup', Database], ['about', 'About and updates', Info]] as const).map(([section, label, Icon]) => (
            <SettingsRow key={section} Icon={Icon} label={label} onPress={() => r.push({ pathname: '/settings/[section]', params: { section } } as never)} />
          ))}
        </Group>
      </Section>
    </Screen>
  );
}
