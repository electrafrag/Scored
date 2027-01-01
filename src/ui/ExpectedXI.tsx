import React from 'react';
import { View } from 'react-native';
import { expectedXI, type Expected } from '@/data/expectedXI';
import type { LineupPlayer, Match, Team } from '@/data/types';
import { useAsync } from '@/state/useAsync';
import { line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img } from './Img';
import { Pitch } from './Pitch';
import { Press } from './Press';
import { Empty, ErrorCard, SkeletonList } from './Skeleton';
import { T } from './Text';

function Side({ team, x, onPlayer }: { team: Team; x: Expected; onPlayer: (p: LineupPlayer) => void }) {
  // the least settled places first: those are the ones worth reading
  const open = [...x.lineup.players].sort((a, b) => (x.starts[a.id!] ?? 0) - (x.starts[b.id!] ?? 0)).slice(0, 4).filter((p) => (x.starts[p.id!] ?? 0) < x.from);
  const row = (key: string, name: string, note: string, onPress?: () => void) => (
    <Press key={key} disabled={!onPress} onPress={onPress} scale={0.99}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 7, borderTopWidth: 0.5, borderColor: line(0.08) }}>
        <T k="body" numberOfLines={1} style={{ flex: 1 }}>{name}</T>
        <T k="caption">{note}</T>
      </View>
    </Press>
  );
  return (
    <Glass variant="frost" radius={24} style={{ marginTop: 14 }} contentStyle={{ padding: 14, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <Img uri={team.logo} size={20} label={team.name} />
        <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{team.name}</T>
      </View>
      {x.missing.length ? <T k="micro">Out</T> : null}
      {x.missing.map((p) => row(`out${p.name}`, p.name, p.why))}
      {open.length ? <T k="micro" style={{ marginTop: x.missing.length ? 8 : 0 }}>Least certain</T> : <T k="caption">{`The same eleven started all of the last ${x.from}.`}</T>}
      {open.map((p) => row(p.id!, p.name, `Started ${x.starts[p.id!] ?? 0} of the last ${x.from}`, () => onPlayer(p)))}
    </Glass>
  );
}

/** A guess at both line-ups, shown only until the real ones are published. */
export function ExpectedLineups({ m, onPlayer }: { m: Match; onPlayer: (p: LineupPlayer) => void }) {
  const league = m.leagueSlug ?? 'all';
  const ids = [m.home.espnId ?? '', m.away.espnId ?? ''] as const;
  const q = useAsync(async () => {
    const [home, away] = await Promise.allSettled(ids.map((id) => expectedXI(league, id, m.kickoff)));
    if (home.status === 'rejected' && away.status === 'rejected') throw home.reason;
    return { home: home.status === 'fulfilled' ? home.value : null, away: away.status === 'fulfilled' ? away.value : null };
  }, [m.id, league, m.kickoff], { keep: `expected:${m.id}` });
  if (!q.data) return q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={2} h={220} />;
  const { home, away } = q.data;
  if (!home && !away) return <Empty text="Lineups are not published yet, and there are too few recent ones to predict from." />;
  return (
    <View style={{ gap: 4 }}>
      <T k="caption" style={{ marginBottom: 8 }}>{"Scored's prediction from each team's last matches, not team news. In tests it named 8 or 9 of the 11 on average. The real lineups replace it about an hour before kick-off."}</T>
      <Pitch expected league={league} event="" homeTeam={m.home} awayTeam={m.away} home={home?.lineup} away={away?.lineup} onPlayer={onPlayer} />
      {home ? <Side team={m.home} x={home} onPlayer={onPlayer} /> : null}
      {away ? <Side team={m.away} x={away} onPlayer={onPlayer} /> : null}
    </View>
  );
}

