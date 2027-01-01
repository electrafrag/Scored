import React, { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { ArrowDown, ArrowUp, CircleDot, Square, XCircle } from 'lucide-react-native';
import type { Extra, FormGame, Price, TimelineEvent } from '@/data/matchExtra';
import { playerMatchStats, rate } from '@/data/lineupInfo';
import type { LineupPlayer, Match, StatRow, Team } from '@/data/types';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Enter } from './Enter';
import { Glass } from './Glass';
import { Img, PlayerImg } from './Img';
import { PlayerHeat } from './PitchMaps';
import { Press } from './Press';
import { Section } from './Screen';
import { Sheet } from './Sheet';
import { Empty } from './Skeleton';
import { T } from './Text';
import { Fill } from './Motion';

const IN = '#34D399';
const OUT = '#F87171';
const short = (d: string) => (d ? new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short', year: '2-digit' }) : '');

function Icon({ k }: { k: TimelineEvent['kind'] }) {
  if (k === 'yellow' || k === 'red') return <Square size={14} color={k === 'red' ? '#EF4444' : '#FACC15'} fill={k === 'red' ? '#EF4444' : '#FACC15'} />;
  if (k === 'missed') return <XCircle size={15} color={OUT} />;
  if (k === 'sub') return <View><ArrowUp size={12} color={IN} /><ArrowDown size={12} color={OUT} /></View>;
  return <CircleDot size={16} color={k === 'own-goal' ? OUT : colors.win} />;
}

export function Timeline({ events, onPlayer }: { events: TimelineEvent[]; onPlayer: (id?: string) => void }) {
  return (
    <Glass variant="frost" radius={26}>
      {events.map((e, i) => {
        if (e.kind === 'mark') {
          return (
            <View key={i} style={{ paddingVertical: 8, alignItems: 'center', borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
              <T k="micro" style={{ fontSize: 9 }}>{e.detail}</T>
            </View>
          );
        }
        const home = e.side === 'home';
        const align = home ? 'flex-start' : 'flex-end';
        return (
          <Enter key={i} i={i} limit={10}>
          <Press onPress={() => onPlayer(e.playerId)} scale={0.99}>
            <View style={{ flexDirection: home ? 'row' : 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
              <T k="caption" style={{ width: 42, textAlign: home ? 'left' : 'right' }}>{e.minute}</T>
              <View style={{ width: 16, alignItems: 'center' }}><Icon k={e.kind} /></View>
              {e.player ? <PlayerImg name={e.player} size={32} /> : null}
              <View style={{ flex: 1, alignItems: align }}>
                <T k="headline" numberOfLines={1} style={{ fontSize: 14, color: e.kind === 'sub' ? IN : colors.ink }}>{e.player || e.detail}</T>
                {e.kind === 'sub' && e.other ? <T k="caption" numberOfLines={1} style={{ color: OUT }}>for {e.other}</T>
                  : <T k="caption" numberOfLines={1}>{e.other && e.kind === 'goal' ? `Assist: ${e.other}` : e.detail}</T>}
              </View>
            </View>
          </Press>
          </Enter>
        );
      })}
    </Glass>
  );
}

export function Substitutions({ events, home, away }: { events: TimelineEvent[]; home: Team; away: Team }) {
  const subs = events.filter((e) => e.kind === 'sub' && e.other);
  if (!subs.length) return null;
  return (
    <>
      {([['home', home], ['away', away]] as const).map(([side, team]) => {
        const mine = subs.filter((s) => s.side === side);
        return mine.length ? (
          <Glass key={side} variant="frost" radius={24} style={{ marginTop: 14 }} contentStyle={{ padding: 14, gap: 12 }}>
            <T k="micro">{team.name} substitutions</T>
            {mine.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <T k="headline" style={{ width: 40, fontSize: 13 }}>{s.minute}</T>
                <PlayerImg name={s.player} size={34} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ArrowUp size={13} color={IN} /><T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{s.player}</T></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ArrowDown size={13} color={OUT} /><T k="caption" numberOfLines={1} style={{ flex: 1 }}>{s.other}</T></View>
                </View>
              </View>
            ))}
          </Glass>
        ) : null;
      })}
    </>
  );
}

function Form({ team, games }: { team: Team; games: FormGame[] }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Img uri={team.logo} size={20} label={team.name} />
        <T k="headline" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>{team.name}</T>
      </View>
      {games.map((g, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: g.result === 'W' ? '#1F9D55' : g.result === 'L' ? '#D0453F' : '#8A8794' }}>
            <T k="headline" style={{ fontSize: 10, color: '#fff' }}>{g.result}</T>
          </View>
          <Img uri={g.oppLogo} size={18} label={g.opp} />
          <T k="caption" numberOfLines={1} style={{ flex: 1 }}>{g.opp}</T>
          <T k="headline" style={{ fontSize: 13 }}>{g.score}</T>
          <T k="caption" style={{ width: 66, textAlign: 'right', fontSize: 10 }}>{short(g.date)}</T>
        </View>
      ))}
    </View>
  );
}

export function MatchInfo({ extra, home, away, venue, kickoff, competition, part }: { part: 'info' | 'form' | 'meetings'; extra: Extra; home: Team; away: Team; venue?: string | null; kickoff: number; competition: string }) {
  const rows: [string, string | undefined][] = [
    ['Competition', competition || undefined],
    ['Kick-off', new Date(kickoff).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })],
    ['Stadium', venue ?? undefined],
    ['City', extra.city],
    ['Referee', extra.referee],
    ['Attendance', extra.attendance?.toLocaleString()],
    ['Broadcast', extra.broadcasts.join(', ') || undefined],
  ];
  if (part === 'info') {
    return (
      <Section title="Match info">
        <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 16, paddingVertical: 6 }}>
          {rows.filter((r) => r[1]).map(([k, v], i) => (
            <View key={k} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
              <T k="caption" style={{ width: 92 }}>{k}</T>
              <T k="headline" style={{ flex: 1, fontSize: 13, textAlign: 'right' }}>{v}</T>
            </View>
          ))}
        </Glass>
      </Section>
    );
  }
  if (part === 'form') {
    return extra.form.home.length || extra.form.away.length ? (
        <Section title="Recent form">
          <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 18 }}>
            {extra.form.home.length ? <Form team={home} games={extra.form.home} /> : null}
            {extra.form.away.length ? <Form team={away} games={extra.form.away} /> : null}
          </Glass>
        </Section>
    ) : null;
  }
  return extra.meetings.length ? (
        <Section title="Previous meetings">
          <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 14, paddingVertical: 6 }}>
            {extra.meetings.slice(0, 8).map((m, i) => (
              <View key={i} style={{ paddingVertical: 9, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08), gap: 3 }}>
                <T k="caption" style={{ fontSize: 10 }}>{[short(m.date), m.competition].filter(Boolean).join(' · ')}</T>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <T k="body" numberOfLines={1} style={{ flex: 1, color: colors.ink, textAlign: 'right' }}>{m.home}</T>
                  <T k="headline" style={{ minWidth: 40, textAlign: 'center' }}>{m.score}</T>
                  <T k="body" numberOfLines={1} style={{ flex: 1, color: colors.ink }}>{m.away}</T>
                </View>
              </View>
            ))}
          </Glass>
        </Section>
  ) : null;
}

const GROUPS: [string, RegExp][] = [
  ['Attack', /possession|shot|goal|corner|offside|penalt|cross/i],
  ['Passing', /pass|long ball|accura/i],
  ['Defence', /tackle|intercept|clear|block|save/i],
  ['Discipline', /foul|card/i],
];

export function Stats({ stats, home, away, tints }: { tints: [string, string]; stats: StatRow[]; home: Team; away: Team }) {
  if (!stats.length) return <Section title="Match stats"><Empty text="No statistics available yet." /></Section>;
  const groupOf = (l: string) => (/possession/i.test(l) ? 'Attack' : [...GROUPS].reverse().find(([, re]) => re.test(l))?.[0] ?? 'Other');
  return (
    <>
      {[...GROUPS.map((g) => g[0]), 'Other'].map((name, gi) => {
        const rows = stats.filter((s) => groupOf(s.label) === name);
        return rows.length ? (
          <Section key={name} title={name}>
            <Enter i={gi}>
              <Glass variant="frost" radius={26} contentStyle={{ padding: 16, gap: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Img uri={home.logo} size={20} label={home.name} />
                  <Img uri={away.logo} size={20} label={away.name} />
                </View>
                {rows.map((s) => {
                  const a = parseFloat(s.home) || 0;
                  const b = parseFloat(s.away) || 0;
                  const tot = a + b || 1;
                  // ESPN sends pass, cross and tackle accuracy as fractions of one
                  const show = (v: string) => (/%|accura/i.test(s.label) && Number(v) <= 1 ? `${Math.round(Number(v) * 100)}%` : v);
                  return (
                    <View key={s.label} style={{ gap: 6 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <T k="headline" style={{ fontSize: 14 }}>{show(s.home)}</T>
                        <T k="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{s.label}</T>
                        <T k="headline" style={{ fontSize: 14 }}>{show(s.away)}</T>
                      </View>
                      <View style={{ flexDirection: 'row', height: 5, gap: 3 }}>
                        <View style={{ flex: a / tot || 0.001 }}><Fill style={{ height: 5, backgroundColor: tints[0], borderRadius: 3 }} /></View>
                        <View style={{ flex: b / tot || 0.001 }}><Fill i={2} style={{ height: 5, backgroundColor: tints[1], borderRadius: 3 }} /></View>
                      </View>
                    </View>
                  );
                })}
              </Glass>
            </Enter>
          </Section>
        ) : null;
      })}
    </>
  );
}

export function Commentary({ items }: { items: Extra['commentary'] }) {
  const [all, setAll] = useState(false);
  const theme = useTheme();
  if (!items.length) return <Section title="Commentary"><Empty text="ESPN has no commentary for this match." /></Section>;
  return (
    <Section title="Commentary">
      <Glass variant="frost" radius={26} contentStyle={{ paddingHorizontal: 14, paddingVertical: 6 }}>
        {(all ? items : items.slice(0, 30)).map((c, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>
            <T k="headline" style={{ width: 42, fontSize: 12 }}>{c.minute}</T>
            <T k="body" style={{ flex: 1, fontSize: 13, color: colors.ink }}>{c.text}</T>
          </View>
        ))}
        {!all && items.length > 30 ? (
          <Press onPress={() => setAll(true)} style={{ alignSelf: 'center', padding: 10 }}>
            <T k="headline" style={{ fontSize: 13, color: theme.accentSoft }}>Show all {items.length}</T>
          </Press>
        ) : null}
      </Glass>
    </Section>
  );
}

function Box({ label, v, sub }: { label: string; v?: number; sub?: string }) {
  return (
    <Glass variant="flat" radius={16} style={{ flex: 1 }} contentStyle={{ alignItems: 'center', paddingVertical: 12, gap: 2 }}>
      <T k="micro" numberOfLines={1} style={{ fontSize: 9 }}>{label}</T>
      <T k="num" style={{ fontSize: 20 }}>{v ? v.toFixed(2) : '-'}</T>
      {sub ? <T k="caption" style={{ fontSize: 10 }}>{sub}</T> : null}
    </Glass>
  );
}

export function OddsPanel({ prices, home, away }: { prices: Price[]; home: Team; away: Team }) {
  if (!prices.length) return <Section title="Betting odds"><Empty text="No odds published for this match." /></Section>;
  return (
    <>
      {prices.map((p, i) => {
        // bookmaker's margin removed, so the three chances add up to 100
        const inv = [p.home, p.draw, p.away].map((v) => (v ? 1 / v : 0));
        const sum = inv.reduce((a, b) => a + b, 0);
        const chance = (n: number) => (sum && inv[n] ? `${Math.round((inv[n] / sum) * 100)}%` : undefined);
        return (
          <Section key={p.provider} title={p.provider}>
            <Enter i={i}>
              <Glass variant="frost" radius={26} contentStyle={{ padding: 14, gap: 12 }}>
                {p.home || p.away ? (
                  <>
                    <T k="caption">Match result, with the chance it implies</T>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Box label={home.short || home.name} v={p.home} sub={chance(0)} />
                      {p.draw ? <Box label="Draw" v={p.draw} sub={chance(1)} /> : null}
                      <Box label={away.short || away.name} v={p.away} sub={chance(2)} />
                    </View>
                    {sum > 1 ? <T k="caption" style={{ fontSize: 10 }}>Bookmaker margin: {((sum - 1) * 100).toFixed(1)}%</T> : null}
                  </>
                ) : null}
                {p.line ? (
                  <>
                    <T k="caption">Total goals, over or under {p.line}</T>
                    <View style={{ flexDirection: 'row', gap: 8 }}><Box label={`Over ${p.line}`} v={p.over} /><Box label={`Under ${p.line}`} v={p.under} /></View>
                  </>
                ) : null}
                {p.spreadHome || p.spreadAway ? (
                  <>
                    <T k="caption">Handicap{p.spread ? ` (${p.spread})` : ''}</T>
                    <View style={{ flexDirection: 'row', gap: 8 }}><Box label={home.short || home.name} v={p.spreadHome} /><Box label={away.short || away.name} v={p.spreadAway} /></View>
                  </>
                ) : p.spread ? <T k="body">{p.spread}</T> : null}
              </Glass>
            </Enter>
          </Section>
        );
      })}
      <T k="caption" style={{ textAlign: 'center', marginTop: 12, fontSize: 10 }}>Decimal odds as published by ESPN, for information only.</T>
    </>
  );
}

const PLAYER_STATS: [string, string][] = [
  ['minutes', 'Minutes'], ['totalGoals', 'Goals'], ['goalAssists', 'Assists'], ['expectedGoals', 'Expected goals (xG)'], ['expectedAssists', 'Expected assists (xA)'], ['touches', 'Touches'], ['touchesInOppBox', 'Touches in the box'], ['totalShots', 'Shots'], ['shotsOnTarget', 'Shots on target'], ['shotAssists', 'Chances created'],
  ['totalPasses', 'Passes'], ['accuratePasses', 'Accurate passes'], ['passPct', 'Pass accuracy'], ['accurateLongBalls', 'Long balls'], ['accurateCrosses', 'Crosses'],
  ['effectiveTackles', 'Tackles won'], ['interceptions', 'Interceptions'], ['effectiveClearance', 'Clearances'], ['ballRecovery', 'Recoveries'], ['duelsWon', 'Duels won'], ['duelsLost', 'Duels lost'],
  ['saves', 'Saves'], ['goalsConceded', 'Goals conceded'], ['foulsCommitted', 'Fouls'], ['foulsSuffered', 'Fouled'], ['yellowCards', 'Yellow cards'], ['redCards', 'Red cards'],
];

/** One player's numbers from this match. */
export function PlayerSheet({ m, league, event, teamId, player, onClose, onProfile }: { m?: Match; league: string; event: string; teamId: string; player: LineupPlayer; onClose: () => void; onProfile: () => void }) {
  const theme = useTheme();
  const q = useAsync(() => playerMatchStats(league, event, teamId, player.id!), [league, event, teamId, player.id]);
  const s = q.data;
  const { width } = useWindowDimensions();
  const rating = s ? rate(s, player.pos) : undefined;
  return (
    <Sheet
      onClose={onClose}
      color={theme.base}
      head={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PlayerImg name={player.name} direct={player.photo} size={52} />
          <View style={{ flex: 1 }}>
            <T k="title" numberOfLines={1} style={{ fontSize: 18 }}>{player.name}</T>
            <T k="caption">{[player.number ? `#${player.number}` : '', player.pos].filter(Boolean).join(' · ')}</T>
          </View>
          {rating ? <View style={{ alignItems: 'center' }}><T k="num" style={{ fontSize: 24 }}>{rating.toFixed(1)}</T><T k="caption" style={{ fontSize: 9 }}>Scored est.</T></View> : null}
        </View>
      }
    >
      {(close) => (
        <>
          <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>
            {m && player.id ? <PlayerHeat m={m} id={player.id} w={width - 40} /> : null}
            {!s ? <T k="caption">{q.loading ? 'Loading...' : 'No match numbers for this player.'}</T> : PLAYER_STATS.filter(([k]) => s[k] != null && (s[k] !== 0 || k === 'minutes')).map(([k, label]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 0.5, borderColor: line(0.08) }}>
                <T k="caption">{label}</T>
                <T k="headline" style={{ fontSize: 14 }}>{k === 'passPct' ? `${Math.round(s[k] * 100)}%` : s[k]}</T>
              </View>
            ))}
          </ScrollView>
          <Press onPress={() => close(onProfile)} style={{ marginTop: 14, alignSelf: 'center', padding: 8 }}>
            <T k="headline" style={{ color: theme.accentSoft }}>Full profile</T>
          </Press>
        </>
      )}
    </Sheet>
  );
}
