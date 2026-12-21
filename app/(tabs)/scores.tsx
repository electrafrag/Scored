import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SPORTS } from '@/data/types';
import { matchesFor } from '@/data/espn';
import { calendar, lastRace, driverStandings, constructorStandings } from '@/data/f1';
import { patch, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { LeagueGroup, groupByLeague } from '@/ui/LeagueGroup';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { Press } from '@/ui/Press';
import { Glass } from '@/ui/Glass';
import { T } from '@/ui/Text';
import { colors } from '@/theme/tokens';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function DateStrip({ offset, onChange }: { offset: number; onChange: (n: number) => void }) {
  const days = Array.from({ length: 9 }, (_, i) => i - 3);
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
      {days.slice(1, 8).map((o) => {
        const d = new Date(Date.now() + o * 86400000);
        const on = o === offset;
        return (
          <Press key={o} onPress={() => onChange(o)} style={{ flex: 1 }} scale={0.92}>
            <Glass variant="flat" radius={18} tint={on ? 'rgba(139,92,246,0.55)' : 'rgba(18,15,34,0.5)'} contentStyle={{ alignItems: 'center', paddingVertical: 9 }}>
              <T k="micro" style={{ fontSize: 9, color: on ? '#fff' : colors.inkFaint }}>{o === 0 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' })}</T>
              <T k="headline" style={{ fontSize: 16, color: on ? '#fff' : colors.inkDim }}>{d.getDate()}</T>
            </Glass>
          </Press>
        );
      })}
    </View>
  );
}

function F1Block() {
  const cal = useAsync(calendar, []);
  const last = useAsync(lastRace, []);
  const drivers = useAsync(driverStandings, []);
  const cons = useAsync(constructorStandings, []);
  const next = cal.data?.find((r) => r.start > Date.now());
  return (
    <View>
      {next && (
        <Section title="Next race">
          <Glass variant="liquid" radius={28} contentStyle={{ padding: 20, gap: 4 }}>
            <T k="micro">Round {next.round}</T>
            <T k="title">{next.name}</T>
            <T k="body">{next.circuit}, {next.locality}</T>
            <T k="headline" style={{ marginTop: 8 }}>{new Date(next.start).toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</T>
          </Glass>
        </Section>
      )}
      <Section title={`Drivers ${drivers.data?.season ?? ''}`}>
        {drivers.loading ? <SkeletonList rows={4} h={48} /> : drivers.error ? <ErrorCard message={drivers.error} onRetry={drivers.reload} /> : (
          <Glass variant="frost" radius={26}>
            {drivers.data!.rows.slice(0, 12).map((d, i) => (
              <View key={d.name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                <T k="headline" style={{ width: 28, color: colors.inkFaint }}>{d.pos}</T>
                <View style={{ flex: 1 }}>
                  <T k="headline" numberOfLines={1}>{d.name}</T>
                  <T k="caption">{d.team}</T>
                </View>
                <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold' }}>{d.points}</T>
              </View>
            ))}
          </Glass>
        )}
      </Section>
      <Section title="Constructors">
        {cons.data && (
          <Glass variant="frost" radius={26}>
            {cons.data.slice(0, 10).map((c, i) => (
              <View key={c.name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                <T k="headline" style={{ width: 28, color: colors.inkFaint }}>{c.pos}</T>
                <T k="headline" style={{ flex: 1 }}>{c.name}</T>
                <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold' }}>{c.points}</T>
              </View>
            ))}
          </Glass>
        )}
      </Section>
      {last.data && (
        <Section title={`Last race: ${last.data.name}`}>
          <Glass variant="frost" radius={26}>
            {last.data.results.slice(0, 10).map((r, i) => (
              <View key={r.driver} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)' }}>
                <T k="headline" style={{ width: 28, color: colors.inkFaint }}>{r.pos}</T>
                <View style={{ flex: 1 }}>
                  <T k="headline" numberOfLines={1}>{r.driver}</T>
                  <T k="caption">{r.team}</T>
                </View>
                <T k="caption">{r.time}</T>
              </View>
            ))}
          </Glass>
        </Section>
      )}
    </View>
  );
}

export default function Scores() {
  const sport = useStore((s) => s.sport);
  const [offset, setOffset] = useState(0);
  const day = useMemo(() => startOfDay(new Date(Date.now() + offset * 86400000)), [offset]);
  const q = useAsync(() => (sport === 'f1' ? Promise.resolve([]) : matchesFor(sport, day)), [sport, day.getTime()], { pollMs: offset === 0 ? 30000 : undefined });
  const groups = useMemo(() => groupByLeague(q.data ?? []), [q.data]);
  const liveCount = (q.data ?? []).filter((m) => m.status === 'live' || m.status === 'halftime').length;

  return (
    <Screen title="Scores" subtitle={sport !== 'f1' && liveCount ? `${liveCount} live now` : undefined} tabs refreshing={false} onRefresh={q.reload}>
      <Chips items={SPORTS} value={sport} onChange={(s) => patch({ sport: s })} />
      {sport === 'f1' ? (
        <F1Block />
      ) : (
        <>
          <DateStrip offset={offset} onChange={setOffset} />
          <View style={{ marginTop: 20 }}>
            {q.loading && !q.data ? <SkeletonList rows={4} h={120} /> : q.error && !q.data ? <ErrorCard message={q.error} onRetry={q.reload} /> : groups.length === 0 ? <Empty text="No matches on this day." /> : groups.map((g, i) => (
              <Animated.View key={g.league} entering={FadeInDown.delay(i * 60).springify().damping(18)}>
                <LeagueGroup {...g} />
              </Animated.View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
