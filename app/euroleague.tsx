import React, { useState } from 'react';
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

type Tab = 'table' | 'results' | 'fixtures';

export default function EuroLeague() {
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
    <Screen back title="EuroLeague" subtitle={d ? `Season ${d.season}` : undefined} onRefresh={q.reload}>
      <View style={{ marginBottom: 10 }}><YearPicker from={2007} to={current} value={year} onChange={setYear} spans /></View>
      <Chips<Tab> items={[{ id: 'table', label: 'Table' }, { id: 'results', label: 'Results' }, { id: 'fixtures', label: 'Fixtures' }]} value={tab} onChange={setTab} />
      <View style={{ marginTop: 16 }}>
        {!d ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={90} />) : tab === 'table' ? (
          d.table.length ? (
            <>
              <Glass kind="table" variant="frost" radius={26} contentStyle={{ paddingVertical: 8 }}>
                <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 6, gap: 8 }}>
                  <T k="micro" style={{ width: 22 }}>#</T>
                  <T k="micro" style={{ flex: 1 }}>Team</T>
                  {['P', 'W', 'L', '+/-'].map((h) => <T key={h} k="micro" style={{ width: h === '+/-' ? 40 : 24, textAlign: 'right' }}>{h}</T>)}
                </View>
                {d.table.map((t, i) => (
                  <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, gap: 8, borderTopWidth: 0.5, borderColor: line(0.08) }}>
                    <T k="caption" style={{ width: 22, color: i < 6 ? theme.accentSoft : undefined }}>{i + 1}</T>
                    <Img uri={t.logo} size={20} label={t.name} />
                    <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>{t.name}</T>
                    <T k="caption" style={{ width: 24, textAlign: 'right' }}>{t.played}</T>
                    <T k="headline" style={{ width: 24, textAlign: 'right', fontSize: 13 }}>{t.won}</T>
                    <T k="caption" style={{ width: 24, textAlign: 'right' }}>{t.lost}</T>
                    <T k="caption" style={{ width: 40, textAlign: 'right' }}>{t.diff > 0 ? `+${t.diff}` : t.diff}</T>
                  </View>
                ))}
              </Glass>
              <T k="caption" style={{ fontSize: 10, marginTop: 8, paddingHorizontal: 6 }}>Worked out from results: wins, then point difference. Official tie-breaks can differ.</T>
            </>
          ) : <Empty text="No games published yet." />
        ) : byDay.size ? (
          [...byDay.entries()].map(([day, items], i) => (
            <LeagueGroup key={day} title={day} items={items} i={i} live={0} collapsed={false} onToggle={() => {}} followed={false} />
          ))
        ) : <Empty text={tab === 'results' ? 'No results yet.' : 'No fixtures published.'} />}
      </View>
    </Screen>
  );
}
