import React, { useState } from 'react';
import { usePageLook } from '@/ui/pageLook';
import { Enter } from '@/ui/Enter';
import { line } from '@/theme/tokens';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { elSeason, elSeasonPage } from '@/data/euroleague';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { Screen } from '@/ui/Screen';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';
import { YearPicker } from '@/ui/YearPicker';
import { Standings } from '@/ui/Standings';

type Tab = 'table' | 'results' | 'fixtures';

export default function EuroLeague() {
  const look = usePageLook('competitions', ['#F47B20', '#8A3A00']);
  const [tab, setTab] = useState<Tab>('table');
  const theme = useTheme();
  const r = useRouter();
  const current = Number(elSeason().slice(1));
  const [year, setYear] = useState(current);
  const q = useAsync(async () => ({ year, ...(await elSeasonPage(year)) }), [year]);
  const d = q.data?.year === year ? q.data : null;
  // one card per day, so dates are readable
  const byDay = new Map<string, NonNullable<typeof d>['results']>();
  for (const m of tab === 'table' ? [] : d?.[tab] ?? []) {
    const day = new Date(m.kickoff).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
    byDay.set(day, [...(byDay.get(day) ?? []), m]);
  }
  return (
    <Screen {...look} back title="EuroLeague" subtitle={d ? `Season ${d.season}` : undefined} onRefresh={q.reload}>
      <View style={{ marginBottom: 10 }}><YearPicker from={2007} to={current} value={year} onChange={setYear} spans /></View>
      <Chips<Tab> items={[{ id: 'table', label: 'Table' }, { id: 'results', label: 'Results' }, { id: 'fixtures', label: 'Fixtures' }]} value={tab} onChange={setTab} />
      <Enter key={tab} style={{ marginTop: 16 }}>
        {!d ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={90} />) : tab === 'table' ? (
          d.table.length ? (
            <>
              <Standings
                nameLabel="Team"
                columns={[{ label: 'P', width: 28 }, { label: '+/-', width: 44 }, { label: 'W', width: 30, strong: true }]}
                rows={d.table.map((t, i) => ({ key: String(t.id), rank: i + 1, name: t.name, logo: t.logo ?? null, zone: i < 6 ? theme.accent : null, sub: `${t.won} won  ${t.lost} lost`, values: [t.played, t.diff > 0 ? `+${t.diff}` : t.diff, t.won] }))}
              />
              <T k="caption" style={{ fontSize: 10, marginTop: 8, paddingHorizontal: 6 }}>Worked out from results: wins, then point difference. Official tie-breaks can differ.</T>
            </>
          ) : <Empty text="No games published yet." />
        ) : byDay.size ? (
          [...byDay.entries()].map(([day, items], i) => (
            <LeagueGroup key={day} title={day} items={items} i={i} live={0} collapsed={false} onToggle={() => {}} followed={false} />
          ))
        ) : <Empty text={tab === 'results' ? 'No results yet.' : 'No fixtures published.'} />}
      </Enter>
    </Screen>
  );
}
