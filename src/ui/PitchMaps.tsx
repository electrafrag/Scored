import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Extra } from '@/data/matchExtra';
import { attempts, type Attempt } from '@/data/shots';
import { averages, COLS, heat, matchTouches, ROWS, type Touch } from '@/data/touches';
import type { LineupPlayer, Match, Team } from '@/data/types';
import { useAsync } from '@/state/useAsync';
import { colors } from '@/theme/tokens';
import { Chips } from './Chips';
import { Glass } from './Glass';
import { Pop } from './Motion';
import { Press } from './Press';
import { SkeletonList } from './Skeleton';
import { Tabs } from './Tabs';
import { T } from './Text';

// the grass is dark in both themes, so the marks on it keep their own colours
const GRASS = '#0E2A22';
const CHALK = 'rgba(255,255,255,0.3)';
const HEAT = '#FFB020';
const short = (t: Team) => t.short ?? t.name;
const sides = (home: Team, away: Team) => [{ id: 'home' as const, label: short(home) }, { id: 'away' as const, label: short(away) }];

const WORD = { goal: 'Goal', saved: 'Saved', missed: 'Off target', blocked: 'Blocked', woodwork: 'Hit the frame' };
/** Filled when it was on target, hollow when it was not, so the result never rests on colour alone. */
const LOOK: Record<Attempt['result'], { fill: string; ring: string }> = {
  goal: { fill: '#34D399', ring: '#FFFFFF' }, saved: { fill: '#60A5FA', ring: GRASS }, woodwork: { fill: 'transparent', ring: '#FACC15' },
  missed: { fill: 'transparent', ring: '#D5DAE6' }, blocked: { fill: 'rgba(213,218,230,0.35)', ring: GRASS },
};
const KEY: [Attempt['result'], string][] = [['goal', 'Goal'], ['saved', 'Saved'], ['missed', 'Off target'], ['blocked', 'Blocked'], ['woodwork', 'Frame']];

const DEPTH = 44; // metres of pitch shown in front of the goal
const size = (xg: number) => 11 + Math.sqrt(xg) * 21;

/** Every shot where it was taken, seen from behind the attack. The bigger the ball, the better the chance. */
export function ShotPitch({ items, home, away }: { items: Extra['commentary']; home: Team; away: Team }) {
  const { width } = useWindowDimensions();
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [picked, setPicked] = useState<Attempt | null>(null);
  const all = useMemo(() => attempts(items, home, away).filter((a) => a.xg != null), [items, home, away]);
  if (!all.length) return null;
  const mine = all.filter((a) => a.side === side);
  const total = (s: 'home' | 'away') => all.filter((a) => a.side === s).reduce((n, a) => n + a.xg!, 0).toFixed(2);
  const w = width - 60;
  const m = w / 68; // pixels to a metre
  const h = DEPTH * m;
  const mid = w / 2;
  const box = (wide: number, deep: number) => `M${mid - (wide / 2) * m} 0V${deep * m}H${mid + (wide / 2) * m}V0`;
  const key = (a: Attempt) => `${a.minute}${a.player}${a.x}${a.y}`;
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 12 }}>
      <T k="micro">Shot map</T>
      <Tabs<'home' | 'away'> items={sides(home, away)} value={side} onChange={(v) => { setSide(v); setPicked(null); }} />
      <View style={{ width: w, height: h, borderRadius: 14, overflow: 'hidden', backgroundColor: GRASS }}>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          <Path d={`${box(40.3, 16.5)}${box(18.3, 5.5)}M${mid - 7.3 * m} ${16.5 * m}A${9.15 * m} ${9.15 * m} 0 0 0 ${mid + 7.3 * m} ${16.5 * m}`} stroke={CHALK} strokeWidth={1.5} fill="none" />
          <Circle cx={mid} cy={11 * m} r={2} fill={CHALK} />
          <Path d={`M${mid - 3.66 * m} 1.5H${mid + 3.66 * m}`} stroke="#FFFFFF" strokeWidth={5} />
        </Svg>
        {[...mine].sort((a, b) => b.xg! - a.xg!).map((a, i) => {
          const d = size(a.xg!);
          const on = picked === a;
          return (
            <Pop key={side + key(a) + i} i={Math.min(i, 9)} from={0} style={{ position: 'absolute', left: Math.max(0, Math.min(w - d, (1 - a.y! / 100) * w - d / 2)), top: Math.max(0, Math.min(h - d, (100 - a.x!) * 1.05 * m - d / 2)) }}>
              <Press onPress={() => setPicked(on ? null : a)} hitSlop={8} scale={0.8} accessibilityLabel={`${a.player}, ${WORD[a.result]}, ${a.minute}`}>
                <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: on ? 3 : 2, backgroundColor: LOOK[a.result].fill, borderColor: on ? '#FFFFFF' : LOOK[a.result].ring }} />
              </Press>
            </Pop>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 6 }}>
        {KEY.filter(([r]) => all.some((a) => a.result === r)).map(([r, label]) => (
          <View key={r} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: GRASS, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, backgroundColor: LOOK[r].fill, borderColor: LOOK[r].ring }} />
            </View>
            <T k="caption" style={{ fontSize: 11 }}>{label}</T>
          </View>
        ))}
      </View>
      {picked ? (
        <Pop key={key(picked)} from={0.94}>
          <T k="headline" style={{ fontSize: 14 }}>{`${picked.minute} ${picked.player}`}</T>
          <T k="caption">{[WORD[picked.result], picked.how, `${Math.max(1, Math.round(picked.xg! * 100))}% chance`].filter(Boolean).join('. ')}</T>
        </Pop>
      ) : <T k="caption">{`${mine.length} shots, ${mine.filter((a) => a.result === 'goal').length} scored. Tap one for the details.`}</T>}
      <T k="caption" style={{ fontSize: 11 }}>{`Chances add up to ${total('home')} - ${total('away')} goals. That is Scored's own estimate from distance, angle and headers; the official xG under Statistics also knows where defenders stood.`}</T>
    </Glass>
  );
}

const STEPS = 10;
/** How solid each strength looks, and what its layer adds to the ones already under it. */
const strength = (i: number) => (i / (STEPS - 1)) * 0.95;
const layer = (i: number) => 1 - (1 - strength(i)) / (1 - strength(i - 1));
/** One path for each strength, covering everything at least that busy: ten shapes stacked up, not six thousand squares. */
function bands(grid: number[], w: number, h: number) {
  const cw = w / COLS;
  const ch = h / ROWS;
  const levels = grid.map((v) => Math.min(STEPS - 1, Math.floor(v ** 0.75 * STEPS)));
  return Array.from({ length: STEPS }, (_, step) => {
    let d = '';
    for (let r = 0; step && r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (levels[r * COLS + c] < step) continue;
        const from = c;
        while (c < COLS && levels[r * COLS + c] >= step) c++;
        d += `M${(from * cw).toFixed(1)} ${(r * ch).toFixed(1)}h${((c - from) * cw).toFixed(1)}v${(ch + 0.5).toFixed(1)}h${(-(c - from) * cw).toFixed(1)}z`;
      }
    }
    return d;
  });
}

function FullPitch({ w, children, under }: { w: number; children?: React.ReactNode; under?: React.ReactNode }) {
  const h = (w * 68) / 105;
  const m = w / 105;
  const box = (wide: number, deep: number) => `M0 ${h / 2 - (wide / 2) * m}H${deep * m}V${h / 2 + (wide / 2) * m}H0M${w} ${h / 2 - (wide / 2) * m}H${w - deep * m}V${h / 2 + (wide / 2) * m}H${w}`;
  return (
    <View style={{ width: w, height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: GRASS }}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        {under}
        <Path d={`${box(40.3, 16.5)}${box(18.3, 5.5)}M${w / 2} 0V${h}`} stroke={CHALK} strokeWidth={1.2} fill="none" />
        <Circle cx={w / 2} cy={h / 2} r={9.15 * m} stroke={CHALK} strokeWidth={1.2} fill="none" />
        <Rect x={0.6} y={0.6} width={w - 1.2} height={h - 1.2} rx={12} stroke={CHALK} strokeWidth={1.2} fill="none" />
      </Svg>
      {children}
    </View>
  );
}

/** Where the ball was touched. One colour: the stronger it is, the more touches. */
export function HeatPitch({ touches, w }: { touches: Touch[]; w: number }) {
  const h = (w * 68) / 105;
  const d = useMemo(() => bands(heat(touches), w, h), [touches, w, h]);
  return <FullPitch w={w} under={d.map((path, i) => (path ? <Path key={i} d={path} fill={HEAT} fillOpacity={layer(i)} /> : null))} />;
}

const Scale = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <T k="caption" style={{ fontSize: 11 }}>Fewer touches</T>
    <View style={{ flexDirection: 'row', borderRadius: 4, overflow: 'hidden', backgroundColor: GRASS }}>
      {Array.from({ length: STEPS }, (_, i) => <View key={i} style={{ width: 9, height: 8, backgroundColor: HEAT, opacity: strength(i) }} />)}
    </View>
    <T k="caption" style={{ fontSize: 11 }}>More</T>
    <T k="caption" style={{ fontSize: 11, marginLeft: 'auto' }}>Attacking →</T>
  </View>
);

const surname = (n: string) => n.split(' ').slice(-1)[0];

/** Heat map for a team or one of its players, and the average position of everyone who started. */
export function TouchMaps({ m, home, away }: { m: Match; home?: LineupPlayer[]; away?: LineupPlayer[] }) {
  const { width } = useWindowDimensions();
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [view, setView] = useState<'heat' | 'shape'>('heat');
  const [who, setWho] = useState('');
  const league = m.leagueSlug ?? 'all';
  const over = m.status === 'finished';
  const homeId = m.home.espnId ?? '';
  const q = useAsync(() => matchTouches(league, m.id, homeId, over), [league, m.id, homeId, over], { pollMs: over ? undefined : 90_000, keep: `touches:${m.id}` });
  const w = width - 60;
  const mine = useMemo(() => (q.data ?? []).filter((t) => t[0] === (side === 'home' ? 0 : 1)), [q.data, side]);
  const spots = useMemo(() => averages(mine), [mine]);
  const shown = useMemo(() => (who ? mine.filter((t) => t[1] === who) : mine), [mine, who]);
  const players = new Map((side === 'home' ? home : away)?.flatMap((p) => (p.id ? [[p.id, p] as const] : [])));
  const named = spots.filter((s) => players.has(s.id));
  const starters = named.filter((s) => players.get(s.id)!.starter);
  const on = players.get(who);
  const D = 24;
  const h = (w * 68) / 105;
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 12 }}>
      <T k="micro">{view === 'heat' ? 'Heat map' : 'Average positions'}</T>
      {!q.data ? (q.loading ? <SkeletonList rows={1} h={200} /> : <T k="caption">{q.error ?? 'Could not load the positions.'}</T>) : q.data.length < 60 ? (
        <T k="caption">{over ? 'Ball positions are not published for this competition.' : 'Ball positions are not published for this match yet.'}</T>
      ) : (
        <>
          <Tabs<'home' | 'away'> items={sides(m.home, m.away)} value={side} onChange={(v) => { setSide(v); setWho(''); }} />
          <Chips<'heat' | 'shape'> items={[{ id: 'heat', label: 'Heat map' }, { id: 'shape', label: 'Average positions' }]} value={view} onChange={setView} />
          {view === 'heat' ? (
            <>
              <HeatPitch touches={shown} w={w} />
              <Scale />
              {named.length ? <Chips<string> items={[{ id: '', label: 'Whole team' }, ...named.map((s) => ({ id: s.id, label: surname(players.get(s.id)!.name) }))]} value={who} onChange={setWho} /> : null}
              <T k="caption" style={{ fontSize: 11 }}>{`${shown.length} touches${on ? ` by ${on.name}` : ''}: passes, dribbles, tackles, clearances and shots.`}</T>
            </>
          ) : (
            <>
              <FullPitch w={w}>
                {starters.map((s, i) => {
                  const p = players.get(s.id)!;
                  const lit = s.id === who;
                  return (
                    <Pop key={side + s.id} i={i} from={0} style={{ position: 'absolute', zIndex: lit ? 2 : 1, left: (s.x / 100) * w - D / 2, top: (1 - s.y / 100) * h - D / 2 }}>
                      <Press onPress={() => setWho(lit ? '' : s.id)} hitSlop={6} scale={0.85} accessibilityLabel={`${p.name}, ${s.n} touches`}>
                        <View style={{ width: D, height: D, borderRadius: D / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: lit ? HEAT : '#FFFFFF', borderWidth: 2, borderColor: GRASS }}>
                          <T k="micro" style={{ fontSize: 10, color: '#0A0D18' }}>{p.number || surname(p.name).slice(0, 2)}</T>
                        </View>
                      </Press>
                    </Pop>
                  );
                })}
              </FullPitch>
              <T k="caption" style={{ color: on ? colors.ink : colors.inkDim }}>{on ? `${on.name}, ${spots.find((s) => s.id === who)?.n ?? 0} touches` : 'Starters, by shirt number. Attacking to the right. Tap one for the name.'}</T>
            </>
          )}
        </>
      )}
    </Glass>
  );
}

/** One player's touches, for the sheet that opens from the line-up. Nothing when there are too few to draw. */
export function PlayerHeat({ m, id, w }: { m: Match; id: string; w: number }) {
  const homeId = m.home.espnId ?? '';
  const over = m.status === 'finished';
  const q = useAsync(() => matchTouches(m.leagueSlug ?? 'all', m.id, homeId, over), [m.id, homeId, over], { keep: `touches:${m.id}` });
  const mine = useMemo(() => (q.data ?? []).filter((t) => t[1] === id), [q.data, id]);
  if (mine.length < 10) return null;
  return <View style={{ gap: 8, marginBottom: 10 }}><HeatPitch touches={mine} w={w} /><Scale /></View>;
}
