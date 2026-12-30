import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { loadMatchDetail } from '@/data/espn';
import type { BoxPlayer, LineupPlayer, Team } from '@/data/types';
import { useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Screen, Section } from '@/ui/Screen';
import { teamTint } from '@/ui/MatchBackdrop';
import { usePageLook } from '@/ui/pageLook';
import { Chips } from '@/ui/Chips';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Pitch } from '@/ui/Pitch';
import { Commentary, MatchInfo, OddsPanel, PlayerSheet, Stats, Substitutions, Timeline } from '@/ui/MatchSections';
import { T } from '@/ui/Text';
import { LiveDot } from '@/ui/LiveDot';
import { Beat, Pop } from '@/ui/Motion';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { StaleNote } from '@/ui/StaleNote';
import { MatchExtras } from '@/ui/MatchExtras';
import { ElevenCompare, KeyStats, MatchFlow, Scorers } from '@/ui/MatchHub';
import { statusText } from '@/ui/MatchRow';
import { fitName } from '@/ui/names';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';

type Tab = 'summary' | 'lineups' | 'stats' | 'commentary' | 'odds';

const COLS = ['MIN', 'PTS', 'REB', 'AST'];
const byRole = (a: BoxPlayer, b: BoxPlayer) => Number(b.starter) - Number(a.starter) || Number(b.played) - Number(a.played) || (Number(b.stats.MIN) || 0) - (Number(a.stats.MIN) || 0);

function BoxTeam({ team, players, onPlayer }: { team: Team; players: BoxPlayer[]; onPlayer: (p: BoxPlayer) => void }) {
  const { width } = useWindowDimensions();
  return (
    <Glass variant="frost" radius={24} style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8 }}>
        <Img uri={team.logo} size={22} label={team.name} />
        <T k="micro" numberOfLines={1} style={{ flex: 1 }}>{fitName(team, Math.floor((width - 224) / 7.5))}</T>
        {COLS.map((h) => <T key={h} k="micro" style={{ width: 27, textAlign: 'center', letterSpacing: 0.4 }}>{h}</T>)}
      </View>
      {[...players].sort(byRole).map((p) => (
        <Press key={p.id || p.name} onPress={() => onPlayer(p)} scale={0.99}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderTopWidth: 0.5, borderColor: line(0.07), opacity: p.played ? 1 : 0.55 }}>
            <PlayerImg name={p.name} direct={p.photo} sport="basketball" size={36} />
            <View style={{ flex: 1 }}>
              <T k="headline" numberOfLines={1} style={{ fontSize: 13 }}>{p.name}</T>
              <T k="caption" numberOfLines={1} style={{ fontSize: 10 }}>{[p.pos, p.starter ? 'Starter' : p.played ? 'Bench' : 'Did not play'].filter(Boolean).join(' · ')}</T>
            </View>
            {COLS.map((k) => <T key={k} k="caption" style={{ width: 27, textAlign: 'center', color: k === 'PTS' ? colors.ink : colors.inkDim }}>{p.stats[k] ?? '-'}</T>)}
          </View>
        </Press>
      ))}
    </Glass>
  );
}

export default function MatchScreen() {
  const { id, feed = 'soccer/all' } = useLocalSearchParams<{ id: string; feed?: string }>();
  const r = useRouter();
  const theme = useTheme();
  const layout = useStore((s) => s.layouts.match);
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('summary');
  const [done, setDone] = useState(false);
  const [picked, setPicked] = useState<LineupPlayer | null>(null);
  const q = useAsync(() => loadMatchDetail(id, feed), [id, feed], { pollMs: done ? undefined : 25000 });
  const d = q.data;
  const m = d?.match;
  const look = usePageLook('matches', m ? [teamTint(m.home, theme.colors[0]), teamTint(m.away, theme.colors[1])] : undefined, 540);
  const st = m ? statusText(m) : null;
  const basketball = m?.sport === 'basketball';
  const big = Math.max(m?.homeScore ?? 0, m?.awayScore ?? 0) >= 100;
  useEffect(() => setDone(m?.status === 'finished'), [m?.status]);
  // basketball has no goal-by-goal summary, so it opens on the box score
  const shown: Tab = basketball && tab === 'summary' ? 'lineups' : tab;
  // narrow phones give up some padding so the team names get wider columns
  const narrow = width < 360;
  const pad = narrow ? 14 : 20;
  const mid = narrow ? 84 : 96;
  // roughly how many letters fit on one line under each crest
  const perLine = Math.floor((width - 36 - pad * 2 - (big ? 116 : mid)) / 2 / 8.6);
  const headName = (t: Team) => (t.short && (t.name.length >= perLine * 2 || t.name.split(' ').some((w) => w.length >= perLine)) ? t.short : t.name);

  // who left and who came on, by player id
  const offAt: Record<string, string> = {};
  const onFor: Record<string, string> = {};
  for (const e of d?.extra.timeline ?? []) {
    if (e.kind !== 'sub') continue;
    if (e.otherId) offAt[e.otherId] = e.minute;
    if (e.playerId) onFor[e.playerId] = `On ${e.minute}${e.other ? ` for ${e.other}` : ''}`;
  }

  const openTeam = (teamId?: string) => {
    if (teamId && m && !basketball) r.push({ pathname: '/team/[id]', params: { id: teamId, league: m.leagueSlug ?? 'all' } });
  };
  const openPlayer = (playerId?: string) => {
    if (!playerId || !m) return;
    r.push({ pathname: '/player/[id]', params: basketball ? { id: playerId, sport: 'basketball', league: m.leagueSlug ?? 'nba' } : { id: playerId } });
  };
  const side = (team: Team) => {
    const label = headName(team);
    const oneWord = !label.includes(' '); // shrink a single long word rather than splitting it
    return (
      <Press onPress={() => openTeam(team.espnId)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
        <Pop from={0.5}><Img uri={team.logo} size={56} label={team.name} /></Pop>
        <T k="headline" numberOfLines={oneWord ? 1 : 2} adjustsFontSizeToFit={oneWord} minimumFontScale={0.7} style={{ textAlign: 'center', fontSize: 14, alignSelf: 'stretch' }}>{label}</T>
      </Press>
    );
  };

  return (
    <Screen back title={m ? m.league || 'Match' : 'Match'} subtitle={m ? new Date(m.kickoff).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) : undefined} onRefresh={q.reload}
      {...look}
    >
      {!d || !m ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={120} />) : (
        <>
          <StaleNote error={q.error} />
          <Glass kind="match" variant="liquid" radius={32} contentStyle={{ padding: pad }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {side(m.home)}
              <View style={{ alignItems: 'center', minWidth: mid }}>
                <Beat on={`${m.homeScore}-${m.awayScore}`} size={1.3}>
                  <T k="display" style={{ fontSize: big ? (narrow ? 24 : 28) : 40, lineHeight: big ? 34 : 44 }}>{m.status === 'scheduled' ? '-' : `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`}</T>
                </Beat>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 4 }}>
                  {st?.live && <LiveDot />}
                  <T k="caption" style={{ color: st?.live ? colors.live : colors.inkDim }}>{st?.text}</T>
                </View>
              </View>
              {side(m.away)}
            </View>
            {basketball ? null : <Scorers events={d.extra.timeline} />}
            {m.venue ? <T k="caption" style={{ textAlign: 'center', marginTop: 14 }}>{m.venue}</T> : null}
            {m.periods?.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 12 }}>
                {m.periods.map((p) => <T key={p.label} k="caption">{p.label} {p.home}-{p.away}</T>)}
              </View>
            ) : null}
          </Glass>

          <MatchExtras key={m.id} m={m} />

          {m.leagueSlug === 'euroleague' || (!basketball && m.leagueSlug && m.leagueSlug !== 'all') ? (
            <Press onPress={() => r.push(basketball ? ('/euroleague' as never) : { pathname: '/league/[id]', params: { id: m.leagueSlug! } })} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: 14 }}>
              <T k="caption" style={{ color: theme.accentSoft }}>{m.league} table and fixtures</T>
              <ChevronRight size={14} color={theme.accentSoft} />
            </Press>
          ) : null}

          <View style={{ marginTop: 18 }}>
            <Chips<Tab> items={[...(basketball ? [] : [{ id: 'summary' as const, label: 'Summary' }]), { id: 'lineups', label: basketball ? 'Players' : 'Lineups' }, { id: 'stats', label: 'Stats' }, ...(basketball ? [] : [{ id: 'commentary' as const, label: 'Commentary' }]), ...(m.leagueSlug === 'euroleague' ? [] : [{ id: 'odds' as const, label: 'Odds' }])]} value={shown} onChange={setTab} />
          </View>

          {shown === 'summary' ? (
            <>
              <MatchFlow events={d.extra.timeline} home={m.home} away={m.away} />
              <KeyStats stats={d.stats} />
            </>
          ) : null}

          {shown === 'summary' && layout.filter((x) => !x.hidden).map((x) => (x.id === 'timeline' ? (
            <Section key={x.id} title="Timeline">
              {d.extra.timeline.length === 0 ? <Empty text={m.off ? `This match is marked ${m.off.toLowerCase().replace('.', '')}.` : m.status === 'scheduled' ? 'Kick-off is still to come.' : 'No match events published.'} /> : (
                <Enter><Timeline events={d.extra.timeline} onPlayer={openPlayer} /></Enter>
              )}
            </Section>
          ) : (
            <MatchInfo key={x.id} part={x.id as 'info' | 'form' | 'meetings'} extra={d.extra} home={m.home} away={m.away} venue={m.venue} kickoff={m.kickoff} competition={m.league} />
          )))}

          {shown === 'lineups' && basketball && (
            <Section title="Box score">
              {d.box && (d.box.home.length || d.box.away.length) ? (
                <Enter>
                  {d.box.home.length ? <BoxTeam team={m.home} players={d.box.home} onPlayer={(p) => openPlayer(p.id)} /> : null}
                  {d.box.away.length ? <BoxTeam team={m.away} players={d.box.away} onPlayer={(p) => openPlayer(p.id)} /> : null}
                </Enter>
              ) : <Empty text="Player numbers appear once the game starts." />}
            </Section>
          )}

          {shown === 'lineups' && !basketball && (
            <Section title="Starting XI">
              {d.homeLineup || d.awayLineup ? (
                <Enter>
                  <ElevenCompare league={m.leagueSlug ?? 'all'} home={m.home} away={m.away} homeXI={d.homeLineup} awayXI={d.awayLineup} />
                  <Pitch events={d.extra.timeline} league={m.leagueSlug ?? 'all'} event={m.id} homeTeam={m.home} awayTeam={m.away} home={d.homeLineup} away={d.awayLineup} onPlayer={setPicked} out={offAt} />
                  <Substitutions events={d.extra.timeline} home={m.home} away={m.away} />
                  {[{ n: m.home.name, l: d.homeLineup }, { n: m.away.name, l: d.awayLineup }].map(({ n, l }) => {
                    const bench = l?.players.filter((p) => !p.starter) ?? [];
                    return bench.length ? (
                      <Glass key={n} variant="frost" radius={24} style={{ marginTop: 14 }} contentStyle={{ padding: 14, gap: 10 }}>
                        <T k="micro">{n} bench</T>
                        {bench.map((p) => (
                          <Press key={p.name + p.number} onPress={() => setPicked(p)} scale={0.99}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                              <PlayerImg name={p.name} direct={p.photo} size={30} />
                              <T k="caption" style={{ width: 24 }}>{p.number}</T>
                              <View style={{ flex: 1 }}>
                                <T k="body" numberOfLines={1} style={{ color: colors.ink }}>{p.name}</T>
                                {p.id && onFor[p.id] ? <T k="caption" numberOfLines={1} style={{ color: '#34D399', fontSize: 11 }}>{onFor[p.id]}</T> : null}
                              </View>
                              <T k="caption">{p.pos}</T>
                            </View>
                          </Press>
                        ))}
                      </Glass>
                    ) : null;
                  })}
                </Enter>
              ) : <Empty text="Lineups are not published for this match yet." />}
            </Section>
          )}

          {shown === 'stats' && <Stats stats={d.stats} home={m.home} away={m.away} />}
          {shown === 'commentary' && <Commentary items={d.extra.commentary} />}
          {shown === 'odds' && <OddsPanel prices={d.extra.prices} home={m.home} away={m.away} />}
          {picked?.id ? (
            <PlayerSheet league={m.leagueSlug ?? 'all'} event={m.id} teamId={(d.awayLineup?.players.some((p) => p.id === picked.id) ? m.away : m.home).espnId ?? ''} player={picked}
              onClose={() => setPicked(null)} onProfile={() => { setPicked(null); openPlayer(picked.id); }} />
          ) : null}
        </>
      )}
    </Screen>
  );
}
