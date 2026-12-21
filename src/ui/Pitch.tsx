import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import type { Lineup, LineupPlayer } from '@/data/types';
import { Img } from './Img';
import { T } from './Text';
import { Glass } from './Glass';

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

function Dot({ p, color }: { p: LineupPlayer; color: string }) {
  return (
    <View style={{ alignItems: 'center', width: 62 }}>
      <View style={{ borderWidth: 2, borderColor: color, borderRadius: 22 }}>
        <Img uri={p.photo} size={38} round label={surname(p.name)} fit="cover" />
      </View>
      <View style={{ position: 'absolute', top: -4, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: color, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
        <T k="micro" style={{ fontSize: 9, color: '#fff', letterSpacing: 0 }}>{p.number}</T>
      </View>
      <T k="caption" numberOfLines={1} style={{ fontSize: 10, color: '#fff', marginTop: 3, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 }}>{surname(p.name)}</T>
    </View>
  );
}

/** One pitch, both sides: home attacks downward from the top, away upward from the bottom. */
export function Pitch({ home, away, homeName, awayName }: { home?: Lineup; away?: Lineup; homeName: string; awayName: string }) {
  const { width } = useWindowDimensions();
  const w = width - 36;
  const h = w * 1.62;
  const hr = home ? toRows(home) : [];
  const ar = away ? toRows(away).reverse() : [];
  const line = 'rgba(255,255,255,0.28)';
  const half = h / 2;
  const rowsLayout = (rows: LineupPlayer[][], top: number, color: string) =>
    rows.map((row, ri) => (
      <View key={ri} style={{ position: 'absolute', top: top + (half - 70) * ((ri + 0.5) / rows.length) + 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 6 }}>
        {row.map((p) => <Dot key={p.name + p.number} p={p} color={color} />)}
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
      <T k="micro" style={{ position: 'absolute', top: 14, left: 18, color: '#C4B5FD' }}>{homeName} {home?.formation}</T>
      <T k="micro" style={{ position: 'absolute', bottom: 14, left: 18, color: '#7DD3FC' }}>{awayName} {away?.formation}</T>
      {rowsLayout(hr, 14, '#8B5CF6')}
      {rowsLayout(ar, half, '#38BDF8')}
    </Glass>
  );
}
