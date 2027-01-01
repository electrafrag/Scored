import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { loadMatchDetail } from '@/data/espn';
import { leagueTable } from '@/data/espnStats';
import type { BoxPlayer, LineupPlayer, Team } from '@/data/types';
import { useStore } from '@/state/store';
import { useAsync } from '@/state/useAsync';
import { Section } from '@/ui/Screen';
import { Page } from '@/ui/Page';
import { Slide, Tabs } from '@/ui/Tabs';
import { Standings } from '@/ui/Standings';
import { teamTint } from '@/ui/MatchBackdrop';
import { Enter } from '@/ui/Enter';
import { Glass } from '@/ui/Glass';
import { Img, PlayerImg } from '@/ui/Img';
import { Press } from '@/ui/Press';
import { Pitch } from '@/ui/Pitch';
import { Commentary, MatchInfo, OddsPanel, PlayerSheet, Stats, Substitutions, Timeline } from '@/ui/MatchSections';
import { T } from '@/ui/Text';
import { LiveDot } from '@/ui/LiveDot';
import { Beat, Roll } from '@/ui/Motion';
import { GoalBurst, MatchPulse, ShotMap } from '@/ui/MatchAction';
import { Empty, ErrorCard, SkeletonList } from '@/ui/Skeleton';
import { StaleNote } from '@/ui/StaleNote';
import { MatchExtras } from '@/ui/MatchExtras';
import { ExpectedLineups } from '@/ui/ExpectedXI';
import { ShotPitch, TouchMaps } from '@/ui/PitchMaps';
import { AdvancedStats, ElevenCompare, KeyStats, MatchFlow, Scorers } from '@/ui/MatchHub';
import { kickoffLabel, statusText } from '@/ui/MatchRow';
import { fitName } from '@/ui/names';
import { useTheme } from '@/theme/theme';
import { colors, font, line } from '@/theme/tokens';

type Tab = 'details' | 'commentary' | 'lineups' | 'stats' | 'maps' | 'odds' | 'standings' | 'h2h';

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
  const [tab, setTab] = useState<Tab>('details');
  const [h2h, setH2h] = useState<'form' | 'meetings'>('form');
  const [done, setDone] = useState(false);
  const [picked, setPicked] = useState<LineupPlayer | null>(null);
  const q = useAsync(() => loadMatchDetail(id, feed), [id, feed], { pollMs: done ? undefined : 25000, keep: `match:${id}` });
  const d = q.data;
  const m = d?.match;
  const st = m ? statusText(m) : null;
  const basketball = m?.sport === 'basketball';
  const big = Math.max(m?.homeScore ?? 0, m?.awayScore ?? 0) >= 100;
  useEffect(() => setDone(m?.status === 'finished'), [m?.status]);
  // basketball has no goal-by-goal summary, so it opens on the box score
  const shown: Tab = basketball && tab === 'details' ? 'lineups' : tab;
  const slug = !basketball && m?.leagueSlug && m.leagueSlug !== 'all' ? m.leagueSlug : null;
  // the table is only fetched once its tab is opened
  const table = useAsync(async () => ({ slug, groups: slug && shown === 'standings' ? (await leagueTable(slug)).groups : null }), [slug, shown === 'standings'], { keep: slug && shown === 'standings' ? `table:${slug}` : undefined });
  const narrow = width < 360;
  const pad = 0;
  const mid = narrow ? 92 : 112;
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
        <Img uri={team.logo} size={58} label={team.name} />
        <T k="headline" numberOfLines={oneWord ? 1 : 2} adjustsFontSizeToFit={oneWord} minimumFontScale={0.7} style={{ textAlign: 'center', fontSize: 14, alignSelf: 'stretch' }}>{label}</T>
      </Press>
    );
  };
  const early = m?.status === 'scheduled';
  const expecting = !!m && !!d && early && !m.off && !d.homeLineup && !d.awayLineup;
  const day = m ? new Date(m.kickoff).toDateString() === new Date().toDateString() ? 'Today' : new Date(m.kickoff).toLocaleDateString([], { day: 'numeric', month: 'short' }) : '';
  const score = m ? (early ? (m.off ? '-' : kickoffLabel(m.kickoff)) : `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`) : '';
  const hidden = (part: string) => layout.some((x) => x.id === part && x.hidden);
  const meet = (['form', 'meetings'] as const).filter((x) => !hidden(x));
  const view = meet.includes(h2h) ? h2h : meet[0];
  const sides = m ? [m.home.espnId, m.away.espnId].map(String) : [];
  const groups = table.data?.slug === slug ? table.data?.groups : null;
  // a cup with many groups only needs the ones these two are in
  const mine = groups?.filter((g) => g.rows.some((row) => sides.includes(row.id)));

  const tabs: { id: Tab; label: string }[] = m ? [
    ...(basketball ? [] : [{ id: 'details' as const, label: 'Details' }, { id: 'commentary' as const, label: 'Commentary' }]),
    { id: 'lineups', label: basketball ? 'Players' : 'Lineups' },
    { id: 'stats', label: 'Statistics' },
    ...(basketball || early ? [] : [{ id: 'maps' as const, label: 'Maps' }]),
    ...(m.leagueSlug === 'euroleague' ? [] : [{ id: 'odds' as const, label: 'Odds' }]),
    ...(slug ? [{ id: 'standings' as const, label: 'Standings' }] : []),
    ...(!basketball && meet.length ? [{ id: 'h2h' as const, label: 'H2H' }] : []),
  ] : [];

  const figure = { fontFamily: font.display, letterSpacing: -0.8, fontSize: early ? 28 : big ? (narrow ? 26 : 30) : 40, lineHeight: early || big ? 36 : 44, color: st?.live ? colors.live : colors.ink };
  const tints: [string, string] = m ? [teamTint(m.home, theme.colors[0]), teamTint(m.away, theme.colors[1])] : ['#FFFFFF', '#FFFFFF'];

  const hero = m && d ? (
    <View>
      <Press disabled={!slug && m.leagueSlug !== 'euroleague'} onPress={() => r.push(basketball ? ('/euroleague' as never) : { pathname: '/league/[id]', params: { id: slug! } })}>
        <T k="caption" numberOfLines={1} style={{ textAlign: 'center', marginBottom: 12 }}>{[m.league, new Date(m.kickoff).toLocaleDateString([], { day: 'numeric', month: 'long' })].filter(Boolean).join(', ')}</T>
      </Press>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: pad }}>
        {side(m.home)}
        <View style={{ alignItems: 'center', minWidth: mid, paddingTop: 8 }}>
          <Beat on={`${m.homeScore}-${m.awayScore}`} size={1.12}>
            {early ? <T k="display" style={figure}>{score}</T> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: big ? 5 : 9 }}>
                <Roll value={m.homeScore ?? 0} style={figure} />
                <T k="display" style={figure}>-</T>
                <Roll value={m.awayScore ?? 0} style={figure} />
              </View>
            )}
          </Beat>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 2 }}>
            {st?.live && <LiveDot />}
            <T k="caption" style={{ color: st?.live ? colors.live : colors.inkDim }}>{early ? m.off ?? day : st?.text}</T>
          </View>
        </View>
        {side(m.away)}
      </View>
      {basketball ? null : <Scorers events={d.extra.timeline} />}
      {m.periods?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 12 }}>
          {m.periods.map((p) => <T key={p.label} k="caption">{p.label} {p.home}-{p.away}</T>)}
        </View>
      ) : null}
    </View>
  ) : null;

  return (
    <Page<Tab>
      page="matches"
      tint={m ? tints : undefined}
      onRefresh={q.reload}
      hero={hero}
      tabs={m ? tabs : undefined}
      tab={shown}
      onTab={setTab}
      compact={m ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <Img uri={m.home.logo} size={28} label={m.home.name} />
          <View style={{ alignItems: 'center' }}>
            <T k="headline" style={{ fontSize: 17, color: st?.live ? colors.live : colors.ink }}>{score}</T>
            <T k="caption" style={{ fontSize: 10, color: st?.live ? colors.live : colors.inkDim }}>{early ? day : st?.text}</T>
          </View>
          <Img uri={m.away.logo} size={28} label={m.away.name} />
        </View>
      ) : null}
    >
      {!d || !m ? (q.error && !q.loading ? <ErrorCard message={q.error} onRetry={q.reload} /> : <SkeletonList rows={3} h={120} />) : (
        <>
          <StaleNote error={q.error} />
          <GoalBurst key={`goal${m.id}`} m={m} tints={tints} />
          <Slide at={shown} order={tabs.map((t) => t.id)}>

          {shown === 'details' && (
            <>
              <MatchExtras key={m.id} m={m} />
              <MatchPulse items={d.extra.commentary} home={m.home} away={m.away} events={d.extra.timeline} tints={tints} />
              <MatchFlow tints={tints} events={d.extra.timeline} home={m.home} away={m.away} />
              {layout.filter((x) => !x.hidden && (x.id === 'timeline' || x.id === 'info')).map((x) => (x.id === 'timeline' ? (
                <Section key={x.id} title="Timeline">
                  {d.extra.timeline.length === 0 ? <Empty text={m.off ? `This match is marked ${m.off.toLowerCase().replace('.', '')}.` : m.status === 'scheduled' ? 'Kick-off is still to come.' : 'No match events published.'} /> : (
                    <Enter><Timeline events={d.extra.timeline} onPlayer={openPlayer} /></Enter>
                  )}
                </Section>
              ) : (
                <MatchInfo key={x.id} part="info" extra={d.extra} home={m.home} away={m.away} venue={m.venue} kickoff={m.kickoff} competition={m.league} />
              )))}
              <KeyStats tints={tints} stats={d.stats} />
            </>
          )}

          {shown === 'h2h' && view ? (
            <>
              {meet.length > 1 ? <Tabs<'form' | 'meetings'> items={[{ id: 'form', label: 'Form' }, { id: 'meetings', label: 'Meetings' }]} value={view} onChange={setH2h} /> : null}
              {(view === 'form' ? d.extra.form.home.length || d.extra.form.away.length : d.extra.meetings.length) ? (
                <MatchInfo part={view} extra={d.extra} home={m.home} away={m.away} venue={m.venue} kickoff={m.kickoff} competition={m.league} />
              ) : <View style={{ marginTop: 14 }}><Empty text={view === 'form' ? 'No recent form published.' : 'No previous meetings published.'} /></View>}
            </>
          ) : null}

          {shown === 'standings' && (groups ? (
            (mine?.length ? mine : groups).length ? (mine?.length ? mine : groups).map((g, gi) => (
              <Enter key={g.name + gi} i={gi} style={{ marginBottom: 14 }}>
                <Standings
                  title={g.name}
                  nameLabel="Team"
                  columns={[{ label: 'P', width: 28 }, { label: 'GD', width: 38 }, { label: 'Pts', width: 36, strong: true }]}
                  rows={g.rows.map((row) => ({ key: row.id, rank: row.rank, name: row.name, logo: row.logo ?? null, zone: row.zoneColor, on: sides.includes(row.id), values: [row.p, row.gd > 0 ? `+${row.gd}` : row.gd, row.pts], onPress: () => openTeam(row.id) }))}
                />
              </Enter>
            )) : <Empty text="No table for this competition right now." />
          ) : table.error && !table.loading ? <ErrorCard message={table.error} onRetry={table.reload} /> : <SkeletonList rows={6} h={46} />)}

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
            <Section title={expecting ? 'Expected XI' : 'Starting XI'}>
              {d.homeLineup || d.awayLineup ? (
                <Enter>
                  <ElevenCompare tints={tints} league={m.leagueSlug ?? 'all'} home={m.home} away={m.away} homeXI={d.homeLineup} awayXI={d.awayLineup} />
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
              ) : expecting ? <ExpectedLineups m={m} onPlayer={(p) => openPlayer(p.id)} /> : <Empty text="Lineups are not published for this match yet." />}
            </Section>
          )}

          {shown === 'stats' && <>{basketball || early ? null : <AdvancedStats tints={tints} m={m} />}<Stats tints={tints} stats={d.stats} home={m.home} away={m.away} /></>}
          {shown === 'maps' && (
            <>
              <ShotPitch items={d.extra.commentary} home={m.home} away={m.away} />
              <TouchMaps m={m} home={d.homeLineup?.players} away={d.awayLineup?.players} />
              <ShotMap items={d.extra.commentary} home={m.home} away={m.away} />
            </>
          )}
          {shown === 'commentary' && <Commentary items={d.extra.commentary} />}
          {shown === 'odds' && <OddsPanel prices={d.extra.prices} home={m.home} away={m.away} />}
          </Slide>
          {picked?.id ? (
            <PlayerSheet m={basketball ? undefined : m} league={m.leagueSlug ?? 'all'} event={m.id} teamId={(d.awayLineup?.players.some((p) => p.id === picked.id) ? m.away : m.home).espnId ?? ''} player={picked}
              onClose={() => setPicked(null)} onProfile={() => openPlayer(picked.id)} />
          ) : null}
        </>
      )}
    </Page>
  );
}
