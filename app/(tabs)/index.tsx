import React, { useMemo } from 'react';
import { Linking, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { matchesFor, newsFor, savedMatches } from '@/data/espn';
import { Group, followsTeam, groupMatches, isLive } from '@/data/order';
import type { Match } from '@/data/types';
import { patch, setChristmas, useStore } from '@/state/store';
import type { SectionId } from '@/theme/look';
import { useToday } from '@/state/useToday';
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
import { kickoffLabel, statusText } from '@/ui/MatchRow';
import { teamTint } from '@/ui/MatchBackdrop';
import { Roll } from '@/ui/Motion';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { Discover } from '@/ui/Discover';
import { rgba, useTheme } from '@/theme/theme';
import { usePageLook } from '@/ui/pageLook';
import { colors, font, line } from '@/theme/tokens';

/** The one match to look at first: big crests, the score or the kick-off, in the two clubs' colours. */
function Featured({ m }: { m: Match }) {
  const r = useRouter();
  const theme = useTheme();
  const st = statusText(m);
  const early = m.status === 'scheduled';
  const tints = [teamTint(m.home, theme.colors[0]), teamTint(m.away, theme.colors[1])];
  const side = (t: Match['home']) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 10 }}>
      <Img uri={t.logo} size={60} label={t.name} />
      <T k="headline" numberOfLines={2} style={{ textAlign: 'center', fontSize: 14, lineHeight: 18 }}>{t.name.length > 16 ? t.short ?? t.name : t.name}</T>
    </View>
  );
  return (
    <Press onPress={() => r.push({ pathname: '/match/[id]', params: { id: m.id, feed: m.feed } })} scale={0.985} style={{ marginTop: 18 }}>
      <Glass kind="match" variant="liquid" radius={23} contentStyle={{ paddingVertical: 20, paddingHorizontal: 14, gap: 16 }}>
        <LinearGradient pointerEvents="none" colors={[rgba(tints[0], 0.34), rgba(tints[0], 0), rgba(tints[1], 0), rgba(tints[1], 0.34)]} locations={[0, 0.42, 0.58, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.35 }} style={{ position: 'absolute', top: -20, bottom: -20, left: -14, right: -14 }} />
        <T k="caption" numberOfLines={1} style={{ textAlign: 'center' }}>{m.league}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {side(m.home)}
          <View style={{ minWidth: 104, alignItems: 'center', gap: 4 }}>
            {early ? <T k="display" style={{ fontSize: 28, lineHeight: 34 }}>{kickoffLabel(m.kickoff)}</T> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Roll value={m.homeScore ?? 0} style={{ fontFamily: font.display, fontSize: 42, lineHeight: 48 }} />
                <T k="display" style={{ fontSize: 26, color: colors.inkFaint }}>-</T>
                <Roll value={m.awayScore ?? 0} style={{ fontFamily: font.display, fontSize: 42, lineHeight: 48 }} />
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              {st.live ? <LiveDot /> : null}
              <T k="caption" style={{ color: st.live ? colors.live : colors.inkDim }}>{early ? 'Today' : st.text}</T>
            </View>
          </View>
          {side(m.away)}
        </View>
      </Glass>
    </Press>
  );
}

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
  const look = usePageLook('home', undefined, 320);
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
  const today = useToday();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const date = useMemo(() => new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }), [today]);
  const q = useAsync(async () => ({ feed, list: await matchesFor(feed, new Date()) }), [feed, today], {
    pollMs: 45000,
    keep: `home:${feed}`,
    saved: async () => {
      const list = await savedMatches(feed);
      return list?.length ? { feed, list } : null;
    },
  });
  const news = useAsync(() => newsFor(sport), [sport], { keep: `news:${sport}` });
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

  // a followed team comes first, then whatever is being played, then the next kick-off
  const own = mine.flatMap((g) => g.items);
  const lead = own.find(isLive) ?? live[0] ?? own.find((m) => m.status === 'scheduled' && !m.off) ?? upcoming[0]?.items[0] ?? own[0];
  const rest = live.filter((m) => m !== lead);

  const sections = layout.sections.filter((x) => !x.hidden).map((x) => x.id);
  const liveShown = rest.length > 0 && sections.includes('live');
  const blocks: Record<SectionId, React.ReactNode> = {
    live: rest.length > 0 && (
      <Section title="Live now" right={allScores}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 18 }} style={{ marginHorizontal: -18, paddingHorizontal: 18 }}>
          {rest.map((m) => <HeroCard key={m.id} m={m} small={layout.liveSize === 'compact'} />)}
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
    <Screen tabs {...look} onRefresh={() => { matchesFor(feed, new Date(), true).catch(() => {}).finally(q.reload); newsFor(sport, true).catch(() => {}).finally(news.reload); }}>
      <T k="display" numberOfLines={1}>{xmas ? 'Merry Christmas' : 'Today'}</T>
      <T k="caption" style={{ fontSize: 13 }}>{date}</T>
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
          <StaleNote error={q.error} />
          {lead ? <Enter><Featured m={lead} /></Enter> : null}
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
