import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import type { Lineup, LineupPlayer, Team } from '@/data/types';
import { feet, matchRatings, money, PlayerFacts, squadFacts, valuesDate } from '@/data/lineupInfo';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, scheme } from '@/theme/tokens';
import { PlayerImg } from './Img';
import { T } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';
import { Chips } from './Chips';
import { Pop } from './Motion';
import type { TimelineEvent } from '@/data/matchExtra';

type Metric = 'rating' | 'value' | 'age' | 'height' | 'nation';
const METRICS: { id: Metric; label: string }[] = [
  { id: 'rating', label: 'Rating' }, { id: 'value', label: 'Market value' }, { id: 'age', label: 'Age' },
  { id: 'height', label: 'Height' }, { id: 'nation', label: 'Nationality' },
];

const rank = (p: string) =>
  /^(G|GK)$/.test(p) ? 0 : /^(DM|CDM)/.test(p) ? 2 : /^(AM|CAM|LAM|RAM|SS)/.test(p) ? 4 : /^(CM|M$|LM|RM)/.test(p) ? 3 : /^(CB|CD|D$|D-|SW|LB|RB|LWB|RWB|WB)/.test(p) ? 1 : 5;
// left to right across the pitch, from the team's own point of view
const side = (p: string) => (/^(LB|LWB|LM|LW|LF|LAM)|^(AM|F)-L/.test(p) ? 0 : /-L$/.test(p) ? 1 : /^(RB|RWB|RM|RW|RF|RAM)|^(AM|F)-R/.test(p) ? 4 : /-R$/.test(p) ? 3 : 2);

/** Split the eleven into rows (keeper first) following the formation counts. */
export function toRows(l: Lineup): LineupPlayer[][] {
  const xi = l.players.filter((p) => p.starter).sort((a, b) => rank(a.pos) - rank(b.pos));
  const counts = l.formation.split('-').map(Number).filter(Boolean);
  const rows: LineupPlayer[][] = [xi.slice(0, 1)];
  let i = 1;
  if (counts.length && counts.reduce((a, b) => a + b, 0) === xi.length - 1) {
    for (const c of counts) {
      rows.push(xi.slice(i, i + c));
      i += c;
    }
  } else {
    for (const r of [1, 2, 3, 4, 5]) {
      const g = xi.slice(1).filter((p) => rank(p.pos) === r);
      if (g.length) rows.push(g);
    }
  }
  return rows.map((r) => [...r].sort((a, b) => side(a.pos) - side(b.pos)));
}

const surname = (n: string) => n.split(' ').slice(-1)[0];
const ratingColor = (r: number) => (r < 6 ? '#DC2626' : r < 6.5 ? '#EA580C' : r < 7 ? '#CA8A04' : r < 8 ? '#16A34A' : '#0891B2');

function Badge({ metric, f }: { metric: Metric; f?: PlayerFacts }) {
  if (metric === 'nation') return f?.flag ? <Image source={f.flag} style={{ width: 20, height: 14 }} contentFit="contain" /> : null;
  const text = metric === 'rating' ? f?.rating?.toFixed(1) : metric === 'value' ? (f?.value ? money(f.value) : undefined) : metric === 'age' ? f?.age : f?.heightText;
  if (text == null) return null;
  const bg = metric === 'rating' && f?.rating != null ? ratingColor(f.rating) : 'rgba(0,0,0,0.75)';
  return (
    <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 5, borderWidth: metric === 'rating' ? 0 : 1, borderColor: 'rgba(255,255,255,0.5)' }}>
      <T k="micro" numberOfLines={1} style={{ fontSize: 9, color: '#fff', letterSpacing: 0 }}>{String(text)}</T>
    </View>
  );
}

function Dot({ p, color, metric, f, off, mark, i, onPress }: { mark?: Marks; i: number; off?: string; p: LineupPlayer; color: string; metric: Metric; f?: PlayerFacts; onPress?: (p: LineupPlayer) => void }) {
  return (
    <Pop i={i} from={0.2} style={{ flex: 1, maxWidth: 70 }}>
    <Press onPress={() => onPress?.(p)} style={{ alignItems: 'center' }} scale={0.92}>
      {mark?.yellow || mark?.red ? <View style={{ position: 'absolute', zIndex: 2, top: 18, left: 8, width: 8, height: 12, borderRadius: 2, backgroundColor: mark.red ? '#EF4444' : '#FACC15' }} /> : null}
      {mark?.assists ? (
        <View style={{ position: 'absolute', zIndex: 2, top: 16, right: 4, borderRadius: 7, paddingHorizontal: 4, height: 14, justifyContent: 'center', backgroundColor: '#38BDF8' }}>
          <T k="micro" style={{ fontSize: 8, color: '#000', letterSpacing: 0 }}>{mark.assists}A</T>
        </View>
      ) : null}
      <View style={{ borderWidth: 2, borderColor: color, borderRadius: 22 }}>
        <PlayerImg name={p.name} direct={p.photo} size={38} />
      </View>
      <View style={{ position: 'absolute', top: 34, left: 0, right: 0, alignItems: 'center' }}>
        <Badge metric={metric} f={f} />
      </View>
      {p.goals ? (
        <View style={{ position: 'absolute', top: -4, left: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <T k="micro" style={{ fontSize: 9, color: '#000', letterSpacing: 0 }}>{p.goals}G</T>
        </View>
      ) : null}
      {p.subbedOut || off ? (
        <View style={{ position: 'absolute', top: -4, right: 2, borderRadius: 7, paddingHorizontal: 4, minWidth: 14, height: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EF4444' }}>
          <T k="micro" numberOfLines={1} style={{ fontSize: 8, color: '#fff', letterSpacing: 0 }}>{off ? off : '↓'}</T>
        </View>
      ) : null}
      <T k="caption" numberOfLines={1} style={{ fontSize: 10, color: '#fff', marginTop: 8, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 }}>
        <T k="caption" style={{ fontSize: 10, color: 'rgba(255,255,255,0.65)' }}>{p.number} </T>{surname(p.name)}
      </T>
    </Press>
    </Pop>
  );
}

/** Team figure for the chosen metric, saying how many of the eleven it covers. */
function summary(metric: Metric, facts: (PlayerFacts | undefined)[]) {
  const nums = facts.map((f) => (metric === 'nation' ? undefined : f?.[metric])).filter((n): n is number => typeof n === 'number');
  if (metric === 'nation') {
    const n = new Set(facts.map((f) => f?.nation).filter(Boolean)).size;
    return n ? `${n} nationalities` : null;
  }
  if (!nums.length) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  const avg = sum / nums.length;
  const text = metric === 'value' ? `Total value ${money(sum)}` : metric === 'age' ? `Average age ${avg.toFixed(1)}` : metric === 'height' ? `Average height ${feet(avg)}` : `Average rating ${avg.toFixed(2)}`;
  return nums.length < facts.length ? `${text} (${nums.length} of ${facts.length})` : text;
}

type Marks = { yellow?: boolean; red?: boolean; assists: number };
type Props = { expected?: boolean; events?: TimelineEvent[]; out?: Record<string, string>; league: string; event: string; homeTeam: Team; awayTeam: Team; home?: Lineup; away?: Lineup; onPlayer?: (p: LineupPlayer) => void };

function useFacts(league: string, event: string, teamId: string, l?: Lineup) {
  const squad = useAsync(async () => squadFacts(league, teamId), [league, teamId]);
  const played = l?.players.filter((p) => p.starter || p.subbedIn) ?? [];
  const ratings = useAsync(async () => matchRatings(league, event, teamId, played), [league, event, teamId, played.length]);
  return (p: LineupPlayer): PlayerFacts | undefined => (p.id ? { ...squad.data?.[p.id], rating: ratings.data?.[p.id] } : undefined);
}

/** One pitch, both sides: home attacks downward from the top, away upward from the bottom. */
export function Pitch({ expected, events, out, league, event, homeTeam, awayTeam, home, away, onPlayer }: Props) {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const [metric, setMetric] = useState<Metric>(expected ? 'value' : 'rating');
  const homeFacts = useFacts(league, event, homeTeam.espnId ?? '', home);
  const awayFacts = useFacts(league, event, awayTeam.espnId ?? '', away);
  const w = width - 36;
  const marks: Record<string, Marks> = {};
  const of = (id: string) => (marks[id] ??= { assists: 0 });
  for (const e of events ?? []) {
    if (e.kind === 'yellow' && e.playerId) of(e.playerId).yellow = true;
    if (e.kind === 'red' && e.playerId) of(e.playerId).red = true;
    if (e.kind === 'goal' && e.otherId) of(e.otherId).assists++;
  }
  // seen from above, the top team's right side is on the viewer's left
  const hr = home ? toRows(home).map((r) => [...r].reverse()) : [];
  const ar = away ? toRows(away).reverse() : [];
  const line = 'rgba(255,255,255,0.28)';
  // tall enough that faces and names in neighbouring lines never touch (66 per line)
  const half = Math.max(w * 0.81, Math.max(hr.length, ar.length) * 66 + 56);
  const h = half * 2;
  const rowsLayout = (rows: LineupPlayer[][], top: number, color: string, facts: (p: LineupPlayer) => PlayerFacts | undefined) =>
    rows.map((row, ri) => (
      <View key={ri} style={{ position: 'absolute', top: top + ri * ((half - 52) / rows.length), left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 6 }}>
        {row.map((p, pi) => <Dot key={p.name + p.number} i={ri * 2 + pi} mark={p.id ? marks[p.id] : undefined} p={p} color={color} metric={metric} f={facts(p)} off={p.id ? out?.[p.id] : undefined} onPress={onPlayer} />)}
      </View>
    ));
  const head = (team: Team, l: Lineup | undefined, facts: (p: LineupPlayer) => PlayerFacts | undefined, color: string) =>
    l ? (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingHorizontal: 6, paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <T k="headline" numberOfLines={1} style={{ fontSize: 14, color }}>{team.name}</T>
          <T k="caption">{summary(metric, l.players.filter((p) => p.starter).map(facts)) ?? 'No data for this yet'}</T>
        </View>
        <T k="headline" style={{ fontSize: 14 }}>{l.formation}</T>
      </View>
    ) : null;
  return (
    <View>
      <Chips<Metric> items={expected ? METRICS.filter((x) => x.id !== 'rating') : METRICS} value={metric} onChange={setMetric} />
      {head(homeTeam, home, homeFacts, theme.accentSoft)}
      <Glass variant="frost" radius={28} tint={scheme === 'light' ? 'rgba(10,60,44,0.94)' : 'rgba(10,40,34,0.38)'} style={{ height: h }}>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          {Array.from({ length: 12 }, (_, i) => (i % 2 ? null : <Rect key={i} x={10} y={10 + (i * (h - 20)) / 12} width={w - 20} height={(h - 20) / 12} fill="rgba(255,255,255,0.045)" />))}
          <Path d={`M${w * 0.38} ${10 + h * 0.11} Q${w / 2} ${10 + h * 0.155} ${w * 0.62} ${10 + h * 0.11}`} stroke={line} strokeWidth={1.5} fill="none" />
          <Path d={`M${w * 0.38} ${h - 10 - h * 0.11} Q${w / 2} ${h - 10 - h * 0.155} ${w * 0.62} ${h - 10 - h * 0.11}`} stroke={line} strokeWidth={1.5} fill="none" />
          <Rect x={w * 0.4} y={10} width={w * 0.2} height={h * 0.042} stroke={line} strokeWidth={1.5} fill="none" />
          <Rect x={w * 0.4} y={h - 10 - h * 0.042} width={w * 0.2} height={h * 0.042} stroke={line} strokeWidth={1.5} fill="none" />
          <Circle cx={w / 2} cy={half} r={3} fill={line} />
          <Rect x={10} y={10} width={w - 20} height={h - 20} rx={12} stroke={line} strokeWidth={1.5} fill="none" />
          <Line x1={10} y1={half} x2={w - 10} y2={half} stroke={line} strokeWidth={1.5} />
          <Circle cx={w / 2} cy={half} r={w * 0.14} stroke={line} strokeWidth={1.5} fill="none" />
          <Rect x={w * 0.26} y={10} width={w * 0.48} height={h * 0.11} stroke={line} strokeWidth={1.5} fill="none" />
          <Rect x={w * 0.26} y={h - 10 - h * 0.11} width={w * 0.48} height={h * 0.11} stroke={line} strokeWidth={1.5} fill="none" />
        </Svg>
        {rowsLayout(hr, 22, theme.accent, homeFacts)}
        {rowsLayout(ar, half + 14, theme.second, awayFacts)}
      </Glass>
      {head(awayTeam, away, awayFacts, theme.second)}
      <T k="caption" style={{ fontSize: 10, color: colors.inkFaint, paddingHorizontal: 6 }}>
        {metric === 'rating' ? "Scored's own estimate from ESPN match stats, not Sofascore's rating." : metric === 'value' ? `Transfermarkt estimates from the open transfermarkt-datasets project${valuesDate ? `, fetched ${valuesDate}` : ''}. May lag behind.` : 'From ESPN squad lists.'}
      </T>
    </View>
  );
}
