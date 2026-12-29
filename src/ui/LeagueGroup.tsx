import React from 'react';
import { View } from 'react-native';
import { ChevronDown, ChevronRight, ChevronUp, Star } from 'lucide-react-native';
import type { Match } from '@/data/types';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Glass } from './Glass';
import { Img } from './Img';
import { T } from './Text';
import { MatchRow } from './MatchRow';
import { Enter } from './Enter';
import { Press } from './Press';

type Props = {
  title: string;
  logo?: string | null; // leave undefined for groups that are not competitions (dates)
  items: Match[];
  i?: number;
  live?: number;
  collapsed?: boolean;
  onToggle?: () => void;
  followed?: boolean;
  onFollow?: () => void;
  onOpen?: () => void; // opens the competition page
  openLabel?: string;
};

export function LeagueGroup({ title, logo, items, i = 0, live = 0, collapsed, onToggle, followed, onFollow, onOpen, openLabel = 'Table, fixtures and scorers' }: Props) {
  const theme = useTheme();
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: collapsed ? 13 : 14, paddingBottom: collapsed ? 13 : 6 }}>
      <View style={{ width: 3, height: 18, borderRadius: 2, backgroundColor: live > 0 ? colors.live : theme.accent }} />
      {logo !== undefined ? <Img uri={logo} size={22} label={title} /> : null}
      <T k="micro" numberOfLines={1} style={{ flex: 1, color: 'rgba(235,232,255,0.78)' }}>{title}</T>
      {live > 0 ? <T k="micro" style={{ color: colors.live }}>{live} live</T> : null}
      {onToggle ? <T k="micro">{items.length}</T> : null}
      {onFollow ? (
        <Press onPress={onFollow} hitSlop={10} accessibilityLabel={followed ? `Unfollow ${title}` : `Follow ${title}`}>
          <Star size={16} color={followed ? theme.accentSoft : colors.inkFaint} fill={followed ? theme.accentSoft : 'transparent'} />
        </Press>
      ) : null}
      {onToggle ? collapsed ? <ChevronDown size={16} color={colors.inkDim} /> : <ChevronUp size={16} color={colors.inkDim} /> : null}
    </View>
  );
  const body = (
    <Glass kind="match" variant={collapsed ? 'flat' : 'frost'} radius={collapsed ? 20 : 26}>
      {onToggle ? <Press onPress={onToggle} scale={0.99}>{head}</Press> : head}
      {collapsed ? null : items.map((m, n) => <MatchRow key={m.id} m={m} last={n === items.length - 1 && !onOpen} />)}
      {!collapsed && onOpen ? (
        <Press onPress={onOpen} scale={0.99}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, borderTopWidth: 0.5, borderColor: line(0.08) }}>
            <T k="caption" style={{ color: theme.accentSoft }}>{openLabel}</T>
            <ChevronRight size={14} color={theme.accentSoft} />
          </View>
        </Press>
      ) : null}
    </Glass>
  );
  // Only the first few groups animate in; the rest appear as they are scrolled to.
  return i < 6 ? <Enter i={i} style={{ marginBottom: collapsed ? 8 : 14 }}>{body}</Enter> : <View style={{ marginBottom: collapsed ? 8 : 14 }}>{body}</View>;
}
