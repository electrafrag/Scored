import React, { useState } from 'react';
import { View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '@/theme/theme';
import { line } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';

/** A long list shown short, with the rest one tap away. `children` gets the entries to draw. */
export function Expand<V>({ list, first, children }: { list: V[]; first: number; children: (shown: V[]) => React.ReactNode }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  // hiding a single row behind a button saves nothing
  const long = list.length > first + 1;
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <>
      {children(long && !open ? list.slice(0, first) : list)}
      {long ? (
        <Press onPress={() => setOpen((o) => !o)} accessibilityRole="button">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 11, marginTop: 8, borderRadius: 16, backgroundColor: line(0.06) }}>
            <T k="caption" style={{ color: theme.accentSoft }}>{open ? 'Show less' : `Show all ${list.length}`}</T>
            <Icon size={14} color={theme.accentSoft} />
          </View>
        </Press>
      ) : null}
    </>
  );
}
