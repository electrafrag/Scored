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
import { Page } from '@/ui/Page';
import { competitionTint } from '@/ui/pageLook';
import { ScrollView } from 'react-native-gesture-handler';
import { ChevronRight } from 'lucide-react-native';
import { Slide, Tabs } from '@/ui/Tabs';
import { LeaderCard, LeagueHero, TopOfTable } from '@/ui/LeagueHero';
import { Fill } from '@/ui/Motion';
import { useTheme } from '@/theme/theme';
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

type Tab = 'overview' | 'matches' | 'standings' | 'stats';
type When = 'fixtures' | 'results' | 'team';
type Cat = 'goalsLeaders' | 'assistsLeaders';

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

/** One line of a scorers or assists list. */
function LeaderRow({ l, n, team, best, onPress }: { l: Leader; n: number; team: string; best: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} scale={0.99}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 0.5, borderColor: line(0.07) }}>
        <T k="caption" style={{ width: 20 }}>{n}</T>
        <PlayerImg name={l.name} size={38} />
        <Img uri={l.teamId ? teamLogo(l.teamId) : null} size={20} label={team || l.name} />
        <View style={{ flex: 1 }}>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{l.name}</T>
          <T k="micro" numberOfLines={1}>{[team, l.apps ? `${l.apps} apps` : ''].filter(Boolean).join(' · ')}</T>
          <View style={{ height: 3, marginTop: 5, borderRadius: 2, backgroundColor: line(0.08) }}>
            <Fill i={Math.min(n, 8)} style={{ height: 3, borderRadius: 2, backgroundColor: theme.accent, width: `${Math.round((100 * Number(l.value)) / (best || 1))}%` }} />
          </View>
        </View>
        <T k="headline" style={{ fontSize: 19, fontFamily: 'SpaceGrotesk_700Bold' }}>{l.value}</T>
      </View>
    </Press>
  );
}

export default function LeagueScreen() {
  const { id: slug } = useLocalSearchParams<{ id: string }>();
  const r = useRouter();
  const theme = useTheme();
  const dir = useAsync(leagueDirectory, [], { keep: 'leagues' });
  const info = dir.data?.find((l) => l.slug === slug);
  const name = info?.name ?? leagueName(slug);
  const hasTable = info?.hasStandings ?? true;
  const [tab, setTab] = useState<Tab>('overview');
  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'matches', label: 'Matches' },
    ...(hasTable ? [{ id: 'standings' as const, label: 'Standings' }] : []),
    { id: 'stats', label: 'Stats' },
  ];
  const fav = useStore((s) => s.favLeagues.includes(slug));

  const now = new Date();
  const current = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const [season, setSeason] = useState<number | null>(null); // null is whatever ESPN calls current
  const table = useAsync(async () => ({ year: season, ...(await leagueTable(slug, season ?? undefined)) }), [slug, season], { keep: `league-table:${slug}:${season}` });
  const fresh = table.data?.year === season;
  const [view, setView] = useState<'standings' | 'form'>('standings');
  const extra = view === 'form';
  // form comes from recent results, so it only means something for the season being played
  const thisSeason = season === null || season === current;
  const rows = table.data?.groups.flatMap((g) => g.rows) ?? [];
  const teamName = (id: string) => rows.find((x) => x.id === id)?.name ?? '';

  const [when, setWhen] = useState<When>('fixtures');
  const [team, setTeam] = useState<string | null>(null);
  const needNext = tab === 'overview' || (tab === 'matches' && when !== 'results');
  const needPast = tab === 'overview' || (tab === 'matches' && when !== 'fixtures') || (tab === 'standings' && extra && thisSeason);
  const next = useAsync(async () => ({ slug, list: needNext ? await leagueMatches(slug, name, 'fixtures') : null }), [slug, needNext], { keep: needNext ? `league-next:${slug}` : undefined });
  const past = useAsync(async () => ({ slug, list: needPast ? await leagueMatches(slug, name, 'results') : null }), [slug, needPast], { keep: needPast ? `league-past:${slug}` : undefined });
  const fixtures = next.data?.slug === slug ? next.data.list : null;
  const results = past.data?.slug === slug ? past.data.list : null;
  const form = extra && thisSeason && results?.length ? formOf(results) : null;

  const [cat, setCat] = useState<Cat>('goalsLeaders');
  const [count, setCount] = useState(25);
  const needGoals = tab === 'overview' || (tab === 'stats' && cat === 'goalsLeaders');
  const needAssists = tab === 'overview' || (tab === 'stats' && cat === 'assistsLeaders');
  const goals = useAsync(async () => ({ slug, ...(needGoals ? await leagueLeaders(slug, 'goalsLeaders', count) : { list: null, total: 0 }) }), [slug, needGoals, count], { keep: needGoals ? `league-goals:${slug}` : undefined });
  const assists = useAsync(async () => ({ slug, ...(needAssists ? await leagueLeaders(slug, 'assistsLeaders', count) : { list: null, total: 0 }) }), [slug, needAssists, count], { keep: needAssists ? `league-assists:${slug}` : undefined });

  const openTeam = (id: string) => r.push({ pathname: '/team/[id]', params: { id, league: slug } });
  const openPlayer = (id: string) => r.push({ pathname: '/player/[id]', params: { id } });
  // ESPN's season name repeats the league ("2026-27 English Premier League"); the years are enough here
  const years = /^\d{4}(-\d{2,4})?/.exec(table.data?.season ?? '')?.[0];

  const days = (list: Match[]) => byDay(list).map(([day, items], i) => <LeagueGroup key={day} title={day} items={items} i={i} />);
  const picked = team ?? rows[0]?.id ?? null;
  const mine = picked ? [...(results ?? []), ...(fixtures ?? [])].filter((m) => String(m.home.espnId) === picked || String(m.away.espnId) === picked).sort((a, b) => a.kickoff - b.kickoff) : [];
  const state = cat === 'goalsLeaders' ? goals : assists;
  const board = state.data?.slug === slug ? state.data.list : null;

  const teaser = (title: string, data: Leader[] | null | undefined, which: Cat) => (data?.length ? (
    <Glass variant="frost" radius={22} style={{ marginBottom: 12 }}>
      <Press onPress={() => { setCat(which); setTab('stats'); }} scale={0.99}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 }}>
          <T k="headline" style={{ flex: 1, fontSize: 14 }}>{title}</T>
          <T k="caption" style={{ color: theme.accentSoft }}>See all</T>
          <ChevronRight size={14} color={theme.accentSoft} />
        </View>
      </Press>
      {data.slice(0, 3).map((l, i) => <LeaderRow key={l.id} l={l} n={i + 1} team={teamName(l.teamId)} best={Number(data[0].value)} onPress={() => openPlayer(l.id)} />)}
    </Glass>
  ) : null);

  return (
    <Page<Tab>
      page="competitions"
      tint={competitionTint(slug)}
      right={<FollowButton compact on={fav} onPress={() => toggleLeague(slug)} />}
      compact={<T k="headline" numberOfLines={1} style={{ textAlign: 'center' }}>{name}</T>}
      hero={<LeagueHero name={name} logo={info?.logo} season={years} />}
      tabs={tabs}
      tab={tab}
      onTab={setTab}
    >
      <Slide at={tab} order={tabs.map((t) => t.id)}>
        {tab === 'overview' ? (
          <>
            {thisSeason && fresh ? <TopOfTable rows={rows} single={table.data?.groups.length === 1} onTeam={openTeam} /> : null}
            {teaser('Top scorers', goals.data?.slug === slug ? goals.data.list : null, 'goalsLeaders')}
            {teaser('Top assists', assists.data?.slug === slug ? assists.data.list : null, 'assistsLeaders')}
            {fixtures?.length ? <LeagueGroup title="Next matches" items={fixtures.slice(0, 5)} date onOpen={() => { setWhen('fixtures'); setTab('matches'); }} /> : null}
            {results?.length ? <LeagueGroup title="Latest results" items={results.slice(0, 5)} date i={1} onOpen={() => { setWhen('results'); setTab('matches'); }} /> : null}
            {(!fixtures && next.loading) || (!results && past.loading) ? <SkeletonList rows={3} h={90} /> : null}
          </>
        ) : null}

        {tab === 'matches' ? (
          <>
            <View style={{ marginBottom: 12 }}><Tabs<When> items={[{ id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, ...(rows.length ? [{ id: 'team' as const, label: 'By team' }] : [])]} value={when} onChange={setWhen} /></View>
            {when === 'team' ? (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
                  {[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (
                    <Press key={t.id} onPress={() => setTeam(t.id)} accessibilityLabel={t.name}>
                      <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: line(t.id === picked ? 0.18 : 0.06), borderWidth: 1.5, borderColor: t.id === picked ? theme.accent : 'transparent' }}>
                        <Img uri={t.logo} size={28} label={t.name} />
                      </View>
                    </Press>
                  ))}
                </ScrollView>
                {mine.length ? <LeagueGroup title={teamName(picked!)} items={mine} date /> : fixtures && results ? <Empty text="No matches published for this team." /> : <SkeletonList rows={4} h={70} />}
              </>
            ) : (() => {
              const list = when === 'fixtures' ? fixtures : results;
              const req = when === 'fixtures' ? next : past;
              return list ? (list.length ? days(list) : <Empty text={when === 'results' ? 'No results in the last months.' : 'No upcoming fixtures published yet.'} />)
                : req.error && !req.loading ? <ErrorCard message={req.error} onRetry={req.reload} /> : <SkeletonList rows={4} h={110} />;
            })()}
          </>
        ) : null}

        {tab === 'standings' ? (
          <>
            <View style={{ marginBottom: 12 }}><YearPicker from={2001} to={current} value={season ?? current} onChange={setSeason} spans /></View>
            <View style={{ marginBottom: 12 }}><Tabs<'standings' | 'form'> items={[{ id: 'standings', label: 'Standings' }, { id: 'form', label: thisSeason ? 'Goals and form' : 'Goals' }]} value={view} onChange={setView} /></View>
            {table.data && fresh ? (
              table.data.groups.length ? table.data.groups.map((g, gi) => (
                <Enter key={g.name + gi} i={gi} style={{ marginBottom: 14 }}>
                  <Table rows={g.rows} title={g.name} onTeam={openTeam} extra={extra} form={form} />
                </Enter>
              )) : <Empty text="No table for this competition right now." />
            ) : table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={46} />}
          </>
        ) : null}

        {tab === 'stats' ? (
          <>
            <View style={{ marginBottom: 12 }}><Tabs<Cat> items={[{ id: 'goalsLeaders', label: 'Scorers' }, { id: 'assistsLeaders', label: 'Assists' }]} value={cat} onChange={setCat} /></View>
            {!board ? (state.error && !state.loading ? <ErrorCard message={state.error} onRetry={state.reload} /> : <SkeletonList rows={6} h={52} />) : board.length ? (
              <Enter key={cat}>
                <LeaderCard l={board[0]} team={teamName(board[0].teamId)} unit={cat === 'assistsLeaders' ? 'assists' : 'goals'} onPress={() => openPlayer(board[0].id)} />
                <Glass variant="frost" radius={22}>
                  {board.slice(1).map((l, i) => (
                    <Enter key={l.id + i} i={i} limit={10}>
                      <LeaderRow l={l} n={i + 2} team={teamName(l.teamId)} best={Number(board[0].value)} onPress={() => openPlayer(l.id)} />
                    </Enter>
                  ))}
                </Glass>
                {board.length < state.data!.total ? (
                  <Press onPress={() => !state.loading && setCount((c) => c + 25)} style={{ marginTop: 10 }}>
                    <Glass variant="flat" radius={20} contentStyle={{ paddingVertical: 13, alignItems: 'center' }}>
                      <T k="caption">{state.loading ? 'Loading' : `Show more (${board.length} of ${state.data!.total})`}</T>
                    </Glass>
                  </Press>
                ) : null}
              </Enter>
            ) : <Empty text="No scorer data for this competition yet." />}
          </>
        ) : null}
      </Slide>
    </Page>
  );
}
