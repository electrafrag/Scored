import React from 'react';
import { View } from 'react-native';
import { advancedStats } from '@/data/touches';
import { money, type PlayerFacts, squadFacts } from '@/data/lineupInfo';
import type { TimelineEvent } from '@/data/matchExtra';
import type { Lineup, Match, StatRow, Team } from '@/data/types';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img } from './Img';
import { Fill, Pop } from './Motion';
import { T } from './Text';

const isGoal = (e: TimelineEvent) => e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'own-goal';
const minuteOf = (m: string) => {
  const [a, b] = m.split('+').map((x) => parseInt(x, 10));
  return Number.isFinite(a) ? a + (b || 0) : null;
};

/** Who scored and when, under each side of the scoreline. */
export function Scorers({ events }: { events: TimelineEvent[] }) {
  const goals = events.filter(isGoal);
  if (!goals.length) return null;
  const column = (side: 'home' | 'away') => {
    const by = new Map<string, string[]>();
    for (const g of goals.filter((x) => x.side === side)) {
      const name = g.player || 'Goal';
      by.set(name, [...(by.get(name) ?? []), `${g.minute}${g.kind === 'penalty' ? ' pen' : g.kind === 'own-goal' ? ' og' : ''}`]);
    }
    return (
      <View style={{ flex: 1, gap: 3 }}>
        {[...by].map(([name, at]) => <T key={name} k="caption" numberOfLines={2} style={{ textAlign: side === 'home' ? 'left' : 'right' }}>{name} {at.join(', ')}</T>)}
      </View>
    );
  };
  return (
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 14, paddingTop: 12, borderTopWidth: 0.5, borderColor: line(0.12) }}>
      {column('home')}
      {column('away')}
    </View>
  );
}

/** The whole match on one line: goals, cards and changes where they happened, home above and away below. */
export function MatchFlow({ events, home, away, tints }: { events: TimelineEvent[]; home: Team; away: Team; tints: [string, string] }) {
  const theme = useTheme();
  const marks = events.map((e) => ({ e, at: minuteOf(e.minute) })).filter((x): x is { e: TimelineEvent; at: number } => x.at !== null && x.e.kind !== 'mark');
  if (!marks.length) return null;
  const end = Math.max(90, ...marks.map((x) => x.at));
  const mark = (e: TimelineEvent) =>
    isGoal(e) ? { width: 13, height: 13, borderRadius: 7, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: tints[e.side === 'home' ? 0 : 1] }
    : e.kind === 'yellow' || e.kind === 'red' ? { width: 7, height: 11, borderRadius: 2, backgroundColor: e.kind === 'red' ? '#EF4444' : '#FACC15' }
    : { width: 6, height: 6, borderRadius: 3, backgroundColor: e.kind === 'sub' ? '#34D399' : colors.inkFaint };
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 8 }}>
      <T k="micro">Match flow</T>
      {(['home', 'line', 'away'] as const).map((row) => (row === 'line' ? (
        <View key={row} style={{ height: 4, borderRadius: 2, backgroundColor: line(0.12) }}>
          <Fill style={{ height: 4, borderRadius: 2, width: '100%', backgroundColor: theme.accent }} />
          <View style={{ position: 'absolute', left: `${(45 / end) * 100}%`, top: -3, width: 1.5, height: 10, backgroundColor: line(0.5) }} />
        </View>
      ) : (
        <View key={row} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Img uri={(row === 'home' ? home : away).logo} size={18} label={(row === 'home' ? home : away).name} />
          <View style={{ flex: 1, height: 18 }}>
            {marks.filter((x) => x.e.side === row).map((x, i) => (
              <Pop key={i} i={Math.min(i, 8) + 2} from={0} style={{ position: 'absolute', left: `${Math.min(96, (x.at / end) * 100)}%`, top: isGoal(x.e) ? 2 : 4 }}>
                <View style={mark(x.e)} />
              </Pop>
            ))}
          </View>
        </View>
      )))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 26 }}>
        {['0', 'HT', `${end}'`].map((x) => <T key={x} k="caption" style={{ fontSize: 10 }}>{x}</T>)}
      </View>
    </Glass>
  );
}

function Versus({ label, a, b, show, tints }: { label: string; a: number; b: number; show: (n: number) => string; tints?: [string, string] }) {
  const theme = useTheme();
  const max = Math.max(a, b, 0) || 1; // goals prevented can be below nought, which has no bar
  const bar = (v: number, color: string, right?: boolean) => (
    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: line(0.08), transform: right ? [] : [{ scaleX: -1 }] }}>
      <Fill style={{ height: 6, borderRadius: 3, width: `${Math.max(0, v / max) * 100}%`, backgroundColor: color }} />
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <T k="headline" style={{ fontSize: 14 }}>{show(a)}</T>
        <T k="caption">{label}</T>
        <T k="headline" style={{ fontSize: 14 }}>{show(b)}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>{bar(a, tints?.[0] ?? theme.accent)}{bar(b, tints?.[1] ?? theme.second, true)}</View>
    </View>
  );
}

const WANTED = [/possession/i, /^shots$|total shots/i, /on (goal|target)/i, /corner/i, /foul/i];

/** The few numbers people look for first, on the summary. */
export function KeyStats({ stats, tints }: { stats: StatRow[]; tints: [string, string] }) {
  const rows = WANTED.map((re) => stats.find((s) => re.test(s.label))).filter((s, i, all): s is StatRow => !!s && all.indexOf(s) === i);
  if (!rows.length) return null;
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 14 }}>
      <T k="micro">Key numbers</T>
      {rows.map((s) => <Versus key={s.label} tints={tints} label={s.label} a={parseFloat(s.home) || 0} b={parseFloat(s.away) || 0} show={(n) => String(n)} />)}
    </Glass>
  );
}

/** Expected goals, pressing and territory, where the competition publishes them. */
export function AdvancedStats({ m, tints }: { m: Match; tints: [string, string] }) {
  const over = m.status === 'finished';
  const ids = [m.home.espnId ?? '', m.away.espnId ?? ''] as const;
  const q = useAsync(() => advancedStats(m.leagueSlug ?? 'all', m.id, ids[0], ids[1], over), [m.id, ids[0], ids[1], over], { pollMs: over ? undefined : 90_000, keep: `advanced:${m.id}` });
  if (!q.data?.length) return null;
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 14 }}>
      <T k="micro">Advanced</T>
      {q.data.map((s) => <Versus key={s.label} tints={tints} label={s.label} a={parseFloat(s.home) || 0} b={parseFloat(s.away) || 0} show={(n) => (n === (parseFloat(s.home) || 0) ? s.home : s.away)} />)}
    </Glass>
  );
}

/** The two starting elevens side by side: age, height and value, from the squad lists. */
export function ElevenCompare({ league, home, away, homeXI, awayXI, tints }: { tints: [string, string]; league: string; home: Team; away: Team; homeXI?: Lineup; awayXI?: Lineup }) {
  const a = useAsync(() => squadFacts(league, home.espnId ?? ''), [league, home.espnId]);
  const b = useAsync(() => squadFacts(league, away.espnId ?? ''), [league, away.espnId]);
  const pick = (l: Lineup | undefined, f: Record<string, PlayerFacts> | null | undefined, key: 'age' | 'height' | 'value') =>
    (l?.players ?? []).filter((p) => p.starter && p.id).map((p) => f?.[p.id!]?.[key]).filter((n): n is number => !!n);
  const rows = ([
    ['Average age', 'age', (n: number) => n.toFixed(1), false],
    ['Average height', 'height', (n: number) => `${Math.round(n * 2.54)} cm`, false],
    ['Total value', 'value', money, true],
  ] as const).flatMap(([label, key, show, total]) => {
    const x = pick(homeXI, a.data, key);
    const y = pick(awayXI, b.data, key);
    if (!x.length || !y.length) return [];
    const of = (ns: number[]) => ns.reduce((n, v) => n + v, 0) / (total ? 1 : ns.length);
    // say so when a figure does not cover all eleven
    const note = x.length < 11 || y.length < 11 ? ` (${x.length} and ${y.length} of 11)` : '';
    return [{ label: label + note, a: of(x), b: of(y), show }];
  });
  if (!rows.length) return null;
  return (
    <Glass variant="frost" radius={26} style={{ marginBottom: 14 }} contentStyle={{ padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Img uri={home.logo} size={22} label={home.name} />
        <T k="micro">Starting elevens</T>
        <Img uri={away.logo} size={22} label={away.name} />
      </View>
      {rows.map((r) => <Versus key={r.label} {...r} tints={tints} />)}
    </Glass>
  );
}
