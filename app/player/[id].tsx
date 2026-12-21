import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { playerPage } from '@/data/espnStats';
import { togglePlayer, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { ColumnChart } from '@/ui/ColumnChart';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors } from '@/theme/tokens';

const Fact = ({ l, v }: { l: string; v?: string | number | null }) =>
  v ? (
    <View style={{ width: '33%', marginBottom: 14 }}>
      <T k="micro">{l}</T>
      <T k="headline" numberOfLines={1} style={{ fontSize: 14, marginTop: 2 }}>{v}</T>
    </View>
  ) : null;

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRouter();
  const favs = useStore((s) => s.favPlayers);
  const q = useAsync(() => playerPage(id), [id]);
  const p = q.data;
  const [split, setSplit] = useState(0);
  const [metric, setMetric] = useState<string | null>(null);
  const following = favs.some((x) => String(x.id) === String(id));

  const split0 = p?.splits[Math.min(split, (p?.splits.length ?? 1) - 1)];
  const metrics = useMemo(() => {
    if (!p) return [];
    const wanted = ['totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'foulsCommitted', 'yellowCards', 'saves'];
    const have = p.gameLabels.filter((g) => wanted.includes(g.name));
    return have.length ? have : p.gameLabels.slice(0, 5);
  }, [p]);
  const active = metric ?? metrics[0]?.name;
  const chart = useMemo(() => {
    if (!p || !active) return [];
    return p.games.slice(0, 12).reverse().map((g) => ({ label: g.opp.slice(0, 3).toUpperCase(), value: g.stats[active] ?? 0 }));
  }, [p, active]);
  const shown = (split0?.stats ?? []).filter((s) => s.display && Number.isFinite(s.value));

  return (
    <Screen back title={p?.name ?? 'Player'} subtitle={p ? [p.position, p.team?.name].filter(Boolean).join(' · ') : undefined}>
      {q.loading && !p ? <SkeletonList rows={3} h={120} /> : q.error && !p ? <ErrorCard message={q.error} onRetry={q.reload} /> : p && (
        <>
          <Enter>
            <Glass variant="liquid" radius={32} contentStyle={{ padding: 20 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 }}>
                <Img uri={p.photo} size={84} round label={p.name} fit="cover" />
                <View style={{ flex: 1, gap: 6 }}>
                  <T k="title" numberOfLines={2}>{p.name}</T>
                  {p.team ? (
                    <Press onPress={() => r.push({ pathname: '/team/[id]', params: { id: p.team!.id, league: p.team!.slug || 'eng.1' } })}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Img uri={p.team.logo} size={18} label={p.team.name} /><T k="caption">{p.team.name}{p.jersey ? ` · #${p.jersey}` : ''}</T></View>
                    </Press>
                  ) : null}
                </View>
                <Press onPress={() => togglePlayer({ id: Number(id), name: p.name, photo: p.photo })}>
                  <Glass variant="flat" radius={999} tint={following ? 'rgba(139,92,246,0.6)' : undefined} contentStyle={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Heart size={18} color="#fff" fill={following ? '#fff' : 'transparent'} />
                  </Glass>
                </Press>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                <Fact l="Age" v={p.age} />
                <Fact l="Nationality" v={p.nation} />
                <Fact l="Height" v={p.height} />
                <Fact l="Weight" v={p.weight} />
                <Fact l="Born" v={p.born} />
                <Fact l="Birthplace" v={p.birthPlace} />
              </View>
            </Glass>
          </Enter>

          {p.splits.length > 0 && (
            <Section title="Season stats">
              <Chips<number> items={p.splits.map((s, i) => ({ id: i, label: s.label.replace(/^\d{4}-\d{2}\s*/, '') }))} value={split} onChange={setSplit} />
              <Enter key={split} style={{ marginTop: 12 }}>
                <Glass variant="frost" radius={26} contentStyle={{ padding: 18, flexDirection: 'row', flexWrap: 'wrap' }}>
                  {shown.map((s) => (
                    <View key={s.name} style={{ width: '33.33%', marginBottom: 16 }}>
                      <T k="num" style={{ fontSize: 24 }}>{s.display === s.label ? s.value : s.value}</T>
                      <T k="caption" numberOfLines={1} style={{ fontSize: 11 }}>{s.display}</T>
                    </View>
                  ))}
                </Glass>
              </Enter>
            </Section>
          )}

          {chart.length > 0 && (
            <Section title="Last matches">
              <Chips<string> items={metrics.map((m) => ({ id: m.name, label: m.label }))} value={active!} onChange={setMetric} />
              <Enter style={{ marginTop: 12 }}>
                <Glass variant="frost" radius={26} contentStyle={{ padding: 16 }}>
                  <ColumnChart data={chart} />
                </Glass>
              </Enter>
              <Glass variant="frost" radius={26} style={{ marginTop: 12 }}>
                {p.games.slice(0, 8).map((g, i) => (
                  <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <Img uri={g.oppLogo} size={22} label={g.opp} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{g.home ? 'vs' : '@'} {g.opp}</T>
                      <T k="caption">{new Date(g.date).toLocaleDateString([], { day: 'numeric', month: 'short' })} · {g.league}</T>
                    </View>
                    <T k="caption" style={{ color: g.result === 'W' ? colors.win : g.result === 'L' ? colors.live : colors.inkDim }}>{g.result} {g.score}</T>
                  </View>
                ))}
              </Glass>
            </Section>
          )}

          {p.history.length > 0 && (
            <Section title="Career clubs">
              <Glass variant="frost" radius={26}>
                {p.history.map((h, i) => (
                  <View key={h.id + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <Img uri={h.logo} size={28} label={h.name} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" style={{ fontSize: 14 }}>{h.name}</T>
                      <T k="caption" numberOfLines={2}>{h.seasons.replace('CURRENT', 'now')}</T>
                    </View>
                  </View>
                ))}
              </Glass>
              <T k="caption" style={{ marginTop: 10, paddingHorizontal: 4 }}>Transfer fees and wages are not published by the free data feed, so they are not shown.</T>
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
