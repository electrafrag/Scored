import React, { useState } from 'react';
import { line } from '@/theme/tokens';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { leagueMatches } from '@/data/espn';
import { leagueLeaders, leagueName, leagueTable, teamLogo, type Leader, type Row } from '@/data/espnStats';
import { leagueDirectory } from '@/data/leagues';
import type { Match } from '@/data/types';
import { toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen } from '@/ui/Screen';
import { MatchBackdrop, matchBase } from '@/ui/MatchBackdrop';
import { Slide, Tabs } from '@/ui/Tabs';
import { LeaderCard, LeagueHero } from '@/ui/LeagueHero';
import { Fill } from '@/ui/Motion';
import { useTheme } from '@/theme/theme';
import { Chips } from '@/ui/Chips';
import { Enter } from '@/ui/Enter';
import { FollowButton } from '@/ui/FollowButton';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { YearPicker } from '@/ui/YearPicker';
import { Standings } from '@/ui/Standings';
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

type Form = Map<string, ('W' | 'D' | 'L')[]>;

/** Each team's last five results, oldest first, worked out from the finished matches. */
function formOf(results: Match[]): Form {
  const out: Form = new Map();
  for (const m of [...results].sort((a, b) => b.kickoff - a.kickoff)) {
    if (m.homeScore == null || m.awayScore == null) continue;
    for (const [team, mine, theirs] of [[m.home, m.homeScore, m.awayScore], [m.away, m.awayScore, m.homeScore]] as const) {
      const list = out.get(String(team.espnId)) ?? [];
      if (list.length < 5) list.unshift(mine > theirs ? 'W' : mine < theirs ? 'L' : 'D');
      out.set(String(team.espnId), list);
    }
  }
  return out;
}
const RESULT = { W: '#34D399', D: '#94A3B8', L: '#FF4D6D' };

function Table({ rows, title, onTeam, extra, form }: { rows: Row[]; title: string; onTeam: (id: string) => void; extra: boolean; form: Form | null }) {
  const gd = (n: number) => (n > 0 ? `+${n}` : String(n));
  const columns = extra
    ? [{ label: 'GF', width: 30 }, { label: 'GA', width: 30 }, { label: 'Pts', width: 36, strong: true }]
    : [{ label: 'P', width: 28 }, { label: 'GD', width: 38 }, { label: 'Pts', width: 36, strong: true }];
  return (
    <Standings
      title={title}
      nameLabel="Team"
      columns={columns}
      rows={rows.map((row) => ({
        key: row.id,
        rank: row.rank,
        name: row.name,
        logo: row.logo ?? null,
        zone: row.zoneColor,
        sub: extra ? undefined : `${row.w} won  ${row.d} drawn  ${row.l} lost`,
        after: extra && form ? (
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }} accessibilityLabel={`Last results ${(form.get(row.id) ?? []).join(' ')}`}>
            {(form.get(row.id) ?? []).map((x, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: RESULT[x] }} />)}
          </View>
        ) : null,
        values: extra ? [row.gf, row.ga, row.pts] : [row.p, gd(row.gd), row.pts],
        onPress: () => onTeam(row.id),
      }))}
    />
  );
}

export default function LeagueScreen() {
  const { id: slug } = useLocalSearchParams<{ id: string }>();
  const r = useRouter();
  const theme = useTheme();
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
  const [view, setView] = useState<'standings' | 'form'>('standings');
  const extra = view === 'form';
  // form comes from recent results, so it only means something for the season being played
  const thisSeason = season === null || season === current;
  const recent = useAsync(async () => ({ slug, list: extra && thisSeason ? await leagueMatches(slug, name, 'results') : [] }), [slug, extra, thisSeason]);
  const form = extra && thisSeason && recent.data?.slug === slug && recent.data.list.length ? formOf(recent.data.list) : null;
  const wanted = tab === 'fixtures' || tab === 'results' ? tab : null;
  const win = useAsync(async () => ({ tab: wanted, list: wanted ? await leagueMatches(slug, name, wanted) : [] }), [slug, wanted]);
  const matches = wanted && win.data?.tab === wanted ? win.data.list : null;
  const boardOpen = tab === 'scorers' || tab === 'assists';
  const [count, setCount] = useState(25);
  const cat = tab === 'assists' ? 'assistsLeaders' : 'goalsLeaders';
  const leaders = useAsync(async () => ({ cat, open: boardOpen, ...(boardOpen ? await leagueLeaders(slug, cat, count) : { list: [], total: 0 }) }), [slug, boardOpen, cat, count]);
  const ready = boardOpen && !!leaders.data?.open && leaders.data.cat === cat;
  const rows = table.data?.groups.flatMap((g) => g.rows) ?? [];
  const teamName = (id: string) => rows.find((x) => x.id === id)?.name ?? '';
  const board: Leader[] = ready ? leaders.data!.list : [];
  const openTeam = (id: string) => r.push({ pathname: '/team/[id]', params: { id, league: slug } });
  // ESPN's season name repeats the league ("2026-27 English Premier League"); the years are enough here
  const years = /^\d{4}(-\d{2,4})?/.exec(table.data?.season ?? '')?.[0];

  return (
    <Screen back background={matchBase()} behind={<MatchBackdrop height={340} home={theme.colors[0]} away={theme.colors[1]} />} right={<FollowButton compact on={fav} onPress={() => toggleLeague(slug)} />}>
      <LeagueHero name={name} logo={info?.logo} rows={thisSeason && fresh ? rows : []} single={table.data?.groups.length === 1} season={years} onTeam={openTeam} />
      <Tabs<Tab> items={tabs.map((t) => ({ id: t, label: LABEL[t] }))} value={tab} onChange={setPicked} />

      <Slide at={tab} order={tabs} style={{ marginTop: 16 }}>
        {tab === 'table' ? <View style={{ marginBottom: 14 }}><YearPicker from={2001} to={current} value={season ?? current} onChange={setSeason} spans /></View> : null}
        {tab === 'table' ? <View style={{ marginBottom: 14 }}><Chips<'standings' | 'form'> items={[{ id: 'standings', label: 'Standings' }, { id: 'form', label: thisSeason ? 'Goals and form' : 'Goals' }]} value={view} onChange={setView} /></View> : null}
        {tab === 'table' && (table.data && fresh ? (
          table.data.groups.length ? table.data.groups.map((g, gi) => (
            <Enter key={g.name + gi} i={gi} style={{ marginBottom: 14 }}>
              <Table rows={g.rows} title={g.name} onTeam={openTeam} extra={extra} form={form} />
            </Enter>
          )) : <Empty text="No table for this competition right now." />
        ) : table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={46} />)}

        {wanted && (matches ? (
          matches.length ? byDay(matches).map(([day, items], i) => <LeagueGroup key={day} title={day} items={items} i={i} />) : <Empty text={wanted === 'results' ? 'No results in the last months.' : 'No upcoming fixtures published yet.'} />
        ) : win.error && !win.loading ? <ErrorCard message={win.error} onRetry={win.reload} /> : <SkeletonList rows={4} h={110} />)}

        {boardOpen && (!ready ? (leaders.error && !leaders.loading ? <ErrorCard message={leaders.error} onRetry={leaders.reload} /> : <SkeletonList rows={6} h={52} />) : board.length ? (
          <Enter key={tab}>
            <LeaderCard l={board[0]} team={teamName(board[0].teamId)} unit={tab === 'assists' ? 'assists' : 'goals'} onPress={() => r.push({ pathname: '/player/[id]', params: { id: board[0].id } })} />
            <Glass variant="frost" radius={26}>
              {board.slice(1).map((l, i) => (
                <Enter key={l.id + i} i={i} limit={10}>
                <Press onPress={() => r.push({ pathname: '/player/[id]', params: { id: l.id } })} scale={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
                    <T k="caption" style={{ width: 20 }}>{i + 2}</T>
                    <PlayerImg name={l.name} size={40} />
                    <Img uri={l.teamId ? teamLogo(l.teamId) : null} size={22} label={teamName(l.teamId) || l.name} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{l.name}</T>
                      <T k="micro" numberOfLines={1}>{[teamName(l.teamId), l.apps ? `${l.apps} apps` : ''].filter(Boolean).join(' · ')}</T>
                      <View style={{ height: 3, marginTop: 5, borderRadius: 2, backgroundColor: line(0.08) }}>
                        <Fill i={i} style={{ height: 3, borderRadius: 2, backgroundColor: theme.accent, width: `${Math.round((100 * Number(l.value)) / (Number(board[0].value) || 1))}%` }} />
                      </View>
                    </View>
                    <T k="headline" style={{ fontSize: 20, fontFamily: 'SpaceGrotesk_700Bold' }}>{l.value}</T>
                  </View>
                </Press>
                </Enter>
              ))}
            </Glass>
            {board.length < leaders.data!.total ? (
              <Press onPress={() => !leaders.loading && setCount((c) => c + 25)} style={{ marginTop: 10 }}>
                <Glass variant="flat" radius={20} contentStyle={{ paddingVertical: 13, alignItems: 'center' }}>
                  <T k="caption">{leaders.loading ? 'Loading' : `Show more (${board.length} of ${leaders.data!.total})`}</T>
                </Glass>
              </Press>
            ) : null}
          </Enter>
        ) : <Empty text="No scorer data for this competition yet." />)}
      </Slide>
    </Screen>
  );
}
