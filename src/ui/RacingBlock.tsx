import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { FIRST_YEAR, type Race, type Series, f1Winners, raceResults, races, riderStandings, teamStandings } from '@/data/racing';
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
import { ColorRow, Entry, Podium, shortTeam, teamColor } from './Podium';

type Tab = 'races' | 'riders' | 'teams';

export function Results({ series, year, race, onWho }: { series: Series; year: number; race: Race; onWho: (name: string, wiki?: string) => void }) {
  const q = useAsync(() => raceResults(series, year, race), [series, year, race.id], { fresh: true });
  if (!q.data) return <View style={{ paddingTop: 10 }}>{q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={54} />}</View>;
  if (!q.data.length) return <T k="caption" style={{ padding: 14 }}>No classification published.</T>;
  return (
    <View style={{ paddingTop: 6, gap: 6 }}>
      {q.data.map((s) => {
        const entries: Entry[] = s.rows.map((r, i) => ({
          key: r.name + i,
          rank: r.pos === 'R' ? 'DNF' : r.pos,
          name: r.name,
          sub: shortTeam(r.team),
          value: r.points ? `+${r.points}` : '',
          note: r.time,
          color: teamColor(r.team),
          face: <PlayerImg name={r.name} lookup={r.wiki ?? r.name} sport={series} size={38} />,
          onPress: () => onWho(r.name, r.wiki),
        }));
        return (
          <View key={s.title} style={{ gap: 6 }}>
            <T k="headline" style={{ fontSize: 13, paddingTop: 8, paddingHorizontal: 4 }}>{s.title}</T>
            <Podium items={entries.slice(0, 3).map((e) => ({ ...e, value: e.rank, note: String(e.value), name: e.name.split(' ').slice(-1)[0], face: <PlayerImg name={e.name} lookup={s.rows.find((r) => r.name === e.name)?.wiki ?? e.name} sport={series} size={66} /> }))} />
            {entries.map((e) => <ColorRow key={e.key} e={e} />)}
          </View>
        );
      })}
    </View>
  );
}

/** The season's table: a podium, then everyone with a bar showing how close they are to the leader. */
export function Championship({ series, year, kind }: { series: Series; year: number; kind: 'riders' | 'teams' }) {
  const now = new Date().getFullYear();
  const table = useAsync(() => (kind === 'riders' ? riderStandings(series, year) : teamStandings(year)), [series, year, kind], { fresh: true });
  const heads = useAsync(() => (series === 'f1' ? f1Headshots() : Promise.resolve({ of: () => null as string | null })), [series]);
  const r = useRouter();
  const onWho = (name: string, wiki?: string) => r.push({ pathname: '/legend', params: wiki ? { title: wiki } : { name } } as never);
  const shown = kind;
  return (
    <>
          {!table.data ? (table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={56} />) : table.data.length ? (() => {
            const lead = Number(table.data[0].points) || 1;
            const entries: Entry[] = table.data.map((d, i) => {
              const gap = Math.round((Number(table.data![0].points) - Number(d.points)) * 10) / 10;
              return {
                key: d.name + i,
                rank: d.pos,
                name: shown === 'teams' ? shortTeam(d.name) : d.name,
                sub: [shortTeam(d.team), d.wins ? `${d.wins} wins` : ''].filter(Boolean).join(' · '),
                value: d.points,
                note: gap > 0 ? `-${gap}` : 'Leader',
                color: teamColor(d.team || d.name),
                face: shown === 'riders' ? <PlayerImg name={d.name} lookup={d.wiki ?? d.name} direct={year === now ? heads.data?.of(d.name) : undefined} sport={series} size={38} /> : undefined,
                onPress: shown === 'riders' ? () => onWho(d.name, d.wiki) : undefined,
              };
            });
            return (
              <View style={{ gap: 7 }}>
                <Podium items={entries.slice(0, 3).map((e) => ({ ...e, note: `P${e.rank}`, sub: undefined }))} />
                {entries.map((e) => <ColorRow key={e.key} e={e} share={Number(e.value) / lead} />)}
                {table.data.some((d) => d.summed) ? <T k="caption" style={{ paddingHorizontal: 4 }}>Added up from race and sprint results, so later penalties may not be included.</T> : null}
              </View>
            );
          })() : <Empty text="No standings published for this season." />}
    </>
  );
}

/** A whole championship season: every race and its result, and the final or current tables. */
export function RacingBlock({ series }: { series: Series }) {
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  const [tab, setTab] = useState<Tab>('races');
  const theme = useTheme();
  const r = useRouter();
  const cal = useAsync(() => races(series, year), [series, year], { fresh: true });
  const winners = useAsync(() => (series === 'f1' ? f1Winners(year) : Promise.resolve({} as Record<string, { name: string; team: string }>)), [series, year], { fresh: true });
  const person = series === 'f1' ? 'Drivers' : 'Riders';
  const next = year === now ? cal.data?.find((x) => !x.done) : undefined;
  const openRace = (id: string) => r.push({ pathname: '/race', params: { series, year: String(year), id } } as never);
  const tabs: { id: Tab; label: string }[] = [{ id: 'races', label: 'Races' }, { id: 'riders', label: person }, ...(series === 'f1' && year >= 1958 ? [{ id: 'teams' as const, label: 'Teams' }] : [])];
  const shown: Tab = tabs.some((t) => t.id === tab) ? tab : 'riders';

  return (
    <View style={{ marginTop: 14, gap: 12 }}>
      <YearPicker from={FIRST_YEAR[series]} to={now} value={year} onChange={setYear} />
      <Chips<Tab> items={tabs} value={shown} onChange={setTab} />
      {next && shown === 'races' ? (
        <Press onPress={() => openRace(next.id)} scale={0.98}>
        <Glass variant="liquid" radius={26} contentStyle={{ padding: 18, gap: 4 }}>
          <T k="micro">Next race · round {next.round}</T>
          <T k="title" style={{ fontSize: 18 }}>{next.name}</T>
          <T k="caption">{next.place}</T>
          <T k="headline" style={{ marginTop: 6, fontSize: 14 }}>{new Date(next.start).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</T>
        </Glass>
        </Press>
      ) : null}
      {shown === 'races' ? (
        !cal.data ? (cal.error && !cal.loading ? <ErrorCard message={cal.error} onRetry={cal.reload} /> : <SkeletonList rows={5} h={76} />) : cal.data.length ? (
          <View style={{ gap: 8 }}>
            {cal.data.map((x) => {
              const won = winners.data?.[x.id];
              const isNext = next?.id === x.id;
              const date = new Date(x.start);
              const tint = won ? teamColor(won.team) : isNext ? theme.accent : line(0.18);
              return (
                <View key={x.id}>
                  <Press onPress={() => openRace(x.id)} scale={0.98}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 20, backgroundColor: 'rgba(12,10,22,0.66)', borderWidth: isNext ? 1.5 : 0.5, borderColor: isNext ? theme.accent : line(0.1) }}>
                      <View style={{ width: 52, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderBottomWidth: 3, borderColor: tint }}>
                        <T k="num" style={{ fontSize: 21, lineHeight: 25, color: '#fff' }}>{date.getDate()}</T>
                        <T k="caption" style={{ fontSize: 10 }}>{date.toLocaleDateString([], { month: 'short' })}</T>
                      </View>
                      <View style={{ flex: 1 }}>
                        <T k="caption" style={{ fontSize: 10, color: isNext ? theme.accentSoft : colors.inkFaint }}>{isNext ? `Next up, round ${x.round}` : `Round ${x.round}`}</T>
                        <T k="headline" numberOfLines={1} style={{ fontSize: 14, color: '#fff' }}>{x.name}</T>
                        <T k="caption" numberOfLines={1} style={{ fontSize: 11 }}>{x.place}</T>
                        {won ? <T k="caption" numberOfLines={1} style={{ fontSize: 11, color: tint }}>Winner: {won.name}</T> : null}
                      </View>
                      <ChevronRight size={17} color={colors.inkDim} />
                    </View>
                  </Press>
                </View>
              );
            })}
          </View>
        ) : <Empty text="No races listed for this season." />
      ) : (
        <Section title={`${shown === 'teams' ? 'Constructors' : person} ${year}`}>
          <Championship series={series} year={year} kind={shown === 'teams' ? 'teams' : 'riders'} />
        </Section>
      )}
    </View>
  );
}
