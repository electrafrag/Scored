import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flag, Square, CircleDot } from 'lucide-react-native';
import { FEEDS, matchesFor, matchDetail } from '@/data/espn';
import type { Match, MatchEvent } from '@/data/types';
import { resolveTeamId } from '@/data/apisports';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { Chips } from '@/ui/Chips';
import { Glass } from '@/ui/Glass';
import { Img } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Pitch } from '@/ui/Pitch';
import { T } from '@/ui/Text';
import { LiveDot } from '@/ui/LiveDot';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { statusText } from '@/ui/MatchRow';
import { colors } from '@/theme/tokens';

type Tab = 'summary' | 'lineups' | 'stats' | 'odds';

async function loadMatch(id: string, feed: string): Promise<Match> {
  // ESPN has no single-event scoreboard, so look in a window of days around today.
  const f = FEEDS.find((x) => x.path === feed);
  if (!f) throw new Error('Unknown competition');
  for (const off of [0, -1, 1, -2, 2, -3, 3, -7, 7]) {
    const list = await matchesFor(f.sport, new Date(Date.now() + off * 86400000)).catch(() => []);
    const hit = list.find((m) => m.id === id);
    if (hit) return hit;
  }
  throw new Error('Match not found');
}

function EventIcon({ t }: { t: MatchEvent['type'] }) {
  if (t === 'yellow') return <Square size={14} color="#FACC15" fill="#FACC15" />;
  if (t === 'red') return <Square size={14} color="#EF4444" fill="#EF4444" />;
  if (t === 'own-goal') return <CircleDot size={15} color="#F87171" />;
  return <CircleDot size={15} color={colors.win} />;
}

export default function MatchScreen() {
  const { id, feed } = useLocalSearchParams<{ id: string; feed: string }>();
  const r = useRouter();
  const [tab, setTab] = useState<Tab>('summary');
  const q = useAsync(async () => matchDetail(await loadMatch(id, feed)), [id, feed], { pollMs: 25000 });
  const d = q.data;
  const m = d?.match;
  const st = m ? statusText(m) : null;

  const openTeam = async (name: string) => {
    const tid = await resolveTeamId(name).catch(() => null);
    if (tid) r.push({ pathname: '/team/[id]', params: { id: String(tid) } });
  };

  return (
    <Screen back title={m ? `${m.home.name} v ${m.away.name}` : 'Match'} subtitle={m?.league} onRefresh={q.reload} refreshing={false}>
      {q.loading && !d ? <SkeletonList rows={3} h={120} /> : q.error && !d ? <ErrorCard message={q.error} onRetry={q.reload} /> : d && m && (
        <>
          <Glass variant="liquid" radius={32} contentStyle={{ padding: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Press onPress={() => openTeam(m.home.name)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                <Img uri={m.home.logo} size={56} label={m.home.name} />
                <T k="headline" numberOfLines={2} style={{ textAlign: 'center', fontSize: 14 }}>{m.home.name}</T>
              </Press>
              <View style={{ alignItems: 'center', minWidth: 96 }}>
                <T k="display" style={{ fontSize: 40, lineHeight: 44 }}>{m.status === 'scheduled' ? '-' : `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`}</T>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 4 }}>
                  {st?.live && <LiveDot />}
                  <T k="caption" style={{ color: st?.live ? colors.live : colors.inkDim }}>{st?.text}</T>
                </View>
              </View>
              <Press onPress={() => openTeam(m.away.name)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                <Img uri={m.away.logo} size={56} label={m.away.name} />
                <T k="headline" numberOfLines={2} style={{ textAlign: 'center', fontSize: 14 }}>{m.away.name}</T>
              </Press>
            </View>
            {m.venue ? <T k="caption" style={{ textAlign: 'center', marginTop: 14 }}>{m.venue}</T> : null}
            {m.periods?.length ? (
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 12 }}>
                {m.periods.map((p) => <T key={p.label} k="caption">{p.label} {p.home}-{p.away}</T>)}
              </View>
            ) : null}
          </Glass>

          <View style={{ marginTop: 18 }}>
            <Chips<Tab> items={[{ id: 'summary', label: 'Summary' }, { id: 'lineups', label: 'Lineups' }, { id: 'stats', label: 'Stats' }, { id: 'odds', label: 'Odds' }]} value={tab} onChange={setTab} />
          </View>

          {tab === 'summary' && (
            <Section title="Key events">
              {d.events.length === 0 ? <Empty text={m.status === 'scheduled' ? 'Kick-off is still to come.' : 'No goals or cards recorded yet.'} /> : (
                <Glass variant="frost" radius={26}>
                  {d.events.map((e, i) => (
                    <View key={i} style={{ alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 16, borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.08)', flexDirection: e.side === 'home' ? 'row' : 'row-reverse' }}>
                      <T k="caption" style={{ width: 40, textAlign: e.side === 'home' ? 'left' : 'right' }}>{e.minute}</T>
                      <EventIcon t={e.type} />
                      <View style={{ flex: 1, alignItems: e.side === 'home' ? 'flex-start' : 'flex-end' }}>
                        <T k="headline" numberOfLines={1} style={{ fontSize: 14 }}>{e.player}</T>
                        <T k="caption">{e.detail}</T>
                      </View>
                    </View>
                  ))}
                </Glass>
              )}
            </Section>
          )}

          {tab === 'lineups' && (
            <Section title="Starting XI">
              {d.homeLineup || d.awayLineup ? (
                <>
                  <Pitch home={d.homeLineup} away={d.awayLineup} homeName={m.home.name} awayName={m.away.name} />
                  {[{ n: m.home.name, l: d.homeLineup }, { n: m.away.name, l: d.awayLineup }].map(({ n, l }) => {
                    const bench = l?.players.filter((p) => !p.starter) ?? [];
                    return bench.length ? (
                      <Glass key={n} variant="frost" radius={24} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 8 }}>
                        <T k="micro">{n} bench</T>
                        {bench.map((p) => (
                          <View key={p.name} style={{ flexDirection: 'row', gap: 10 }}>
                            <T k="caption" style={{ width: 24 }}>{p.number}</T>
                            <T k="body" style={{ flex: 1, color: colors.ink }}>{p.name}</T>
                            <T k="caption">{p.pos}</T>
                          </View>
                        ))}
                      </Glass>
                    ) : null;
                  })}
                </>
              ) : <Empty text="Lineups are not published for this match yet." />}
            </Section>
          )}

          {tab === 'stats' && (
            <Section title="Match stats">
              {d.stats.length === 0 ? <Empty text="No statistics available yet." /> : (
                <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 14 }}>
                  {d.stats.map((s) => {
                    const a = parseFloat(s.home) || 0;
                    const b = parseFloat(s.away) || 0;
                    const tot = a + b || 1;
                    return (
                      <View key={s.label} style={{ gap: 6 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <T k="headline" style={{ fontSize: 14 }}>{s.home}</T>
                          <T k="caption">{s.label}</T>
                          <T k="headline" style={{ fontSize: 14 }}>{s.away}</T>
                        </View>
                        <View style={{ flexDirection: 'row', height: 5, gap: 3 }}>
                          <View style={{ flex: a / tot || 0.001, backgroundColor: colors.violet, borderRadius: 3 }} />
                          <View style={{ flex: b / tot || 0.001, backgroundColor: colors.cyan, borderRadius: 3 }} />
                        </View>
                      </View>
                    );
                  })}
                </Glass>
              )}
            </Section>
          )}

          {tab === 'odds' && (
            <Section title="Betting odds">
              {d.odds ? (
                <Glass variant="frost" radius={26} contentStyle={{ padding: 18, gap: 14 }}>
                  <T k="caption">Provider: {d.odds.provider}. Decimal odds, for information only.</T>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {[{ l: '1', v: d.odds.home }, ...(d.odds.draw ? [{ l: 'X', v: d.odds.draw }] : []), { l: '2', v: d.odds.away }].map((o) => (
                      <Glass key={o.l} variant="flat" radius={18} style={{ flex: 1 }} contentStyle={{ alignItems: 'center', paddingVertical: 14 }}>
                        <T k="micro">{o.l}</T>
                        <T k="num" style={{ fontSize: 22 }}>{o.v ? o.v.toFixed(2) : '-'}</T>
                      </Glass>
                    ))}
                  </View>
                  {d.odds.overUnder ? <T k="body">Over/under line: {d.odds.overUnder}</T> : null}
                  {d.odds.spread ? <T k="body">{d.odds.spread}</T> : null}
                </Glass>
              ) : <Empty text="No odds published for this match." />}
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
