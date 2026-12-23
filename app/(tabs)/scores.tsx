import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SPORTS } from '@/data/types';
import { matchesFor } from '@/data/espn';
import { calendar, constructorStandings, driverStandings, f1Headshots, lastRace } from '@/data/f1';
import { Group, groupMatches, isLive } from '@/data/order';
import { patch, toggleLeague, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Refresh, ScreenHead, Section, useScreenPadding } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { LeagueGroup } from '@/ui/LeagueGroup';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Glass } from '@/ui/Glass';
import { T } from '@/ui/Text';
import { colors } from '@/theme/tokens';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function DateStrip({ offset, onChange }: { offset: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
      {[-2, -1, 0, 1, 2, 3, 4].map((o) => {
        const d = new Date(Date.now() + o * 86400000);
        const on = o === offset;
        return (
          <Press key={o} onPress={() => onChange(o)} style={{ flex: 1 }} scale={0.92}>
            <Glass variant="flat" radius={18} tint={on ? 'accent' : undefined} contentStyle={{ alignItems: 'center', paddingVertical: 9 }}>
              <T k="micro" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 9, letterSpacing: 0.4, color: on ? '#fff' : colors.inkFaint }}>{o === 0 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' })}</T>
              <T k="headline" style={{ fontSize: 16, color: on ? '#fff' : colors.inkDim }}>{d.getDate()}</T>
            </Glass>
          </Press>
        );
      })}
    </View>
  );
}

type RowProps = { pos: string | number; name: string; sub: string; value: string | number; face?: React.ReactNode; first: boolean };
function Row({ pos, name, sub, value, face, first }: RowProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: first ? 0 : 0.5, borderColor: 'rgba(255,255,255,0.08)' }}>
      <T k="headline" style={{ width: 24, color: colors.inkFaint }}>{pos}</T>
      {face}
      <View style={{ flex: 1 }}>
        <T k="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 15 }}>{name}</T>
        {sub ? <T k="caption" numberOfLines={1}>{sub}</T> : null}
      </View>
      <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15 }}>{value}</T>
    </View>
  );
}

function F1Block() {
  const cal = useAsync(calendar, []);
  const last = useAsync(lastRace, []);
  const drivers = useAsync(driverStandings, []);
  const cons = useAsync(constructorStandings, []);
  const heads = useAsync(f1Headshots, []);
  const next = cal.data?.find((r) => r.start > Date.now());
  const face = (name: string, wiki?: string) => <PlayerImg name={name} lookup={wiki ?? name} direct={heads.data?.of(name)} sport="f1" wait={heads.loading} size={40} />;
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
        {drivers.loading ? <SkeletonList rows={4} h={52} /> : drivers.error ? <ErrorCard message={drivers.error} onRetry={drivers.reload} /> : (
          <Glass variant="frost" radius={26}>
            {drivers.data!.rows.slice(0, 22).map((d, i) => <Row key={d.name} first={!i} pos={d.pos} name={d.name} sub={d.team} value={d.points} face={face(d.name, d.wiki)} />)}
          </Glass>
        )}
      </Section>
      <Section title="Constructors">
        {cons.data && (
          <Glass variant="frost" radius={26}>
            {cons.data.map((c, i) => <Row key={c.name} first={!i} pos={c.pos} name={c.name} sub="" value={c.points} />)}
          </Glass>
        )}
      </Section>
      {last.data && (
        <Section title={`Last race: ${last.data.name}`}>
          <Glass variant="frost" radius={26}>
            {last.data.results.slice(0, 10).map((r, i) => <Row key={r.driver} first={!i} pos={r.pos} name={r.driver} sub={r.team} value={r.time} face={face(r.driver, r.wiki)} />)}
          </Glass>
        </Section>
      )}
    </View>
  );
}

export default function Scores() {
  const sport = useStore((s) => s.sport);
  const favLeagues = useStore((s) => s.favLeagues);
  const favTeams = useStore((s) => s.favTeams);
  const pad = useScreenPadding(true);
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const [liveOnly, setLiveOnly] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const day = useMemo(() => startOfDay(new Date(Date.now() + offset * 86400000)), [offset]);
  const want = `${sport}:${day.getTime()}`;
  const q = useAsync(async () => ({ key: `${sport}:${day.getTime()}`, list: await matchesFor(sport, day) }), [sport, day.getTime()], { pollMs: offset === 0 ? 30000 : undefined });
  const list = q.data?.key === want ? q.data.list : null; // never show another day's matches while loading
  const liveCount = (list ?? []).filter(isLive).length;
  const onlyLive = liveOnly && liveCount > 0;
  const groups = useMemo(() => groupMatches((list ?? []).filter((m) => !onlyLive || isLive(m)), favLeagues, favTeams), [list, onlyLive, favLeagues, favTeams]);

  // With a busy fixture list only the competitions you care about start open; the rest open with a tap.
  const busy = !onlyLive && (list?.length ?? 0) > 24;
  const isOpen = (g: Group, index: number) => open[g.key] ?? (!busy || g.followed || g.mine || index < 3);

  const header = (
    <View>
      <ScreenHead title="Scores" subtitle={list && sport !== 'f1' ? `${list.length} matches in ${new Set(list.map((m) => m.league)).size} competitions` : undefined} />
      <Chips items={SPORTS} value={sport} onChange={(s) => patch({ sport: s })} />
      {sport === 'f1' ? <F1Block /> : (
        <>
          <DateStrip offset={offset} onChange={setOffset} />
          <View style={{ marginTop: 14, marginBottom: 14 }}>
            {liveCount ? <Chips<'all' | 'live'> items={[{ id: 'all', label: 'All' }, { id: 'live', label: `Live (${liveCount})` }]} value={onlyLive ? 'live' : 'all'} onChange={(v) => setLiveOnly(v === 'live')} /> : null}
          </View>
          {!list && (q.loading ? <SkeletonList rows={4} h={120} /> : q.error ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={4} h={120} />)}
          {list && !list.length ? <Empty text="No matches on this day." /> : null}
        </>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pad}
      data={sport === 'f1' ? [] : groups}
      keyExtractor={(g) => g.key}
      ListHeaderComponent={header}
      showsVerticalScrollIndicator={false}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      refreshControl={<Refresh onRefresh={q.reload} />}
      renderItem={({ item: g, index }) => (
        <LeagueGroup
          title={g.title}
          logo={g.logo}
          items={g.items}
          live={g.live}
          i={index}
          collapsed={!isOpen(g, index)}
          onToggle={() => setOpen((o) => ({ ...o, [g.key]: !isOpen(g, index) }))}
          followed={g.followed}
          onFollow={g.slug ? () => toggleLeague(g.slug!) : undefined}
          onOpen={g.sport === 'football' && g.slug ? () => router.push({ pathname: '/league/[id]', params: { id: g.slug! } }) : undefined}
        />
      )}
    />
  );
}
