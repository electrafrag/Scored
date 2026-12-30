import React, { useState } from 'react';
import { View } from 'react-native';
import { getJson } from '@/data/http';
import { useAsync } from '@/state/useAsync';
import { Section } from '@/ui/Screen';
import { Page } from '@/ui/Page';
import { LeagueHero } from '@/ui/LeagueHero';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { YearPicker } from '@/ui/YearPicker';
import { Standings } from '@/ui/Standings';

type Row = { id: string; name: string; logo?: string; won: number; lost: number; seed: number };

/** ESPN names an NBA season by the year it ends. */
async function standings(start: number): Promise<{ name: string; rows: Row[] }[]> {
  const root = await getJson(`https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?season=${start + 1}`, undefined, 20000);
  return (root?.children ?? []).map((c: any) => ({
    name: c.name,
    rows: (c.standings?.entries ?? []).map((e: any): Row => {
      const stat = (n: string) => Number(e.stats?.find((s: any) => s.name === n)?.value) || 0;
      return { id: String(e.team?.id), name: e.team?.displayName ?? '', logo: e.team?.logos?.[0]?.href, won: stat('wins'), lost: stat('losses'), seed: stat('playoffSeed') };
    }).sort((a: Row, b: Row) => (a.seed || 99) - (b.seed || 99) || b.won - a.won),
  }));
}

export default function Nba() {
  const d = new Date();
  const current = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  const [year, setYear] = useState(current);
  const q = useAsync(async () => ({ year, groups: await standings(year) }), [year], { keep: `nba:${year}` });
  const groups = q.data?.year === year ? q.data.groups : null;
  return (
    <Page
      page="competitions"
      tint={['#1D428A', '#C8102E']}
      onRefresh={q.reload}
      compact={<T k="headline" style={{ textAlign: 'center' }}>NBA</T>}
      hero={<LeagueHero name="NBA" logo="https://a.espncdn.com/i/teamlogos/leagues/500/nba.png" season={`${year}-${String(year + 1).slice(2)}`} />}
    >
      <YearPicker from={1970} to={current} value={year} onChange={setYear} spans />
      {!groups ? <View style={{ marginTop: 14 }}>{q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={6} h={46} />}</View> : groups.length ? groups.map((g) => (
        <Section key={g.name} title={g.name}>
          <Standings
            nameLabel="Team"
            columns={[{ label: 'W', width: 30, strong: true }, { label: 'L', width: 30 }, { label: 'Win %', width: 50 }]}
            rows={g.rows.map((t, i) => ({ key: t.id, rank: i + 1, name: t.name, logo: t.logo ?? null, values: [t.won, t.lost, t.won + t.lost ? `${((100 * t.won) / (t.won + t.lost)).toFixed(1)}` : '-'] }))}
          />
        </Section>
      )) : <View style={{ marginTop: 14 }}><Empty text="No table published for this season." /></View>}
    </Page>
  );
}
