import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { leagueWindow } from '@/data/espn';
import { leagueLeaders, leagueName, leagueTable, teamLogo, type Leader } from '@/data/espnStats';
import { toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { LeagueGroup, groupByLeague } from '@/ui/LeagueGroup';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors } from '@/theme/tokens';

type Tab = 'table' | 'fixtures' | 'results' | 'scorers' | 'assists';
const DAY = 86400000;

export default function LeagueScreen() {
  const { id: slug } = useLocalSearchParams<{ id: string }>();
  const r = useRouter();
  const name = leagueName(slug);
  const [tab, setTab] = useState<Tab>('table');
  const favs = useStore((s) => s.favLeagues);
  const fav = favs.includes(slug);
  const table = useAsync(() => leagueTable(slug), [slug]);
  const matchTab = tab === 'fixtures' || tab === 'results';
  const win = useAsync(() => (!matchTab ? Promise.resolve(null) : tab === 'results' ? leagueWindow(slug, name, new Date(Date.now() - 14 * DAY), new Date()) : leagueWindow(slug, name, new Date(), new Date(Date.now() + 14 * DAY))), [slug, tab]);
  const leaders = useAsync(() => (tab === 'scorers' || tab === 'assists' ? leagueLeaders(slug) : Promise.resolve(null)), [slug, tab === 'scorers' || tab === 'assists']);
  const teamName = (id: string) => table.data?.groups.flatMap((g) => g.rows).find((x) => x.id === id)?.name ?? '';
  const board: Leader[] = tab === 'scorers' ? leaders.data?.goals ?? [] : leaders.data?.assists ?? [];
  const matches = win.data ?? [];
  const list = tab === 'results' ? matches.filter((m) => m.status === 'finished').reverse() : matches.filter((m) => m.status !== 'finished');

  return (
    <Screen back title={name} subtitle={table.data?.season}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Chips<Tab> items={[{ id: 'table', label: 'Table' }, { id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, { id: 'scorers', label: 'Scorers' }, { id: 'assists', label: 'Assists' }]} value={tab} onChange={setTab} />
        </View>
        <Press onPress={() => toggleLeague(slug)}>
          <Glass variant="flat" radius={999} tint={fav ? 'rgba(139,92,246,0.55)' : undefined} contentStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            <T k="caption" style={{ color: '#fff' }}>{fav ? 'Following' : 'Follow'}</T>
          </Glass>
        </Press>
      </View>

      <View style={{ marginTop: 18 }}>
        {tab === 'table' && (table.loading && !table.data ? <SkeletonList rows={6} h={46} /> : table.error && !table.data ? <ErrorCard message={table.error} onRetry={table.reload} /> : table.data?.groups.length ? table.data.groups.map((g, gi) => (
          <Enter key={g.name + gi} i={gi} style={{ marginBottom: 14 }}>
            <Glass variant="frost" radius={26}>
              {g.name ? <T k="micro" style={{ padding: 16, paddingBottom: 4 }}>{g.name}</T> : null}
              <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 }}>
                <T k="micro" style={{ width: 34 }}>#</T>
                <T k="micro" style={{ flex: 1 }}>Team</T>
                {['P', 'W', 'D', 'L', 'GD', 'Pts'].map((h) => <T key={h} k="micro" style={{ width: h === 'GD' || h === 'Pts' ? 34 : 24, textAlign: 'center' }}>{h}</T>)}
              </View>
              {g.rows.map((row) => (
                <Press key={row.id} onPress={() => r.push({ pathname: '/team/[id]', params: { id: row.id, league: slug } })} scale={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 0.5, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <View style={{ width: 3, height: 22, borderRadius: 2, backgroundColor: row.zoneColor ?? 'transparent', marginRight: 7 }} />
                    <T k="caption" style={{ width: 24 }}>{row.rank}</T>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Img uri={row.logo} size={22} label={row.name} />
                      <T k="headline" numberOfLines={1} style={{ fontSize: 13, flex: 1 }}>{row.name}</T>
                    </View>
                    {[row.p, row.w, row.d, row.l].map((v, i) => <T key={i} k="caption" style={{ width: 24, textAlign: 'center' }}>{v}</T>)}
                    <T k="caption" style={{ width: 34, textAlign: 'center' }}>{row.gd > 0 ? `+${row.gd}` : row.gd}</T>
                    <T k="headline" style={{ width: 34, textAlign: 'center', fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold' }}>{row.pts}</T>
                  </View>
                </Press>
              ))}
            </Glass>
          </Enter>
        )) : <Empty text="No table available." />)}
        {matchTab && (win.loading && !win.data ? <SkeletonList rows={4} h={110} /> : win.error && !win.data ? <ErrorCard message={win.error} onRetry={win.reload} /> : list.length ? groupByLeague(list.map((m) => ({ ...m, league: new Date(m.kickoff).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) }))).map((g, i) => <LeagueGroup key={g.league} {...g} i={i} />) : <Empty text={tab === 'results' ? 'No recent results.' : 'No fixtures in the next two weeks.'} />)}
        {(tab === 'scorers' || tab === 'assists') && (leaders.loading && !leaders.data ? <SkeletonList rows={6} h={52} /> : leaders.error && !leaders.data ? <ErrorCard message={leaders.error} onRetry={leaders.reload} /> : board.length ? (
          <Enter>
            <Glass variant="frost" radius={26}>
              {board.map((l, i) => (
                <Press key={l.id + i} onPress={() => r.push({ pathname: '/player/[id]', params: { id: l.id } })} scale={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <T k="caption" style={{ width: 20 }}>{i + 1}</T>
                    <Img uri={l.teamId ? teamLogo(l.teamId) : null} size={26} label={teamName(l.teamId) || l.name} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{l.name}</T>
                      <T k="micro" numberOfLines={1}>{[teamName(l.teamId), l.apps ? `${l.apps} apps` : ''].filter(Boolean).join(' · ')}</T>
                    </View>
                    <T k="headline" style={{ fontSize: 20, fontFamily: 'SpaceGrotesk_700Bold' }}>{l.value}</T>
                  </View>
                </Press>
              ))}
            </Glass>
          </Enter>
        ) : <Empty text="No data for this competition yet." />)}
      </View>
    </Screen>
  );
}
