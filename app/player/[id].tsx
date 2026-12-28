import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { playerPage } from '@/data/espnStats';
import { togglePlayer, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { ColumnChart } from '@/ui/ColumnChart';
import { Enter } from '@/ui/Enter';
import { FollowButton } from '@/ui/FollowButton';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors, line } from '@/theme/tokens';
import { findTitle, legend } from '@/data/wiki';
import { ProfileHero } from '@/ui/ProfileHero';
import { CareerView } from '@/ui/CareerView';
import { money, valuesDate } from '@/data/lineupInfo';
import { CountUp, Pop } from '@/ui/Motion';

const METRICS = {
  football: ['totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'foulsCommitted', 'yellowCards', 'saves'],
  basketball: ['points', 'totalRebounds', 'assists', 'steals', 'blocks', 'turnovers'],
};

const Fact = ({ l, v }: { l: string; v?: string | number | null }) =>
  v ? (
    <View style={{ width: '50%', marginBottom: 14, paddingRight: 8 }}>
      <T k="micro">{l}</T>
      <T k="headline" numberOfLines={2} style={{ fontSize: 14, marginTop: 2 }}>{v}</T>
    </View>
  ) : null;

export default function PlayerScreen() {
  const params = useLocalSearchParams<{ id: string; sport?: string; league?: string }>();
  const id = params.id;
  const sport = params.sport === 'basketball' ? 'basketball' : 'football';
  const league = params.league || 'nba';
  const r = useRouter();
  const favs = useStore((s) => s.favPlayers);
  const q = useAsync(() => playerPage(id, sport, league), [id, sport, league]);
  const p = q.data;
  const [split, setSplit] = useState(0);
  const [metric, setMetric] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'matches' | 'trophies'>('overview');
  // the article is only fetched once the trophies tab is opened
  const [wanted, setWanted] = useState(false);
  const name = p?.name;
  const career = useAsync(async () => {
    if (!wanted || !name) return null;
    const page = await findTitle(name);
    if (!page) throw new Error('No career page found for this name.');
    return { name, ...(await legend(page)) };
  }, [wanted, name]);
  const following = favs.some((x) => String(x.id) === String(id));

  const current = p?.splits[Math.min(split, p.splits.length - 1)];
  const stats = (current?.stats ?? []).filter((s) => s.display && Number.isFinite(s.value));
  const metrics = useMemo(() => {
    if (!p) return [];
    const usable = p.gameLabels.filter((g) => p.games.some((x) => x.stats[g.name] !== undefined));
    const picked = METRICS[p.sport].map((n) => usable.find((g) => g.name === n)).filter((g): g is (typeof usable)[number] => !!g);
    return picked.length ? picked : usable.slice(0, 5);
  }, [p]);
  const active = metric ?? metrics[0]?.name;
  const chart = useMemo(() => {
    if (!p || !active) return [];
    const tag = (name: string) => (p.sport === 'basketball' ? name.split(' ').slice(-1)[0] : name).slice(0, 3).toUpperCase();
    return p.games.slice(0, 12).reverse().map((g) => ({ label: tag(g.opp), value: g.stats[active] ?? 0 }));
  }, [p, active]);

  return (
    <Screen
      back
      title={p?.name ?? 'Player'}
      subtitle={p ? [p.position, p.team?.name].filter(Boolean).join(' · ') : undefined}
      right={p ? <FollowButton compact on={following} onPress={() => togglePlayer({ id: Number(id), name: p.name, photo: p.photo, sport, league: sport === 'basketball' ? league : undefined })} /> : undefined}
    >
      {!p ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={120} />) : (
        <>
          <Enter>
            <ProfileHero
              photo={<PlayerImg name={p.name} direct={p.photo} sport={p.sport} age={p.age} size={132} />}
              name={p.name}
              sub={[p.position, p.nation].filter(Boolean).join(' · ')}
              number={p.jersey}
              tiles={(p.splits[0]?.stats ?? []).filter((s) => s.display && Number.isFinite(s.value)).slice(0, 3).map((s) => ({ label: s.display, value: s.value }))}
            >
              {p.sport === 'football' ? (
                <Pop i={1} style={{ alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 18, backgroundColor: line(0.08) }}>
                  {p.value ? <CountUp value={p.value} format={money} style={{ fontSize: 28 }} /> : <T k="headline" style={{ fontSize: 14 }}>Not listed</T>}
                  <T k="caption" style={{ fontSize: 10.5 }}>{p.value ? `Market value, Transfermarkt estimate${valuesDate ? ` (${valuesDate})` : ''}` : 'Market value'}</T>
                </Pop>
              ) : null}
              {p.team ? (
                <Press disabled={p.sport !== 'football'} onPress={() => r.push({ pathname: '/team/[id]', params: { id: p.team!.id, league: p.team!.slug } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: line(0.08) }}>
                    <Img uri={p.team.logo} size={20} label={p.team.name} />
                    <T k="headline" numberOfLines={1} style={{ fontSize: 13 }}>{p.team.name}</T>
                  </View>
                </Press>
              ) : null}
              {p.splits[0] ? <T k="caption" style={{ fontSize: 11, textAlign: 'center' }}>{p.splits[0].label}</T> : null}
            </ProfileHero>
          </Enter>
          <View style={{ marginTop: 16 }}>
            <Chips<'overview' | 'matches' | 'trophies'> items={[{ id: 'overview', label: 'Overview' }, { id: 'matches', label: 'Matches' }, { id: 'trophies', label: 'Trophies' }]} value={tab} onChange={(v) => { setTab(v); if (v === 'trophies') setWanted(true); }} />
          </View>

          {tab === 'overview' && (p.value || p.age || p.height || p.weight || p.born || p.birthPlace) ? (
            <Section title="About">
              <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 16, paddingBottom: 2, flexDirection: 'row', flexWrap: 'wrap' }}>
                <Fact l="Market value" v={p.value ? money(p.value) : null} />
                <Fact l="Age" v={p.age} />
                <Fact l="Nationality" v={p.nation} />
                <Fact l="Height" v={p.height} />
                <Fact l="Weight" v={p.weight} />
                <Fact l="Born" v={p.born} />
                <Fact l="Birthplace" v={p.birthPlace} />
              </Glass>
            </Section>
          ) : null}

          {tab === 'matches' && p.games.length > 0 && active ? (
            <Section title={`Average over the last ${Math.min(5, p.games.length)} matches`}>
              <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
                {metrics.slice(0, 6).map((m) => {
                  const have = p.games.slice(0, 5).map((g) => g.stats[m.name]).filter((v): v is number => v !== undefined);
                  return have.length ? (
                    <View key={m.name} style={{ width: '33.33%', alignItems: 'center' }}>
                      <T k="num" style={{ fontSize: 23 }}>{(have.reduce((a, b) => a + b, 0) / have.length).toFixed(1)}</T>
                      <T k="caption" numberOfLines={2} style={{ fontSize: 10.5, textAlign: 'center' }}>{m.label}</T>
                    </View>
                  ) : null;
                })}
              </Glass>
            </Section>
          ) : null}

          {tab === 'trophies' ? (
            career.data && career.data.name === p.name ? <CareerView d={career.data} />
              : <View style={{ marginTop: 16 }}>{career.error && !career.loading ? <ErrorCard message={career.error} onRetry={career.reload} /> : <SkeletonList rows={3} h={90} />}</View>
          ) : null}

          {tab === 'overview' && p.splits.length > 0 && stats.length > 0 && (
            <Section title="Season stats">
              <Chips<number> items={p.splits.map((s, i) => ({ id: i, label: s.label.replace(/^\d{4}(-\d{2})?\s*/, '') }))} value={Math.min(split, p.splits.length - 1)} onChange={setSplit} />
              <Enter key={split} style={{ marginTop: 12 }}>
                <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap' }}>
                  {stats.map((s) => (
                    <View key={s.name} style={{ width: '33.33%', marginBottom: 14, paddingRight: 6 }}>
                      <T k="num" style={{ fontSize: 24 }}>{s.value}</T>
                      <T k="caption" numberOfLines={3} style={{ fontSize: 11 }}>{s.display}</T>
                    </View>
                  ))}
                </Glass>
              </Enter>
            </Section>
          )}

          {tab === 'matches' && p.games.length > 0 && (
            <Section title="Last matches">
              {active ? (
                <>
                  <Chips<string> items={metrics.map((m) => ({ id: m.name, label: m.label }))} value={active} onChange={setMetric} />
                  <Enter style={{ marginTop: 12 }}>
                    <Glass kind="profile" variant="frost" radius={26} contentStyle={{ padding: 16 }}>
                      <ColumnChart data={chart} />
                    </Glass>
                  </Enter>
                </>
              ) : null}
              <Glass kind="profile" variant="frost" radius={26} style={{ marginTop: 12 }}>
                {p.games.slice(0, 8).map((g, i) => (
                  <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
                    <Img uri={g.oppLogo} size={22} label={g.opp} />
                    <View style={{ flex: 1 }}>
                      <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{g.home ? 'vs' : '@'} {g.opp}</T>
                      <T k="caption" numberOfLines={1}>{new Date(g.date).toLocaleDateString([], { day: 'numeric', month: 'short' })} · {g.league}</T>
                    </View>
                    <T k="caption" style={{ color: g.result === 'W' ? colors.win : g.result === 'L' ? colors.live : colors.inkDim }}>{g.result} {g.score}</T>
                  </View>
                ))}
              </Glass>
            </Section>
          )}

          {tab === 'overview' && p.history.length > 0 && (
            <Section title="Career clubs">
              <Glass kind="profile" variant="frost" radius={26}>
                {p.history.map((h, i) => (
                  <Press key={h.id + i} disabled={p.sport !== 'football'} onPress={() => r.push({ pathname: '/team/[id]', params: { id: h.id, league: 'all' } })} scale={0.99}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.07) }}>
                      <Img uri={h.logo} size={28} label={h.name} />
                      <View style={{ flex: 1 }}>
                        <T k="headline" style={{ fontSize: 14 }}>{h.name}</T>
                        <T k="caption" numberOfLines={2}>{(h.seasons ?? '').replace('CURRENT', 'now')}</T>
                      </View>
                    </View>
                  </Press>
                ))}
              </Glass>
            </Section>
          )}

          {tab === 'overview' && !p.splits.length && !p.history.length ? <Empty text="ESPN has no statistics for this player yet." /> : null}
          {tab === 'matches' && !p.games.length ? <Empty text="No recent matches published for this player." /> : null}
          <T k="caption" style={{ marginTop: 14, paddingHorizontal: 4 }}>Transfer fees and wages are not published by the free data feed, so they are not shown.</T>
        </>
      )}
    </Screen>
  );
}
