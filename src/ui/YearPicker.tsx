import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Press } from './Press';
import { Glass } from './Glass';
import { Sheet } from './Sheet';
import { T } from './Text';

/** Season selector: step one season either way, or open the full list by decade. `spans` shows 2025-26 style. */
export function YearPicker({ from, to, value, onChange, spans }: { from: number; to: number; value: number; onChange: (y: number) => void; spans?: boolean }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const label = (y: number) => (spans ? `${y}-${String((y + 1) % 100).padStart(2, '0')}` : String(y));
  const decades = new Map<number, number[]>();
  for (let y = to; y >= from; y--) {
    const d = Math.floor(y / 10) * 10;
    decades.set(d, [...(decades.get(d) ?? []), y]);
  }
  const step = (by: number) => {
    const y = value + by;
    const off = y < from || y > to;
    return (
      <Press onPress={() => !off && onChange(y)} disabled={off} accessibilityLabel={by < 0 ? 'Previous season' : 'Next season'} hitSlop={6}>
        <Glass variant="flat" radius={999} style={{ width: 44, height: 44, opacity: off ? 0.3 : 1 }} contentStyle={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
          {by < 0 ? <ChevronLeft size={20} color={colors.ink} /> : <ChevronRight size={20} color={colors.ink} />}
        </Glass>
      </Press>
    );
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {step(-1)}
        <Press onPress={() => setOpen(true)} accessibilityLabel="Choose season" style={{ flex: 1 }}>
          <Glass variant="flat" radius={999} contentStyle={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <T k="caption">Season</T>
            <T k="title" style={{ fontSize: 17, fontVariant: ['tabular-nums'] }}>{label(value)}</T>
            <ChevronDown size={16} color={theme.accentSoft} />
          </Glass>
        </Press>
        {step(1)}
      </View>
      {open ? (
      <Sheet title="Choose a season" onClose={() => setOpen(false)}>
        {(close) => (
          <ScrollView contentContainerStyle={{ paddingBottom: 12 }} style={{ flexShrink: 1 }}>
            {[...decades].map(([d, list]) => (
              <View key={d} style={{ marginTop: 14 }}>
                <T k="caption" style={{ marginBottom: 8 }}>{d}s</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {list.map((y) => (
                    <Pressable key={y} onPress={() => { close(() => onChange(y)); }} accessibilityState={{ selected: y === value }} style={{ width: '23%', paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: y === value ? theme.accentFill : line(0.07) }}>
                      <T k="headline" style={{ fontSize: 13, color: y === value ? '#fff' : colors.ink, fontVariant: ['tabular-nums'] }}>{label(y)}</T>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </Sheet>
      ) : null}
    </>
  );
}
