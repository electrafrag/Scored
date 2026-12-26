import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { Press } from './Press';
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
        <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: line(0.07), opacity: off ? 0.3 : 1 }}>
          {by < 0 ? <ChevronLeft size={20} color={colors.ink} /> : <ChevronRight size={20} color={colors.ink} />}
        </View>
      </Press>
    );
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {step(-1)}
        <Press onPress={() => setOpen(true)} accessibilityLabel="Choose season" style={{ flex: 1 }}>
          <View style={{ height: 44, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: line(0.07), borderWidth: 1, borderColor: line(0.12) }}>
            <T k="caption">Season</T>
            <T k="title" style={{ fontSize: 17, fontVariant: ['tabular-nums'] }}>{label(value)}</T>
            <ChevronDown size={16} color={theme.accentSoft} />
          </View>
        </Press>
        {step(1)}
      </View>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <View style={{ maxHeight: '68%', backgroundColor: colors.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 }}>
            <T k="title">Choose a season</T>
            <Press onPress={() => setOpen(false)} accessibilityLabel="Close" hitSlop={10}><X size={22} color={colors.inkDim} /></Press>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
            {[...decades].map(([d, list]) => (
              <View key={d} style={{ marginTop: 14 }}>
                <T k="caption" style={{ marginBottom: 8 }}>{d}s</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {list.map((y) => (
                    <Pressable key={y} onPress={() => { onChange(y); setOpen(false); }} accessibilityState={{ selected: y === value }} style={{ width: '23%', paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: y === value ? theme.accentFill : line(0.07) }}>
                      <T k="headline" style={{ fontSize: 13, color: y === value ? '#fff' : colors.ink, fontVariant: ['tabular-nums'] }}>{label(y)}</T>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
