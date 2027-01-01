import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Extra, TimelineEvent } from '@/data/matchExtra';
import { attempts, pulse, type Attempt } from '@/data/shots';
import type { Match, Team } from '@/data/types';
import { tap } from '@/services/haptics';
import { useMotion } from '@/state/useMotion';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img } from './Img';
import { Pop } from './Motion';
import { Press } from './Press';
import { Tabs } from './Tabs';
import { T } from './Text';

const out = Easing.out(Easing.cubic);
const BAR = 46;

/** Which side was attacking, five minutes at a time. Two halves grow from the middle line, so only two views move. */
export function MatchPulse({ items, home, away, events, tints }: { items: Extra['commentary']; home: Team; away: Team; events: TimelineEvent[]; tints: [string, string] }) {
  const { entrance, scale } = useMotion();
  const grow = useRef(new Animated.Value(entrance === 'off' ? 1 : 0)).current;
  const bins = useMemo(() => pulse(items, home, away), [items, home, away]);
  const some = bins.length > 0;
  useEffect(() => {
    if (!some) return;
    if (entrance === 'off') return grow.setValue(1);
    const a = Animated.timing(grow, { toValue: 1, duration: 720 * scale, delay: 140 * scale, easing: out, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [some, grow, entrance, scale]);
  if (!some) return null;
  const top = Math.max(...bins.flatMap((b) => [b.home, b.away]), 1);
  const goals = events.filter((e) => e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'own-goal').flatMap((e) => { const n = parseInt(e.minute, 10); return Number.isFinite(n) ? [{ side: e.side, bin: Math.min(bins.length - 1, Math.floor(Math.max(0, n - 1) / 5)) }] : []; });
  const row = (side: 'home' | 'away') => (
    <Animated.View style={{ height: BAR, flexDirection: 'row', gap: 3, alignItems: side === 'home' ? 'flex-end' : 'flex-start', transformOrigin: side === 'home' ? 'bottom' : 'top', transform: [{ scaleY: grow }] }}>
      {bins.map((b, i) => (
        <View key={i} style={{ flex: 1, height: Math.max(2, (b[side] / top) * BAR), borderRadius: 3, backgroundColor: tints[side === 'home' ? 0 : 1], opacity: b[side] === 0 ? 0.2 : b[side] >= b[side === 'home' ? 'away' : 'home'] ? 1 : 0.5 }} />
      ))}
    </Animated.View>
  );
  const dots = (side: 'home' | 'away') => (
    <View style={{ flexDirection: 'row', gap: 3, height: 10 }}>
      {bins.map((_, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          {goals.some((g) => g.side === side && g.bin === i) ? <Pop i={8} from={0}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: tints[side === 'home' ? 0 : 1] }} /></Pop> : null}
        </View>
      ))}
    </View>
  );
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T k="micro">Match pulse</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>{[home, away].map((t, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tints[i] }} /><Img uri={t.logo} size={16} label={t.name} /></View>)}</View>
      </View>
      <View>
        {dots('home')}
        {row('home')}
        <View style={{ height: 1, backgroundColor: line(0.22), marginVertical: 3 }} />
        {row('away')}
        {dots('away')}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['0', `${Math.round((bins.length * 5) / 2)}'`, `${bins.length * 5}'`].map((x) => <T key={x} k="caption" style={{ fontSize: 10 }}>{x}</T>)}
      </View>
      <T k="caption" style={{ fontSize: 11 }}>Counted from the commentary: shots, corners, attacking free kicks and offsides.</T>
    </Glass>
  );
}

const WORD = { goal: 'Goal', saved: 'Saved', missed: 'Off target', blocked: 'Blocked', woodwork: 'Hit the frame' };
const TONE = { goal: '#34D399', saved: '#60A5FA', missed: '#9AA3B8', blocked: '#9AA3B8', woodwork: '#FACC15' };

/** The goal as the taker sees it, with every shot the commentary gives a place for. Tap one to read it. */
export function ShotMap({ items, home, away }: { items: Extra['commentary']; home: Team; away: Team }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [picked, setPicked] = useState<Attempt | null>(null);
  const all = useMemo(() => attempts(items, home, away), [items, home, away]);
  if (!all.length) return null;
  const mine = all.filter((a) => a.side === side);
  const placed = mine.filter((a) => a.place);
  const w = width - 36 - 32;
  const h = 150;
  const gx = w * 0.16;
  const gw = w - gx * 2;
  const gy = 34;
  const gh = h - gy - 12;
  // shots in the same zone fan out around its middle
  const used: Record<string, number> = {};
  const spot = (a: Attempt) => {
    const p = a.place!;
    const outside = a.result === 'missed';
    const key = `${outside}${p.x}${p.y}`;
    const n = (used[key] = (used[key] ?? 0) + 1) - 1;
    const fan = { x: [0, 15, -15, 8, -8, 22, -22][n % 7], y: [0, 9, 9, -11, -11, 2, 2][n % 7] };
    let x = w / 2 + p.x * gw * (outside ? 0.58 : a.result === 'woodwork' ? 0.5 : 0.37);
    let y = gy + gh * (p.y === 'high' ? 0.22 : p.y === 'mid' ? 0.55 : 0.82);
    if (outside && p.y === 'high') { y = 14; x = w / 2 + p.x * gw * 0.42; fan.y = Math.abs(fan.y) / 3; }
    if (a.result === 'woodwork' && p.y === 'high') y = gy;
    return { left: Math.max(2, Math.min(w - 20, x + fan.x - 9)), top: Math.max(0, Math.min(h - 20, y + fan.y - 9)) };
  };
  const on = mine.filter((a) => a.result === 'goal' || a.result === 'saved').length;
  return (
    <Glass variant="frost" radius={26} style={{ marginTop: 14 }} contentStyle={{ padding: 16, gap: 12 }}>
      <T k="micro">Where the shots went</T>
      <Tabs<'home' | 'away'> items={[{ id: 'home', label: home.short ?? home.name }, { id: 'away', label: away.short ?? away.name }]} value={side} onChange={(v) => { setSide(v); setPicked(null); }} />
      <View style={{ width: w, height: h }}>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          <Path d={Array.from({ length: 13 }, (_, i) => `M${gx + (gw * i) / 12} ${gy}V${gy + gh}`).join('') + Array.from({ length: 6 }, (_, i) => `M${gx} ${gy + (gh * i) / 6}H${gx + gw}`).join('')} stroke={line(0.1)} strokeWidth={1} />
          <Path d={`M${gx} ${gy + gh}V${gy}H${gx + gw}V${gy + gh}`} stroke={colors.ink} strokeWidth={4} fill="none" strokeLinejoin="round" />
          <Path d={`M0 ${gy + gh}H${w}`} stroke={line(0.3)} strokeWidth={1.5} />
        </Svg>
        {placed.map((a, i) => (
          <Pop key={`${side}${a.minute}${a.player}${i}`} i={Math.min(i, 9)} from={0} style={[{ position: 'absolute' }, spot(a)]}>
            <Press onPress={() => setPicked(a)} hitSlop={6} scale={0.8} accessibilityLabel={`${a.player}, ${WORD[a.result]}, ${a.minute}`}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: a.result === 'goal' ? '#FFFFFF' : TONE[a.result], borderWidth: 3, borderColor: picked === a ? theme.accent : a.result === 'goal' ? TONE.goal : 'rgba(0,0,0,0.35)' }} />
            </Press>
          </Pop>
        ))}
      </View>
      {picked ? (
        <Pop key={picked.minute + picked.player} from={0.94}>
          <T k="headline" style={{ fontSize: 14 }}>{`${picked.minute} ${picked.player}`}</T>
          <T k="caption">{[WORD[picked.result], picked.how].filter(Boolean).join('. ')}</T>
        </Pop>
      ) : (
        <T k="caption">{`${mine.length} shots, ${on} on target, ${mine.filter((a) => a.result === 'goal').length} scored. Tap a ball for the details.`}</T>
      )}
      <T k="caption" style={{ fontSize: 11 }}>{`Placed by zone, as the commentary describes them.${placed.length < mine.length ? ` ${mine.length - placed.length} without a place are not drawn.` : ''}`}</T>
    </Glass>
  );
}

/** Drops in when a goal goes in while you are on the match page, then leaves by itself. */
export function GoalBurst({ m, tints }: { m: Match; tints: [string, string] }) {
  const { scale, entrance } = useMotion();
  const v = useRef(new Animated.Value(0)).current;
  const was = useRef({ id: m.id, h: m.homeScore ?? 0, a: m.awayScore ?? 0 });
  const [goal, setGoal] = useState<{ n: number; side: 0 | 1 } | null>(null);
  const h = m.homeScore ?? 0;
  const a = m.awayScore ?? 0;
  useEffect(() => {
    const p = was.current;
    was.current = { id: m.id, h, a };
    if (p.id !== m.id || m.sport !== 'football' || m.status === 'scheduled' || h + a <= p.h + p.a) return;
    setGoal({ n: h * 100 + a, side: h > p.h ? 0 : 1 });
    tap('success');
  }, [m.id, m.sport, m.status, h, a]);
  useEffect(() => {
    if (!goal) return;
    v.setValue(0);
    const t = (toValue: number, duration: number, easing = out) => Animated.timing(v, { toValue, duration: entrance === 'off' ? 1 : duration * scale, easing, useNativeDriver: true });
    const run = Animated.sequence([t(1, 420), Animated.delay(2200), t(2, 320, Easing.in(Easing.cubic))]);
    run.start(({ finished }) => finished && setGoal(null));
    return () => run.stop();
  }, [goal, v, scale, entrance]);
  if (!goal) return null;
  const team = goal.side ? m.away : m.home;
  return (
    <Animated.View pointerEvents="none" style={{ marginBottom: 12, opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1, 2], outputRange: [-46, 0, -24] }) }, { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.92, 1, 0.97] }) }] }}>
      <Glass variant="frost" radius={22} contentStyle={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: tints[goal.side] }} />
        <Img uri={team.logo} size={34} label={team.name} />
        <View style={{ flex: 1 }}>
          <T k="title" style={{ fontSize: 20 }}>Goal</T>
          <T k="caption" numberOfLines={1}>{team.name}</T>
        </View>
        <T k="num" style={{ fontSize: 24 }}>{`${h} - ${a}`}</T>
      </Glass>
    </Animated.View>
  );
}
