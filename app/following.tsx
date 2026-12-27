import React from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { newsFor } from '@/data/espn';
import { playerPage, teamPage } from '@/data/espnStats';
import { FavPlayer, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { colors, line } from '@/theme/tokens';
import { Glass } from '@/ui/Glass';
import { PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Screen, Section } from '@/ui/Screen';
import { Empty, SkeletonList } from '@/ui/Skeleton';
import { T } from '@/ui/Text';

const day = (d: string | number) => new Date(d).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });

function Player({ f }: { f: FavPlayer }) {
  const r = useRouter();
  const q = useAsync(async () => {
    const p = await playerPage(String(f.id), f.sport ?? 'football', f.league ?? 'nba');
    const team = p.team && p.sport === 'football' ? await teamPage(p.team.slug, p.team.id).catch(() => null) : null;
    const next = team?.fixtures.find((x) => !x.done && x.date > Date.now() - 2 * 3600_000);
    return { p, next };
  }, [f.id]);
  const d = q.data;
  const last = d?.p.games[0];
  const row = (label: string, text: string) => (
    <View style={{ flexDirection: 'row', gap: 10, paddingTop: 8 }}>
      <T k="caption" style={{ width: 62 }}>{label}</T>
      <T k="headline" numberOfLines={2} style={{ flex: 1, fontSize: 13 }}>{text}</T>
    </View>
  );
  return (
    <Press onPress={() => r.push({ pathname: '/player/[id]', params: f.sport === 'basketball' ? { id: String(f.id), sport: f.sport, league: f.league ?? 'nba' } : { id: String(f.id) } })} scale={0.99}>
      <Glass variant="frost" radius={26} style={{ marginBottom: 12 }} contentStyle={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PlayerImg name={f.name} direct={f.photo} sport={f.sport} size={44} />
          <View style={{ flex: 1 }}>
            <T k="headline" numberOfLines={1}>{f.name}</T>
            <T k="caption" numberOfLines={1}>{d?.p.team?.name ?? (q.error ? q.error : ' ')}</T>
          </View>
        </View>
        {last ? row('Last', `${last.result} ${last.score} ${last.home ? 'v' : 'at'} ${last.opp}, ${day(last.date)}`) : null}
        {d?.next ? row('Next', `${d.next.home.name} v ${d.next.away.name}, ${day(d.next.date)}`) : null}
      </Glass>
    </Press>
  );
}

export default function Following() {
  const players = useStore((s) => s.favPlayers);
  // headlines naming a followed player, by full name or surname
  const news = useAsync(async () => {
    const all = (await Promise.all([newsFor('football').catch(() => []), newsFor('basketball').catch(() => [])])).flat();
    const names = players.flatMap((p) => [p.name, p.name.split(' ').slice(-1)[0]].filter((n) => n.length > 3)).map((n) => n.toLowerCase());
    return all.filter((a) => names.some((n) => `${a.title} ${a.summary}`.toLowerCase().includes(n))).slice(0, 15);
  }, [players.map((p) => p.id).join()]);
  return (
    <Screen back title="Followed players" subtitle="Their matches and news">
      {!players.length ? <Empty text="Open a player and tap Follow. Their matches and news appear here." /> : players.map((f) => <Player key={f.id} f={f} />)}
      {players.length ? (
        <Section title="News">
          {news.loading && !news.data ? <SkeletonList rows={2} h={70} /> : !news.data?.length ? <Empty text="No current headline names a player you follow." /> : (
            <Glass variant="frost" radius={26}>
              {news.data.map((a, i) => (
                <Press key={a.url} onPress={() => void Linking.openURL(a.url)} scale={0.99}>
                  <View style={{ padding: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
                    <T k="headline" style={{ fontSize: 14 }}>{a.title}</T>
                    <T k="caption" style={{ color: colors.inkDim }}>{[a.source, day(a.published)].join(', ')}</T>
                  </View>
                </Press>
              ))}
            </Glass>
          )}
        </Section>
      ) : null}
    </Screen>
  );
}
