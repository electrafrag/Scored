import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import type { Lineup, LineupPlayer } from '@/data/types';
import { useTheme } from '@/theme/theme';
import { PlayerImg } from './Img';
import { T } from './Text';
import { Glass } from './Glass';
import { Press } from './Press';

const RANK: [RegExp, number][] = [
  [/^(G|GK)$/i, 0],
  [/^(CB|CD|D|SW|CD-L|CD-R)/i, 1],
  [/^(LB|RB|LWB|RWB|WB)/i, 1],
  [/^(DM|CDM)/i, 2],
  [/^(CM|M|LM|RM|CM-L|CM-R)/i, 3],
  [/^(AM|CAM|LAM|RAM|SS)/i, 4],
  [/^(LW|RW|F|CF|ST|LF|RF|FW|CF-L|CF-R)/i, 5],
];
const rank = (pos: string) => RANK.find(([re]) => re.test(pos))?.[1] ?? 3;
const side = (pos: string) => (/^L|-L$/i.test(pos) ? 0 : /^R|-R$/i.test(pos) ? 2 : 1);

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
    // unknown formation: group by role
    const rest = xi.slice(1);
    for (const r of [1, 2, 3, 4, 5]) {
      const g = rest.filter((p) => rank(p.pos) === r);
      if (g.length) rows.push(g);
    }
  }
  return rows.map((r) => [...r].sort((a, b) => side(a.pos) - side(b.pos)));
}

const surname = (n: string) => n.split(' ').slice(-1)[0];

function Dot({ p, color, onPress }: { p: LineupPlayer; color: string; onPress?: (p: LineupPlayer) => void }) {
  return (
    <Press onPress={() => onPress?.(p)} style={{ flex: 1, maxWidth: 66, alignItems: 'center' }} scale={0.92}>
      <View style={{ borderWidth: 2, borderColor: color, borderRadius: 22 }}>
        <PlayerImg name={p.name} direct={p.photo} size={38} />
      </View>
      <View style={{ position: 'absolute', top: -4, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: color, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
        <T k="micro" style={{ fontSize: 9, color: '#fff', letterSpacing: 0 }}>{p.number}</T>
      </View>
      <T k="caption" numberOfLines={1} style={{ fontSize: 10, color: '#fff', marginTop: 3, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 }}>{surname(p.name)}</T>
    </Press>
  );
}

/** One pitch, both sides: home attacks downward from the top, away upward from the bottom. */
export function Pitch({ home, away, homeName, awayName, onPlayer }: { home?: Lineup; away?: Lineup; homeName: string; awayName: string; onPlayer?: (p: LineupPlayer) => void }) {
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const w = width - 36;
  const hr = home ? toRows(home) : [];
  const ar = away ? toRows(away).reverse() : [];
  const line = 'rgba(255,255,255,0.28)';
  // tall enough that faces and names in neighbouring lines never touch (62 per line)
  const half = Math.max(w * 0.81, Math.max(hr.length, ar.length) * 62 + 40);
  const h = half * 2;
  const rowsLayout = (rows: LineupPlayer[][], top: number, color: string) =>
    rows.map((row, ri) => (
      <View key={ri} style={{ position: 'absolute', top: top + ri * ((half - 36) / rows.length), left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 6 }}>
        {row.map((p) => <Dot key={p.name + p.number} p={p} color={color} onPress={onPlayer} />)}
      </View>
    ));
  return (
    <Glass variant="frost" radius={28} tint="rgba(10,40,34,0.38)" style={{ height: h }}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Rect x={10} y={10} width={w - 20} height={h - 20} rx={12} stroke={line} strokeWidth={1.5} fill="none" />
        <Line x1={10} y1={half} x2={w - 10} y2={half} stroke={line} strokeWidth={1.5} />
        <Circle cx={w / 2} cy={half} r={w * 0.14} stroke={line} strokeWidth={1.5} fill="none" />
        <Rect x={w * 0.26} y={10} width={w * 0.48} height={h * 0.13} stroke={line} strokeWidth={1.5} fill="none" />
        <Rect x={w * 0.26} y={h - 10 - h * 0.13} width={w * 0.48} height={h * 0.13} stroke={line} strokeWidth={1.5} fill="none" />
      </Svg>
      <T k="micro" numberOfLines={1} style={{ position: 'absolute', top: 14, left: 18, right: 18, color: theme.accentSoft }}>{homeName} {home?.formation}</T>
      <T k="micro" numberOfLines={1} style={{ position: 'absolute', bottom: 14, left: 18, right: 18, color: theme.second }}>{awayName} {away?.formation}</T>
      {rowsLayout(hr, 32, theme.accent)}
      {rowsLayout(ar, half + 8, theme.second)}
    </Glass>
  );
}
