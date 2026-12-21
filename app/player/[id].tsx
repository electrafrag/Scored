import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Heart, HeartPulse } from 'lucide-react-native';
import { injuries, player, transfers } from '@/data/apisports';
import { togglePlayer, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { BarChart } from '@/ui/BarChart';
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
  const pid = Number(id);
  const r = useRouter();
  const favs = useStore((s) => s.favPlayers);
  const p = useAsync(() => player(pid), [pid]);
  const tr = useAsync(() => transfers(pid), [pid]);
  const inj = useAsync(() => injuries(pid), [pid]);
  const pr = p.data?.data;
  const following = favs.some((x) => x.id === pid);
  const main = pr?.stats.slice().sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0))[0];
  const totals = (pr?.stats ?? []).reduce(
    (a, s) => ({ apps: a.apps + (s.apps ?? 0), goals: a.goals + (s.goals ?? 0), assists: a.assists + (s.assists ?? 0), shots: a.shots + (s.shots ?? 0), yellow: a.yellow + (s.yellow ?? 0), red: a.red + (s.red ?? 0) }),
    { apps: 0, goals: 0, assists: 0, shots: 0, yellow: 0, red: 0 },
  );

  return (
    <Screen back title={pr?.name ?? 'Player'} subtitle={main ? `${main.team.name} · ${main.position ?? ''}` : undefined}>
      {p.loading && !p.data ? <SkeletonList rows={3} h={120} /> : p.error ? <ErrorCard message={p.error} onRetry={p.reload} /> : pr && (
        <>
          <Glass variant="liquid" radius={32} contentStyle={{ padding: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 }}>
              <Img uri={pr.photo} size={84} round label={pr.name} fit="cover" />
              <View style={{ flex: 1, gap: 4 }}>
                <T k="title" numberOfLines={2}>{pr.name}</T>
                {main ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Img uri={main.team.logo} size={18} label={main.team.name} /><T k="caption">{main.team.name}</T></View> : null}
              </View>
              <Press onPress={() => togglePlayer({ id: pid, name: pr.name, photo: pr.photo })}>
                <Glass variant="flat" radius={999} tint={following ? 'rgba(139,92,246,0.6)' : undefined} contentStyle={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={18} color="#fff" fill={following ? '#fff' : 'transparent'} />
                </Glass>
              </Press>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <Fact l="Age" v={pr.age} />
              <Fact l="Nationality" v={pr.nationality} />
              <Fact l="Height" v={pr.height} />
              <Fact l="Weight" v={pr.weight} />
              <Fact l="Born" v={pr.birthDate} />
              <Fact l="Place" v={pr.birthPlace} />
            </View>
            {pr.injured ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><HeartPulse size={16} color={colors.live} /><T k="caption" style={{ color: colors.live }}>Currently listed as injured</T></View> : null}
          </Glass>

          {pr.stats.length > 0 && (
            <Section title="Season performance">
              <Glass variant="frost" radius={26} contentStyle={{ padding: 18, gap: 16 }}>
                {main?.rating ? (
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                    <T k="display" style={{ fontSize: 44 }}>{main.rating.toFixed(2)}</T>
                    <T k="caption">average rating, {main.league}</T>
                  </View>
                ) : null}
                <BarChart
                  rows={[
                    { label: 'Appearances', value: totals.apps, max: Math.max(40, totals.apps) },
                    { label: 'Goals', value: totals.goals, max: Math.max(20, totals.goals), color: colors.win },
                    { label: 'Assists', value: totals.assists, max: Math.max(15, totals.assists), color: colors.cyan },
                    { label: 'Shots', value: totals.shots, max: Math.max(60, totals.shots), color: colors.violetSoft },
                    { label: 'Yellow cards', value: totals.yellow, max: Math.max(10, totals.yellow), color: colors.warn },
                  ]}
                />
              </Glass>
              <Glass variant="frost" radius={26} style={{ marginTop: 12 }}>
                {pr.stats.map((s, i) => (
                  <View key={i} style={{ padding: 16, gap: 8, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Img uri={s.leagueLogo} size={18} label={s.league} />
                      <T k="headline" style={{ fontSize: 14, flex: 1 }} numberOfLines={1}>{s.league} · {s.team.name}</T>
                      {s.rating ? <T k="caption" style={{ color: colors.win }}>{s.rating.toFixed(2)}</T> : null}
                    </View>
                    <T k="caption">{s.apps ?? 0} apps · {s.minutes ?? 0} min · {s.goals ?? 0} goals · {s.assists ?? 0} assists · {s.yellow ?? 0}Y {s.red ?? 0}R</T>
                  </View>
                ))}
              </Glass>
            </Section>
          )}

          <Section title="Transfer history">
            {tr.loading ? <SkeletonList rows={3} h={52} /> : tr.error ? <ErrorCard message={tr.error} onRetry={tr.reload} /> : (
              <Glass variant="frost" radius={26}>
                {(tr.data?.data ?? []).length === 0 ? <T k="body" style={{ padding: 18 }}>No transfers on record.</T> : tr.data!.data.map((t, i) => (
                  <View key={i} style={{ padding: 14, paddingHorizontal: 16, gap: 6, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Img uri={t.from?.logo} size={22} label={t.from?.name ?? '-'} />
                      <ArrowRight size={14} color={colors.inkDim} />
                      <Img uri={t.to?.logo} size={22} label={t.to?.name ?? '-'} />
                      <T k="headline" style={{ fontSize: 14, flex: 1 }} numberOfLines={1}>{t.to?.name ?? 'Unknown'}</T>
                    </View>
                    <T k="caption">{t.date} · Fee: {t.type ?? 'not disclosed'}</T>
                  </View>
                ))}
              </Glass>
            )}
            <T k="caption" style={{ marginTop: 10, paddingHorizontal: 4 }}>Wages are not provided by the data source, so none are shown.</T>
          </Section>

          <Section title="Injuries">
            {inj.loading ? <SkeletonList rows={1} h={52} /> : inj.error ? <ErrorCard message={inj.error} onRetry={inj.reload} /> : (
              <Glass variant="frost" radius={26}>
                {(inj.data?.data ?? []).length === 0 ? <T k="body" style={{ padding: 18 }}>No injuries recorded this season.</T> : inj.data!.data.map((i, k) => (
                  <View key={k} style={{ padding: 14, paddingHorizontal: 16, borderTopWidth: k ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                    <T k="headline" style={{ fontSize: 14 }}>{i.reason || i.type}</T>
                    <T k="caption">{i.date} · {i.team} · {i.type}</T>
                  </View>
                ))}
              </Glass>
            )}
            <T k="caption" style={{ marginTop: 10, paddingHorizontal: 4 }}>Expected return dates are not supplied by the data source.</T>
          </Section>
        </>
      )}
    </Screen>
  );
}
