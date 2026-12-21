import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, HeartPulse, MapPin } from 'lucide-react-native';
import { teamPage } from '@/data/espnStats';
import { toggleTeam, useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { T } from '@/ui/Text';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { colors } from '@/theme/tokens';
import { playerPhoto } from '@/data/espnStats';

type Tab = 'fixtures' | 'results' | 'squad' | 'injuries';
const POS: Record<string, string> = { G: 'Goalkeepers', D: 'Defenders', M: 'Midfielders', F: 'Forwards' };

function FixtureLine({ f, last }: { f: import('@/data/espnStats').Fixture; last: boolean }) {
  const d = new Date(f.date);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, gap: 10, borderBottomWidth: last ? 0 : 0.5, borderColor: 'rgba(255,255,255,0.08)' }}>
      <View style={{ width: 48 }}>
        <T k="caption" style={{ fontSize: 11 }}>{d.toLocaleDateString([], { day: 'numeric', month: 'short' })}</T>
        <T k="caption" style={{ fontSize: 10, color: f.live ? colors.live : colors.inkFaint }}>{f.live ? 'LIVE' : f.done ? 'FT' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</T>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        {[f.home, f.away].map((x, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Img uri={x.logo} size={18} label={x.name} />
            <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{x.name}</T>
            <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15 }}>{f.done || f.live ? x.score ?? '' : ''}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function TeamScreen() {
  const { id, league = 'eng.1' } = useLocalSearchParams<{ id: string; league?: string }>();
  const r = useRouter();
  const [tab, setTab] = useState<Tab>('fixtures');
  const favTeams = useStore((s) => s.favTeams);
  const q = useAsync(() => teamPage(league, id), [league, id]);
  const t = q.data;
  const following = favTeams.some((x) => String(x.id) === String(id));
  const now = Date.now();
  const upcoming = (t?.fixtures ?? []).filter((f) => !f.done);
  const results = (t?.fixtures ?? []).filter((f) => f.done).reverse();
  const hurt = (t?.squad ?? []).filter((p) => p.injury);

  return (
    <Screen back title={t?.name ?? 'Team'} subtitle={t?.standing}>
      {q.loading && !t ? <SkeletonList rows={3} h={110} /> : q.error && !t ? <ErrorCard message={q.error} onRetry={q.reload} /> : t && (
        <>
          <Enter>
            <Glass variant="liquid" radius={30} contentStyle={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Img uri={t.logo} size={72} label={t.name} />
              <View style={{ flex: 1, gap: 4 }}>
                {t.record ? <T k="headline" style={{ fontSize: 15 }}>{t.record}</T> : null}
                {t.venue ? <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><MapPin size={13} color={colors.inkDim} /><T k="caption" numberOfLines={1} style={{ flex: 1 }}>{t.venue}</T></View> : null}
                {t.coach ? <T k="caption">Manager: {t.coach}</T> : null}
              </View>
              <Press onPress={() => toggleTeam({ id, name: t.name, logo: t.logo, source: 'espn', league })}>
                <Glass variant="flat" radius={999} tint={following ? 'rgba(139,92,246,0.6)' : undefined} contentStyle={{ paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Heart size={14} color="#fff" fill={following ? '#fff' : 'transparent'} />
                  <T k="caption" style={{ color: '#fff' }}>{following ? 'Following' : 'Follow'}</T>
                </Glass>
              </Press>
            </Glass>
          </Enter>
          <View style={{ marginTop: 18 }}>
            <Chips<Tab> items={[{ id: 'fixtures', label: 'Fixtures' }, { id: 'results', label: 'Results' }, { id: 'squad', label: 'Squad' }, { id: 'injuries', label: `Injuries${hurt.length ? ` (${hurt.length})` : ''}` }]} value={tab} onChange={setTab} />
          </View>
          <View style={{ marginTop: 18 }}>
            {(tab === 'fixtures' || tab === 'results') && (() => {
              const list = tab === 'fixtures' ? upcoming.slice(0, 20) : results.slice(0, 25);
              return list.length ? <Enter key={tab}><Glass variant="frost" radius={26}>{list.map((f, i) => <FixtureLine key={f.id} f={f} last={i === list.length - 1} />)}</Glass></Enter> : <Empty text="Nothing to show." />;
            })()}
            {tab === 'squad' && (['G', 'D', 'M', 'F'] as const).map((g, gi) => {
              const ps = t.squad.filter((p) => p.pos.startsWith(g));
              return ps.length ? (
                <Enter key={g} i={gi} style={{ marginBottom: 14 }}>
                  <T k="micro" style={{ marginBottom: 8, marginLeft: 4 }}>{POS[g]}</T>
                  <Glass variant="frost" radius={26}>
                    {ps.map((p, i) => (
                      <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: { id: p.id } })} scale={0.99}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                          <Img uri={playerPhoto(p.id)} size={40} round label={p.name} fit="cover" />
                          <View style={{ flex: 1 }}>
                            <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
                            <T k="caption">{[p.nation, p.age ? `${p.age} yrs` : null].filter(Boolean).join(' · ')}</T>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <T k="caption">#{p.number}</T>
                            {g !== 'G' ? <T k="caption" style={{ fontSize: 11, color: colors.inkFaint }}>{p.goals}G {p.assists}A</T> : null}
                          </View>
                        </View>
                      </Press>
                    ))}
                  </Glass>
                </Enter>
              ) : null;
            })}
            {tab === 'injuries' && (hurt.length ? (
              <Enter><Glass variant="frost" radius={26}>
                {hurt.map((p, i) => (
                  <Press key={p.id} onPress={() => r.push({ pathname: '/player/[id]', params: { id: p.id } })} scale={0.99}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.07)' }}>
                      <Img uri={playerPhoto(p.id)} size={40} round label={p.name} fit="cover" />
                      <View style={{ flex: 1 }}>
                        <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{p.name}</T>
                        <T k="caption">{[p.injury!.status, p.injury!.detail].filter(Boolean).join(' · ')}</T>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <HeartPulse size={16} color={colors.live} />
                        {p.injury!.return ? <T k="caption" style={{ fontSize: 11 }}>Back {new Date(p.injury!.return).toLocaleDateString([], { day: 'numeric', month: 'short' })}</T> : <T k="caption" style={{ fontSize: 11, color: colors.inkFaint }}>{p.injury!.reported ? `Reported ${new Date(p.injury!.reported).toLocaleDateString([], { day: 'numeric', month: 'short' })}` : 'Return date unknown'}</T>}
                      </View>
                    </View>
                  </Press>
                ))}
              </Glass></Enter>
            ) : <Empty text="No injuries reported for this squad." />)}
          </View>
        </>
      )}
    </Screen>
  );
}
