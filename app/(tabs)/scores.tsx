import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { matchesFor } from '@/data/espn';
import { Group, groupMatches, isLive } from '@/data/order';
import { patch, toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { StaleNote } from '@/ui/StaleNote';
import { Refresh, useScreenPadding } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { ChevronRight, Trophy } from 'lucide-react-native';
import { TabHero } from '@/ui/TabHero';
import { SportTiles } from '@/ui/SportTiles';
import { SPORT_LOOK } from '@/ui/sports';
import { colors } from '@/theme/tokens';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { DateStrip, dayAt } from '@/ui/DateStrip';
import { RacingBlock } from '@/ui/RacingBlock';
import { TennisBlock } from '@/ui/TennisBlock';

const SPORT_NAME = { football: 'Football', basketball: 'Basketball', f1: 'Formula 1', motogp: 'MotoGP', tennis: 'Tennis' };
const BOARDS = [
  { label: 'EuroLeague', about: 'Table, results, fixtures', path: '/euroleague', tint: '#FB923C' },
  { label: 'NBA', about: 'Every season', path: '/nba', tint: '#3B82F6' },
];

export default function Scores() {
  const sport = useStore((s) => s.sport);
  const favLeagues = useStore((s) => s.favLeagues);
  const favTeams = useStore((s) => s.favTeams);
  const pad = useScreenPadding(true);
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const [liveOnly, setLiveOnly] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const teamSport = sport === 'football' || sport === 'basketball';
  const day = useMemo(() => dayAt(offset), [offset]);
  const focused = useIsFocused();
  const want = `${sport}:${day.getTime()}`;
  const q = useAsync(async () => ({ key: `${sport}:${day.getTime()}`, list: await matchesFor(sport, day) }), [sport, day.getTime()], { pollMs: offset === 0 && focused ? 30000 : undefined });
  const list = q.data?.key === want ? q.data.list : null; // never show another day's matches while loading
  const liveCount = (list ?? []).filter(isLive).length;
  const onlyLive = liveOnly && liveCount > 0;
  const groups = useMemo(() => groupMatches((list ?? []).filter((m) => !onlyLive || isLive(m)), favLeagues, favTeams), [list, onlyLive, favLeagues, favTeams]);

  // With a busy fixture list only the competitions you care about start open; the rest open with a tap.
  const busy = !onlyLive && (list?.length ?? 0) > 24;
  const isOpen = (g: Group, index: number) => open[g.key] ?? (!busy || g.followed || g.mine || index < 3);

  const header = (
    <View>
      <TabHero
        key={sport}
        tint={SPORT_LOOK[sport].tint}
        Icon={SPORT_LOOK[sport].Icon}
        eyebrow="Scores"
        title={SPORT_NAME[sport]}
        stats={list && teamSport ? [
          { label: 'Matches', value: list.length },
          { label: 'Competitions', value: new Set(list.map((m) => m.league)).size },
          { label: 'Live', value: liveCount, color: liveCount ? colors.live : undefined, onPress: liveCount ? () => setLiveOnly((v) => !v) : undefined },
        ] : undefined}
      />
      <SportTiles value={sport} onChange={(s) => patch({ sport: s })} />
      {sport === 'f1' || sport === 'motogp' ? <RacingBlock key={sport} series={sport} /> : sport === 'tennis' ? <TennisBlock /> : (
        <>
          {sport === 'basketball' ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {BOARDS.map((x) => (
                <Press key={x.path} onPress={() => router.push(x.path as never)} style={{ flex: 1 }} scale={0.95}>
                  <View style={{ height: 76, padding: 12, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: `${x.tint}2B`, borderWidth: 1, borderColor: `${x.tint}66` }}>
                    <View style={{ position: 'absolute', right: -8, top: -10, opacity: 0.25 }}><Trophy size={64} color={x.tint} /></View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <T k="headline" style={{ fontSize: 14 }}>{x.label}</T>
                      <ChevronRight size={14} color={x.tint} />
                    </View>
                    <T k="caption" numberOfLines={1} style={{ fontSize: 10.5 }}>{x.about}</T>
                  </View>
                </Press>
              ))}
            </View>
          ) : null}
          <DateStrip offset={offset} onChange={setOffset} />
          <View style={{ marginTop: 14, marginBottom: 14 }}>
            {liveCount ? <Chips<'all' | 'live'> items={[{ id: 'all', label: 'All' }, { id: 'live', label: `Live (${liveCount})` }]} value={onlyLive ? 'live' : 'all'} onChange={(v) => setLiveOnly(v === 'live')} /> : null}
          </View>
          {list ? <StaleNote error={q.error} /> : null}
          {!list && (q.loading ? <SkeletonList rows={4} h={120} /> : q.error ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={120} />)}
          {list && !list.length ? <Empty text="No matches on this day." /> : null}
        </>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pad}
      data={teamSport ? groups : []}
      keyExtractor={(g) => g.key}
      ListHeaderComponent={header}
      showsVerticalScrollIndicator={false}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      refreshControl={<Refresh onRefresh={() => matchesFor(sport, day, true).catch(() => {}).finally(q.reload)} />}
      renderItem={({ item: g, index }) => (
        <LeagueGroup
          title={g.title}
          logo={g.logo}
          items={g.items}
          live={g.live}
          i={index}
          collapsed={!isOpen(g, index)}
          onToggle={() => setOpen((o) => ({ ...o, [g.key]: !isOpen(g, index) }))}
          followed={g.followed}
          onFollow={g.slug ? () => toggleLeague(g.slug!) : undefined}
          onOpen={g.slug === 'euroleague' ? () => router.push('/euroleague' as never) : g.sport === 'football' && g.slug ? () => router.push({ pathname: '/league/[id]', params: { id: g.slug! } }) : undefined}
          openLabel={g.slug === 'euroleague' ? 'Table, results and fixtures' : undefined}
        />
      )}
    />
  );
}
