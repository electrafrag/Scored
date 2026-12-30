import React from 'react';
import { View } from 'react-native';
import { Check } from 'lucide-react-native';
import { patch, useStore } from '@/state/store';
import { line } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';

const ACCENTS = ['#3B82F6', '#22D3EE', '#10B981', '#84CC16', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#A855F7', '#6366F1'];

/** The colour of buttons and highlights, apart from the background colours. */
export function AccentPicker() {
  const accent = useStore((s) => s.accent);
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {ACCENTS.map((c) => (
          <Press key={c} onPress={() => patch({ accent: c })} accessibilityLabel={`Accent ${c}`} accessibilityState={{ selected: accent === c }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: accent === c ? line(0.9) : 'transparent' }}>
              {accent === c ? <Check size={18} color="#fff" strokeWidth={2.6} /> : null}
            </View>
          </Press>
        ))}
      </View>
      <Press onPress={() => patch({ accent: null })} style={{ marginTop: 12, marginHorizontal: 4 }}>
        <T k="caption">{accent ? 'Match the background colours instead' : 'Following your background colours'}</T>
      </Press>
    </View>
  );
}
