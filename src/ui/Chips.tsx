import React from 'react';
import { ScrollView, View } from 'react-native';
import { Press } from './Press';
import { T } from './Text';
import { Glass } from './Glass';
import { colors } from '@/theme/tokens';

/** Horizontal selector. The active chip is lit from within by the violet ambient colour. */
export function Chips<V extends string | number>({ items, value, onChange }: { items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 18 }} style={{ flexGrow: 0 }}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Press key={String(it.id)} onPress={() => onChange(it.id)}>
            <Glass variant="flat" radius={999} tint={on ? 'rgba(139,92,246,0.55)' : 'rgba(18,15,34,0.5)'} contentStyle={{ paddingHorizontal: 16, paddingVertical: 9 }}>
              <T k="caption" style={{ color: on ? '#fff' : colors.inkDim }}>{it.label}</T>
            </Glass>
          </Press>
        );
      })}
    </ScrollView>
  );
}

export function Pill({ text, color = colors.violetSoft }: { text: string; color?: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: color + '2e' }}>
      <T k="micro" style={{ color, letterSpacing: 0.6 }}>{text}</T>
    </View>
  );
}
