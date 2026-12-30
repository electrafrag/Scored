import React, { memo, useRef } from 'react';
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
  date?: boolean; // show each match's day in its row
};

export const LeagueGroup = memo(function LeagueGroup({ title, logo, items, i = 0, live = 0, collapsed, onToggle, followed, onFollow, onOpen, date }: Props) {
  const theme = useTheme();
  const tap = onOpen ?? onToggle;
  const toggled = useRef(false); // only a group you open yourself animates
  if (collapsed) toggled.current = true;
  const name = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingLeft: 14 }}>
      {logo !== undefined ? <Img uri={logo} size={24} label={title} /> : null}
      <T k="headline" numberOfLines={1} style={{ flexShrink: 1, fontSize: 13.5 }}>{title}</T>
      {onOpen ? <ChevronRight size={14} color={colors.inkFaint} /> : null}
      <View style={{ flex: 1 }} />
      {live > 0 ? <T k="micro" style={{ color: colors.live }}>{live} live</T> : null}
    </View>
  );
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 14, borderBottomWidth: collapsed ? 0 : 0.5, borderColor: line(0.08) }}>
      {tap ? <Press onPress={tap} scale={0.99} style={{ flex: 1 }} accessibilityLabel={onOpen ? `Open ${title}` : title}>{name}</Press> : <View style={{ flex: 1 }}>{name}</View>}
      {onFollow ? (
        <Press onPress={onFollow} hitSlop={10} accessibilityLabel={followed ? `Unfollow ${title}` : `Follow ${title}`}>
          <Star size={17} color={followed ? theme.accentSoft : colors.inkFaint} fill={followed ? theme.accentSoft : 'transparent'} />
        </Press>
      ) : null}
      {onToggle ? (
        <Press onPress={onToggle} hitSlop={10} accessibilityLabel={collapsed ? `Show ${title}` : `Hide ${title}`}>
          {collapsed ? <ChevronDown size={18} color={colors.inkDim} /> : <ChevronUp size={18} color={colors.inkDim} />}
        </Press>
      ) : null}
    </View>
  );
  const body = (
    <Glass kind="match" variant="frost" radius={22}>
      {head}
      {collapsed ? null : (
        <Enter demo={toggled.current ? 'fade' : 'off'}>
          {items.map((m, n) => <MatchRow key={m.id} m={m} date={date} last={n === items.length - 1} />)}
        </Enter>
      )}
    </Glass>
  );
  // Only the first few groups animate in; the rest appear as they are scrolled to.
  return i < 6 ? <Enter i={i} style={{ marginBottom: 10 }}>{body}</Enter> : <View style={{ marginBottom: 10 }}>{body}</View>;
}, unchanged);

/** The handlers are rebuilt on every render of a list, so they are compared by presence only. */
function unchanged(a: Props, b: Props) {
  return a.title === b.title && a.logo === b.logo && a.i === b.i && a.live === b.live && a.date === b.date && a.collapsed === b.collapsed && a.followed === b.followed
    && !a.onToggle === !b.onToggle && !a.onFollow === !b.onFollow && !a.onOpen === !b.onOpen
    && a.items.length === b.items.length && a.items.every((m, n) => m === b.items[n]);
}
