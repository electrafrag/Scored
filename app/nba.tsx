import React, { useState } from 'react';
import { line } from '@/theme/tokens';
import { View } from 'react-native';
import { getJson } from '@/data/http';
import { useAsync } from '@/state/useAsync';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Screen, Section } from '@/ui/Screen';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';
import { YearPicker } from '@/ui/YearPicker';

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
  const q = useAsync(async () => ({ year, groups: await standings(year) }), [year]);
  const groups = q.data?.year === year ? q.data.groups : null;
  return (
    <Screen back title="NBA standings">
      <YearPicker from={1970} to={current} value={year} onChange={setYear} spans />
      {!groups ? <View style={{ marginTop: 14 }}>{q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={6} h={46} />}</View> : groups.length ? groups.map((g) => (
        <Section key={g.name} title={g.name}>
          <Glass kind="table" variant="frost" radius={26} contentStyle={{ paddingVertical: 6 }}>
            {g.rows.map((t, i) => (
              <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                <T k="caption" style={{ width: 22 }}>{i + 1}</T>
                <Img uri={t.logo} size={22} label={t.name} />
                <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>{t.name}</T>
                <T k="headline" style={{ fontSize: 13 }}>{t.won}-{t.lost}</T>
              </View>
            ))}
          </Glass>
        </Section>
      )) : <View style={{ marginTop: 14 }}><Empty text="No table published for this season." /></View>}
    </Screen>
  );
}
