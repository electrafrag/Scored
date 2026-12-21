import React, { useMemo } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { matchesFor, newsFor } from '@/data/espn';
import type { Match } from '@/data/types';
import { useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { LiveDot } from '@/ui/LiveDot';
import { LeagueGroup, groupByLeague } from '@/ui/LeagueGroup';
import { statusText } from '@/ui/MatchRow';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors } from '@/theme/tokens';

function greeting(name: string) {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${g}, ${name}` : g;
}

function HeroCard({ m }: { m: Match }) {
  const r = useRouter();
  const st = statusText(m);
  return (
    <Press onPress={() => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } })} style={{ width: 250 }}>
      <Glass variant="liquid" radius={28} interactive contentStyle={{ padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T k="micro" numberOfLines={1} style={{ flex: 1 }}>{m.league}</T>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {st.live && <LiveDot />}
            <T k="caption" style={{ color: st.live ? colors.live : colors.inkDim }}>{st.text}</T>
          </View>
        </View>
        {[{ t: m.home, s: m.homeScore }, { t: m.away, s: m.awayScore }].map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Img uri={x.t.logo} size={30} label={x.t.name} />
            <T k="headline" numberOfLines={1} style={{ flex: 1 }}>{x.t.name}</T>
            <T k="num" style={{ fontSize: 24 }}>{m.status === 'scheduled' ? '' : x.s ?? '-'}</T>
          </View>
        ))}
      </Glass>
    </Press>
  );
}

export default function Home() {
  const name = useStore((s) => s.name);
  const favTeams = useStore((s) => s.favTeams);
  const sport = useStore((s) => s.sport);
  const q = useAsync(() => matchesFor(sport === 'f1' ? 'football' : sport, new Date()), [sport], { pollMs: 30000 });
  const news = useAsync(() => newsFor(sport), [sport]);
  const r = useRouter();

  const all = q.data ?? [];
  const live = all.filter((m) => m.status === 'live' || m.status === 'halftime');
  const favNames = useMemo(() => new Set(favTeams.map((t) => t.name.toLowerCase())), [favTeams]);
  const mine = all.filter((m) => favNames.has(m.home.name.toLowerCase()) || favNames.has(m.away.name.toLowerCase()));
  const upcoming = all.filter((m) => m.status === 'scheduled').slice(0, 6);

  return (
    <Screen tabs onRefresh={() => { q.reload(); news.reload(); }} refreshing={false}>
      <T k="caption">{new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</T>
      <T k="display" style={{ marginTop: 2 }}>{greeting(name)}</T>

      {q.loading && !q.data ? (
        <View style={{ marginTop: 24 }}><SkeletonList rows={3} h={110} /></View>
      ) : q.error && !q.data ? (
        <View style={{ marginTop: 24 }}><ErrorCard message={q.error} onRetry={q.reload} /></View>
      ) : (
        <>
          {live.length > 0 && (
            <Section title="Live now">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
                {live.map((m) => <HeroCard key={m.id} m={m} />)}
              </ScrollView>
            </Section>
          )}
          {mine.length > 0 && (
            <Section title="Your teams">
              {groupByLeague(mine).map((g, i) => <LeagueGroup key={g.league} {...g} i={i} />)}
            </Section>
          )}
          {upcoming.length > 0 && (
            <Section title="Coming up today" right={<Press onPress={() => r.push('/scores')}><T k="caption" style={{ color: colors.violetSoft }}>All scores</T></Press>}>
              {groupByLeague(upcoming).map((g, i) => <LeagueGroup key={g.league} {...g} i={i} />)}
            </Section>
          )}
          {!live.length && !mine.length && !upcoming.length && (
            <Section title="Today">
              <Glass variant="frost" radius={24} contentStyle={{ padding: 20 }}>
                <T k="body">Nothing scheduled today. Check the Scores tab for upcoming days.</T>
              </Glass>
            </Section>
          )}
        </>
      )}

      {news.data && news.data.length > 0 && (
        <Section title="Headlines">
          <Animated.View entering={FadeInDown.duration(300)}>
            <Glass variant="frost" radius={26}>
              {news.data.slice(0, 5).map((n, i) => (
                <Press key={n.url} onPress={() => Linking.openURL(n.url)} scale={0.99}>
                  <View style={{ padding: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <T k="headline" numberOfLines={2}>{n.title}</T>
                  </View>
                </Press>
              ))}
            </Glass>
          </Animated.View>
        </Section>
      )}
    </Screen>
  );
}
