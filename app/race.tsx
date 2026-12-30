import React, { useState } from 'react';
import { F1_TINT, MOTOGP_TINT, usePageLook } from '@/ui/pageLook';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type Series, races } from '@/data/racing';
import { useAsync } from '@/state/useAsync';
import { Chips } from '@/ui/Chips';
import { CircuitCard } from '@/ui/CircuitCard';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Championship, Results } from '@/ui/RacingBlock';
import { Screen } from '@/ui/Screen';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';

type Tab = 'results' | 'circuit' | 'records' | 'riders' | 'teams';

/** One Grand Prix as a page of its own, laid out like a competition page. */
export default function RacePage() {
  const p = useLocalSearchParams<{ series?: string; year?: string; id?: string }>();
  const series: Series = p.series === 'motogp' ? 'motogp' : 'f1';
  const year = Number(p.year) || new Date().getFullYear();
  const r = useRouter();
  const look = usePageLook('racing', series === 'f1' ? F1_TINT : MOTOGP_TINT);
  const cal = useAsync(() => races(series, year), [series, year]);
  const race = cal.data?.find((x) => x.id === p.id);
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (race?.done ? 'results' : 'circuit');
  const tabs: { id: Tab; label: string }[] = [
    { id: 'results', label: 'Results' },
    { id: 'circuit', label: 'Circuit' },
    { id: 'records', label: 'Records' },
    { id: 'riders', label: series === 'f1' ? 'Drivers' : 'Riders' },
    ...(series === 'f1' && year >= 1958 ? [{ id: 'teams' as const, label: 'Teams' }] : []),
  ];
  const date = race ? new Date(race.start).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : undefined;
  return (
    <Screen back title={race?.name ?? 'Race'} subtitle={date} {...look} onRefresh={cal.reload}>
      {!race ? (
        cal.loading || (!cal.data && !cal.error) ? <SkeletonList rows={4} h={80} /> : cal.error ? <ErrorCard message={cal.error} onRetry={cal.reload} /> : <Empty text="This race is not listed." />
      ) : (
        <View style={{ gap: 12 }}>
          <Glass variant="liquid" radius={28} contentStyle={{ padding: 18, gap: 3 }}>
            <T k="micro">{`${series === 'f1' ? 'Formula 1' : 'MotoGP'} ${year}, round ${race.round}`}</T>
            <T k="title" style={{ fontSize: 19 }}>{race.place}</T>
            <T k="caption">{race.done ? 'Finished' : new Date(race.start) > new Date() ? `In ${Math.max(1, Math.ceil((race.start - Date.now()) / 86400000))} days` : 'Race weekend'}</T>
          </Glass>
          <Chips<Tab> items={tabs} value={tab} onChange={setPicked} />
          <Enter key={tab}>
            {tab === 'results' ? (race.done ? <Results series={series} year={year} race={race} onWho={(name, wiki) => r.push({ pathname: '/legend', params: wiki ? { title: wiki } : { name } } as never)} /> : <Empty text="The results appear after the race." />)
              : tab === 'circuit' ? <CircuitCard series={series} year={year} race={race} part="track" />
              : tab === 'records' ? <CircuitCard series={series} year={year} race={race} part="records" />
              : <View style={{ gap: 7 }}><T k="caption" style={{ paddingHorizontal: 4 }}>{year === new Date().getFullYear() ? 'Championship as it stands now' : `Final ${year} championship`}</T><Championship series={series} year={year} kind={tab} /></View>}
          </Enter>
        </View>
      )}
    </Screen>
  );
}
