import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { leagueMatches } from '@/data/espn';
import { leagueLeaders, leagueName, leagueTable, teamLogo, type Leader, type Row } from '@/data/espnStats';
import { leagueDirectory } from '@/data/leagues';
import type { Match } from '@/data/types';
import { toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Enter } from '@/ui/Enter';
import { FollowButton } from '@/ui/FollowButton';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { YearPicker } from '@/ui/YearPicker';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';

type Tab = 'table' | 'fixtures' | 'results' | 'scorers' | 'assists';
const LABEL: Record<Tab, string> = { table: 'Table', fixtures: 'Fixtures', results: 'Results', scorers: 'Scorers', assists: 'Assists' };

function byDay(ms: Match[]): [string, Match[]][] {
  const map = new Map<string, Match[]>();
  for (const m of ms) {
    const day = new Date(m.kickoff).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
    const list = map.get(day);
    if (list) list.push(m);
    else map.set(day, [m]);
  }
  return [...map];
}

function Table({ rows, title, onTeam }: { rows: Row[]; title: string; onTeam: (id: string) => void }) {
  const { width } = useWindowDimensions();
  const cols = width < 360 ? (['P', 'GD', 'Pts'] as const) : (['P', 'W', 'D', 'L', 'GD', 'Pts'] as const);
  const size = (h: string) => (h === 'GD' || h === 'Pts' ? 32 : 22);
  const value = (row: Row, h: string) => (h === 'P' ? row.p : h === 'W' ? row.w : h === 'D' ? row.d : h === 'L' ? row.l : h === 'GD' ? (row.gd > 0 ? `+${row.gd}` : row.gd) : row.pts);
  return (
    <Glass kind="table" variant="frost" radius={26}>
      {title ? <T k="micro" style={{ paddingHorizontal: 16, paddingTop: 16 }}>{title}</T> : null}
      <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14, paddingBottom: 6 }}>
        <T k="micro" style={{ width: 32 }}>#</T>
        <T k="micro" style={{ flex: 1 }}>Team</T>
        {cols.map((h) => <T key={h} k="micro" style={{ width: size(h), textAlign: 'center' }}>{h}</T>)}
      </View>
      {rows.map((row) => (
        <Press key={row.id} onPress={() => onTeam(row.id)} scale={0.99}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderTopWidth: 0.5, borderColor: 'rgba(255,255,255,0.07)' }}>
            <View style={{ width: 3, height: 22, borderRadius: 2, backgroundColor: row.zoneColor ?? 'transparent', marginRight: 7 }} />
            <T k="caption" style={{ width: 22 }}>{row.rank}</T>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Img uri={row.logo} size={22} label={row.name} />
              <T k="headline" numberOfLines={1} style={{ fontSize: 13, flex: 1 }}>{width < 420 && row.name.length > 13 ? row.short : row.name}</T>
            </View>
            {cols.map((h) => (
              <T key={h} k={h === 'Pts' ? 'headline' : 'caption'} style={[{ width: size(h), textAlign: 'center' }, h === 'Pts' && { fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold' }]}>{value(row, h)}</T>
            ))}
          </View>
        </Press>
      ))}
    </Glass>
  );
}

export default function LeagueScreen() {
  const { id: slug } = useLocalSearchParams<{ id: string }>();
  const r = useRouter();
  const dir = useAsync(leagueDirectory, []);
  const info = dir.data?.find((l) => l.slug === slug);
  const name = info?.name ?? leagueName(slug);
  const hasTable = info?.hasStandings ?? true;
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (hasTable ? 'table' : 'fixtures');
  const tabs: Tab[] = hasTable ? ['table', 'fixtures', 'results', 'scorers', 'assists'] : ['fixtures', 'results', 'scorers', 'assists'];
  const fav = useStore((s) => s.favLeagues.includes(slug));

  const now = new Date();
  const current = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const [season, setSeason] = useState<number | null>(null); // null is whatever ESPN calls current
  const table = useAsync(async () => ({ year: season, ...(await leagueTable(slug, season ?? undefined)) }), [slug, season]);
  const fresh = table.data?.year === season;
  const wanted = tab === 'fixtures' || tab === 'results' ? tab : null;
  const win = useAsync(async () => ({ tab: wanted, list: wanted ? await leagueMatches(slug, name, wanted) : [] }), [slug, wanted]);
  const matches = wanted && win.data?.tab === wanted ? win.data.list : null;
  const boardOpen = tab === 'scorers' || tab === 'assists';
  const leaders = useAsync(() => (boardOpen ? leagueLeaders(slug) : Promise.resolve(null)), [slug, boardOpen]);
  const rows = table.data?.groups.flatMap((g) => g.rows) ?? [];
  const teamName = (id: string) => rows.find((x) => x.id === id)?.name ?? '';
  const board: Leader[] = tab === 'scorers' ? leaders.data?.goals ?? [] : leaders.data?.assists ?? [];
  const openTeam = (id: string) => r.push({ pathname: '/team/[id]', params: { id, league: slug } });
  // ESPN's season name repeats the league ("2026-27 English Premier League"); the years are enough here
  const years = /^\d{4}(-\d{2,4})?/.exec(table.data?.season ?? '')?.[0];

  return (
    <Screen back title={name} subtitle={hasTable ? (years ? `${years} season` : table.data?.season) : undefined} right={<FollowButton compact on={fav} onPress={() => toggleLeague(slug)} />}>
      <Chips<Tab> items={tabs.map((t) => ({ id: t, label: LABEL[t] }))} value={tab} onChange={setPicked} />

      <View style={{ marginTop: 18 }}>
        {tab === 'table' ? <View style={{ marginBottom: 14 }}><YearPicker from={2001} to={current} value={season ?? current} onChange={setSeason} spans /></View> : null}
        {tab === 'table' && (table.data && fresh ? (
          table.data.groups.length ? table.data.groups.map((g, gi) => (
            <Enter key={g.name + gi} i={gi} style={{ marginBottom: 14 }}>
              <Table rows={g.rows} title={g.name} onTeam={openTeam} />
            </Enter>
          )) : <Empty text="No table for this competition right now." />
        ) : table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={46} />)}

        {wanted && (matches ? (
          matches.length ? byDay(matches).map(([day, items], i) => <LeagueGroup key={day} title={day} items={items} i={i} />) : <Empty text={wanted === 'results' ? 'No results in the last months.' : 'No upcoming fixtures published yet.'} />
        ) : win.error && !win.loading ? <ErrorCard message={win.error} onRetry={win.reload} /> : <SkeletonList rows={4} h={110} />)}

        {boardOpen && (leaders.loading && !leaders.data ? <SkeletonList rows={6} h={52} /> : leaders.error && !leaders.data ? <ErrorCard message={leaders.error} onRetry={leaders.reload} /> : board.length ? (
          <Enter key={tab}>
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
        ) : <Empty text="No scorer data for this competition yet." />)}
      </View>
    </Screen>
  );
}
