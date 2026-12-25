import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from 'expo-router';
import { SPORTS } from '@/data/types';
import { matchesFor } from '@/data/espn';
import { Group, groupMatches, isLive } from '@/data/order';
import { patch, toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { StaleNote } from '@/ui/StaleNote';
import { Refresh, ScreenHead, useScreenPadding } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { Press } from '@/ui/Press';
import { Glass } from '@/ui/Glass';
import { T } from '@/ui/Text';
import { DateStrip, dayAt } from '@/ui/DateStrip';
import { RacingBlock } from '@/ui/RacingBlock';
import { TennisBlock } from '@/ui/TennisBlock';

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
      <ScreenHead title="Scores" subtitle={list && teamSport ? `${list.length} matches in ${new Set(list.map((m) => m.league)).size} competitions` : undefined} />
      <Chips items={SPORTS} value={sport} onChange={(s) => patch({ sport: s })} />
      {sport === 'f1' || sport === 'motogp' ? <RacingBlock key={sport} series={sport} /> : sport === 'tennis' ? <TennisBlock /> : (
        <>
          {sport === 'basketball' ? (
            <Press onPress={() => router.push('/euroleague' as never)} style={{ marginTop: 14 }}>
              <Glass variant="flat" radius={20} tint="accent" contentStyle={{ paddingVertical: 13, paddingHorizontal: 16 }}>
                <T k="headline" style={{ fontSize: 14, textAlign: 'center', color: '#fff' }}>EuroLeague table, results and fixtures</T>
              </Glass>
            </Press>
          ) : null}
          {sport === 'basketball' ? (
            <Press onPress={() => router.push('/nba' as never)} style={{ marginTop: 8 }}>
              <Glass variant="flat" radius={20} contentStyle={{ paddingVertical: 13, paddingHorizontal: 16 }}>
                <T k="headline" style={{ fontSize: 14, textAlign: 'center' }}>NBA standings, every season</T>
              </Glass>
            </Press>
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
