import React from 'react';
import { View } from 'react-native';
import type { Match } from '@/data/types';
import { Glass } from './Glass';
import { Img } from './Img';
import { T } from './Text';
import { MatchRow } from './MatchRow';
import { Enter } from './Enter';

export function groupByLeague(ms: Match[]): { league: string; logo?: string | null; items: Match[] }[] {
  const map = new Map<string, { league: string; logo?: string | null; items: Match[] }>();
  for (const m of ms) {
    const g = map.get(m.league) ?? { league: m.league, logo: m.leagueLogo, items: [] };
    g.items.push(m);
    map.set(m.league, g);
  }
  return [...map.values()];
}

export function LeagueGroup({ league, logo, items, i = 0 }: { league: string; logo?: string | null; items: Match[]; i?: number }) {
  return (
    <Enter i={i} style={{ marginBottom: 14 }}>
    <Glass variant="frost" radius={26}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>
        <Img uri={logo} size={20} label={league} />
        <T k="micro" style={{ color: 'rgba(235,232,255,0.7)' }}>{league}</T>
      </View>
      {items.map((m, i) => (
        <MatchRow key={m.id} m={m} last={i === items.length - 1} />
      ))}
    </Glass>
    </Enter>
  );
}
