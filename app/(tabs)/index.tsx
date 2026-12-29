import React, { useMemo } from 'react';
import { Linking, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { matchesFor, newsFor, savedMatches } from '@/data/espn';
import { Group, followsTeam, groupMatches, isLive } from '@/data/order';
import type { Match } from '@/data/types';
import { patch, setChristmas, useStore } from '@/state/store';
import type { SectionId } from '@/theme/look';
import { useAsync } from '@/state/useAsync';
import { StaleNote } from '@/ui/StaleNote';
import { Screen, Section } from '@/ui/Screen';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Enter } from '@/ui/Enter';
import { LiveDot } from '@/ui/LiveDot';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { statusText } from '@/ui/MatchRow';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { Discover } from '@/ui/Discover';
import { useTheme } from '@/theme/theme';
import { CalendarDays, Search, Settings2, Sparkles, Sun, Moon, Trophy } from 'lucide-react-native';
import { TabHero } from '@/ui/TabHero';
import { Pop } from '@/ui/Motion';
import { colors, line } from '@/theme/tokens';

function greeting(name: string) {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${g}, ${name}` : g;
}

const SHORTCUTS = [
  { label: 'Scores', path: '/scores', Icon: CalendarDays, tint: '#22C55E' },
  { label: 'Scorium', path: '/scorium', Icon: Trophy, tint: '#F59E0B' },
  { label: 'Search', path: '/search', Icon: Search, tint: '#3B82F6' },
  { label: 'Themes', path: '/settings/appearance', Icon: Settings2, tint: '#8B5CF6' },
];

function HeroCard({ m, small }: { m: Match; small: boolean }) {
  const r = useRouter();
  const st = statusText(m);
  return (
    <Press onPress={() => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } })} style={{ width: small ? 180 : 250 }}>
      <Glass kind="match" variant="liquid" radius={28} interactive contentStyle={{ padding: small ? 12 : 18, gap: small ? 8 : 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          {m.leagueLogo ? <Img uri={m.leagueLogo} size={16} label={m.league} /> : null}
          <T k="micro" numberOfLines={1} style={{ flex: 1 }}>{m.league}</T>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {st.live && <LiveDot />}
            <T k="caption" style={{ color: st.live ? colors.live : colors.inkDim }}>{st.text}</T>
          </View>
        </View>
        {[{ t: m.home, s: m.homeScore }, { t: m.away, s: m.awayScore }].map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Img uri={x.t.logo} size={small ? 20 : 30} label={x.t.name} />
            <T k="headline" numberOfLines={1} style={{ flex: 1 }}>{x.t.name.length > (small ? 10 : 15) ? x.t.short ?? x.t.name : x.t.name}</T>
            <T k="num" style={{ fontSize: small ? 18 : 24 }}>{m.status === 'scheduled' ? '' : x.s ?? '-'}</T>
          </View>
        ))}
      </Glass>
    </Press>
  );
}

export default function Home() {
  const name = useStore((s) => s.name);
  const favTeams = useStore((s) => s.favTeams);
  const favLeagues = useStore((s) => s.favLeagues);
  const sport = useStore((s) => s.sport);
  const layout = useStore((s) => s.home);
  const xmas = useStore((s) => !!s.beforeXmas);
  const offerXmas = useStore((s) => !s.xmasOffered && new Date().getMonth() === 11);
  const theme = useTheme();
  const r = useRouter();
  const feed = sport === 'basketball' ? 'basketball' : 'football';
  const focused = useIsFocused();
  const q = useAsync(async () => ({ feed, list: await matchesFor(feed, new Date()) }), [feed], {
    pollMs: focused ? 45000 : undefined, // only the screen you are looking at keeps refreshing
    saved: async () => {
      const list = await savedMatches(feed);
      return list?.length ? { feed, list } : null;
    },
  });
  const news = useAsync(() => newsFor(sport), [sport]);
  const all = q.data?.feed === feed ? q.data.list : null;

  const { live, mine, upcoming } = useMemo(() => {
    const groups = groupMatches(all ?? [], favLeagues, favTeams);
    const ours = groupMatches((all ?? []).filter((m) => followsTeam(m, favTeams)), favLeagues, favTeams);
    // The next kick-offs, followed and big competitions first.
    let room = 8;
    const next: Group[] = [];
    for (const g of groups) {
      if (room <= 0) break;
      const items = g.items.filter((m) => m.status === 'scheduled' && !m.off && !followsTeam(m, favTeams)).slice(0, Math.min(room, 4));
      if (!items.length) continue;
      next.push({ ...g, items });
      room -= items.length;
    }
    return { live: groups.flatMap((g) => g.items).filter(isLive).slice(0, 10), mine: ours, upcoming: next };
  }, [all, favLeagues, favTeams]);

  const openLeague = (g: Group) => (g.sport === 'football' && g.slug ? () => r.push({ pathname: '/league/[id]', params: { id: g.slug! } }) : undefined);
  const groupList = (groups: Group[]) => groups.map((g, i) => <LeagueGroup key={g.key} title={g.title} logo={g.logo} items={g.items} live={g.live} i={i} onOpen={openLeague(g)} />);
  const allScores = (
    <Press onPress={() => r.push('/scores')} hitSlop={10}>
      <T k="caption" style={{ color: theme.accentSoft }}>All scores</T>
    </Press>
  );

  const sections = layout.sections.filter((x) => !x.hidden).map((x) => x.id);
  const liveShown = live.length > 0 && sections.includes('live');
  const blocks: Record<SectionId, React.ReactNode> = {
    live: live.length > 0 && (
      <Section title="Live now" right={allScores}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
          {live.map((m) => <HeroCard key={m.id} m={m} small={layout.liveSize === 'compact'} />)}
        </ScrollView>
      </Section>
    ),
    discover: (
      <Section title="Discover">
        <Discover next={upcoming.flatMap((g) => g.items)} news={news.data ?? []} focused={focused} />
      </Section>
    ),
    mine: mine.length > 0 && <Section title="Your teams">{groupList(mine)}</Section>,
    upcoming: upcoming.length > 0 && <Section title="Coming up today" right={liveShown ? undefined : allScores}>{groupList(upcoming)}</Section>,
    headlines: news.data && news.data.length > 0 && (
      <Section title="Headlines">
        <Enter>
          <Glass kind="news" variant="frost" radius={26}>
            {news.data.slice(0, layout.headlines).map((n, i) => (
              <Press key={n.url} onPress={() => Linking.openURL(n.url)} scale={0.99}>
                <View style={{ padding: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                  <T k="headline" numberOfLines={2}>{n.title}</T>
                </View>
              </Press>
            ))}
          </Glass>
        </Enter>
      </Section>
    ),
  };

  return (
    <Screen tabs onRefresh={() => { matchesFor(feed, new Date(), true).catch(() => {}).finally(q.reload); newsFor(sport, true).catch(() => {}).finally(news.reload); }}>
      <TabHero
        tint={xmas ? '#C8102E' : theme.accent}
        Icon={xmas ? Sparkles : new Date().getHours() < 18 ? Sun : Moon}
        eyebrow={new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
        title={xmas ? `Merry Christmas${name ? `, ${name}` : ''}` : greeting(name)}
        stats={all ? [
          { label: 'Live now', value: all.filter(isLive).length, color: all.some(isLive) ? colors.live : undefined, onPress: () => r.push('/scores') },
          { label: 'Matches today', value: all.length, onPress: () => r.push('/scores') },
          { label: 'Following', value: favTeams.length + favLeagues.length, onPress: () => r.push('/profile' as never) },
        ] : undefined}
      />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        {SHORTCUTS.map((x, i) => (
          <Pop key={x.label} i={i} from={0.8} style={{ flex: 1 }}>
            <Press onPress={() => r.push(x.path as never)} scale={0.92}>
              <View style={{ alignItems: 'center', gap: 6, paddingVertical: 11, borderRadius: 18, backgroundColor: `${x.tint}24`, borderWidth: 1, borderColor: `${x.tint}55` }}>
                <x.Icon size={19} color={x.tint} />
                <T k="caption" numberOfLines={1} style={{ fontSize: 11 }}>{x.label}</T>
              </View>
            </Press>
          </Pop>
        ))}
      </View>
      {offerXmas ? (
        <Glass variant="frost" radius={22} style={{ marginTop: 16 }} contentStyle={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T k="headline" style={{ flex: 1, fontSize: 14 }}>Try the Christmas theme</T>
          <Press onPress={() => patch({ xmasOffered: true })} hitSlop={8}><T k="caption">Not now</T></Press>
          <Press onPress={() => setChristmas('snow')}>
            <View style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#C8102E' }}>
              <T k="caption" style={{ color: '#fff' }}>Turn on</T>
            </View>
          </Press>
        </Glass>
      ) : null}

      {!all ? (
        <View style={{ marginTop: 24 }}>{q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={110} />}</View>
      ) : (
        <>
          {sections.map((id) => <React.Fragment key={id}>{blocks[id]}</React.Fragment>)}
          {!live.length && !mine.length && !upcoming.length && (
            <Section title="Today" right={allScores}>
              <Glass variant="frost" radius={24} contentStyle={{ padding: 20 }}>
                <T k="body">{all.length ? "Today's matches have finished. Open All scores for the results." : 'Nothing scheduled today. Pick another day under All scores.'}</T>
              </Glass>
            </Section>
          )}
        </>
      )}
      {/* headlines can be shown before the scores have arrived */}
      {!all && sections.includes('headlines') ? blocks.headlines : null}
    </Screen>
  );
}
