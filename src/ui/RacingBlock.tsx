import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { FIRST_YEAR, type Race, type Series, raceResults, races, riderStandings, teamStandings } from '@/data/racing';
import { f1Headshots } from '@/data/f1';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Chips } from './Chips';
import { Glass } from './Glass';
import { PlayerImg } from './Img';
import { Press } from './Press';
import { Section } from './Screen';
import { Empty, ErrorCard, SkeletonList } from './Skeleton';
import { T } from './Text';
import { YearPicker } from './YearPicker';
import { Standings } from './Standings';

type Tab = 'races' | 'riders' | 'teams';

function Row({ pos, name, sub, value, face, first, onPress }: { pos: string; name: string; sub: string; value: string | number; face?: React.ReactNode; first: boolean; onPress?: () => void }) {
  return (
    <Press onPress={onPress} scale={0.99}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: first ? 0 : 0.5, borderColor: line(0.08) }}>
        <T k="headline" style={{ width: 26, color: colors.inkFaint, fontSize: 13 }}>{pos}</T>
        {face}
        <View style={{ flex: 1 }}>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{name}</T>
          {sub ? <T k="caption" numberOfLines={1}>{sub}</T> : null}
        </View>
        <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 14 }}>{value}</T>
      </View>
    </Press>
  );
}

function Results({ series, year, race, onWho }: { series: Series; year: number; race: Race; onWho: (name: string, wiki?: string) => void }) {
  const q = useAsync(() => raceResults(series, year, race), [series, year, race.id], { fresh: true });
  if (!q.data) return <View style={{ padding: 14 }}>{q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <T k="caption">Loading results...</T>}</View>;
  if (!q.data.length) return <T k="caption" style={{ padding: 14 }}>No classification published.</T>;
  return (
    <View>
      {q.data.map((s) => (
        <View key={s.title}>
          <T k="micro" style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 }}>{s.title}</T>
          {s.rows.map((r, i) => <Row key={r.name + i} first={!i} pos={r.pos} name={r.name} sub={[r.team, r.time].filter(Boolean).join(' · ')} value={r.points ? `+${r.points}` : ''} onPress={() => onWho(r.name, r.wiki)} />)}
        </View>
      ))}
    </View>
  );
}

/** A whole championship season: every race and its result, and the final or current tables. */
export function RacingBlock({ series }: { series: Series }) {
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const [tab, setTab] = useState<Tab>('races');
  const [open, setOpen] = useState<string | null>(null);
  const theme = useTheme();
  const r = useRouter();
  const cal = useAsync(() => races(series, year), [series, year], { fresh: true });
  const table = useAsync(async () => (tab === 'riders' ? riderStandings(series, year) : tab === 'teams' ? teamStandings(year) : []), [series, year, tab], { fresh: true });
  const heads = useAsync(() => (series === 'f1' ? f1Headshots() : Promise.resolve({ of: () => null as string | null })), [series]);
  const person = series === 'f1' ? 'Drivers' : 'Riders';
  const next = year === now ? cal.data?.find((x) => !x.done) : undefined;
  const onWho = (name: string, wiki?: string) => r.push({ pathname: '/legend', params: wiki ? { title: wiki } : { name } } as never);
  const tabs: { id: Tab; label: string }[] = [{ id: 'races', label: 'Races' }, { id: 'riders', label: person }, ...(series === 'f1' && year >= 1958 ? [{ id: 'teams' as const, label: 'Teams' }] : [])];
  const shown: Tab = tabs.some((t) => t.id === tab) ? tab : 'riders';

  return (
    <View style={{ marginTop: 14, gap: 12 }}>
      <YearPicker from={FIRST_YEAR[series]} to={now} value={year} onChange={(y) => { setYear(y); setOpen(null); }} />
      <Chips<Tab> items={tabs} value={shown} onChange={setTab} />
      {next && shown === 'races' ? (
        <Glass variant="liquid" radius={26} contentStyle={{ padding: 18, gap: 4 }}>
          <T k="micro">Next race · round {next.round}</T>
          <T k="title" style={{ fontSize: 18 }}>{next.name}</T>
          <T k="caption">{next.place}</T>
          <T k="headline" style={{ marginTop: 6, fontSize: 14 }}>{new Date(next.start).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</T>
        </Glass>
      ) : null}
      {shown === 'races' ? (
        !cal.data ? (cal.error && !cal.loading ? <ErrorCard message={cal.error} onRetry={cal.reload} /> : <SkeletonList rows={5} h={56} />) : cal.data.length ? (
          <Glass variant="frost" radius={26}>
            {cal.data.map((x, i) => (
              <View key={x.id} style={{ borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                <Press onPress={() => x.done && setOpen(open === x.id ? null : x.id)} scale={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
                    <T k="headline" style={{ width: 24, fontSize: 13, color: colors.inkFaint }}>{x.round}</T>
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{x.name}</T>
                      <T k="caption" numberOfLines={1}>{[new Date(x.start).toLocaleDateString([], { day: 'numeric', month: 'short' }), x.place].filter(Boolean).join(' · ')}</T>
                    </View>
                    {x.done ? open === x.id ? <ChevronUp size={16} color={theme.accentSoft} /> : <ChevronDown size={16} color={colors.inkDim} /> : null}
                  </View>
                </Press>
                {open === x.id ? <Results series={series} year={year} race={x} onWho={onWho} /> : null}
              </View>
            ))}
          </Glass>
        ) : <Empty text="No races listed for this season." />
      ) : (
        <Section title={`${shown === 'teams' ? 'Constructors' : person} ${year}`}>
          {!table.data ? (table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={52} />) : table.data.length ? (
            <Standings
              nameLabel={shown === 'teams' ? 'Constructor' : person.slice(0, -1)}
              columns={[{ label: 'Gap', width: 46 }, { label: 'Pts', width: 46, strong: true }]}
              rows={table.data.map((d, i) => {
                const gap = Number(table.data![0].points) - Number(d.points);
                return {
                  key: d.name + i,
                  rank: d.pos,
                  name: d.name,
                  sub: [d.team, d.wins ? `${d.wins} wins` : ''].filter(Boolean).join(' · '),
                  values: [gap > 0 ? `-${Math.round(gap * 10) / 10}` : '', d.points],
                  face: shown === 'riders' && year === now ? <PlayerImg name={d.name} lookup={d.wiki ?? d.name} direct={heads.data?.of(d.name)} sport="f1" size={34} /> : undefined,
                  onPress: shown === 'riders' ? () => onWho(d.name, d.wiki) : undefined,
                };
              })}
            />
          ) : <Empty text="No standings published for this season." />}
        </Section>
      )}
    </View>
  );
}
