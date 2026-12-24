import React from 'react';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useTheme } from '@/theme/theme';
import { colors } from '@/theme/tokens';
import { Press } from './Press';
import { T } from './Text';

/** Seasons, newest first. `spans` shows football-style years (2025-26). */
export function YearPicker({ from, to, value, onChange, spans }: { from: number; to: number; value: number; onChange: (y: number) => void; spans?: boolean }) {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {Array.from({ length: to - from + 1 }, (_, i) => to - i).map((y) => (
        <Press key={y} onPress={() => onChange(y)} scale={0.92}>
          <View style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 12, backgroundColor: y === value ? theme.accent : 'rgba(255,255,255,0.07)' }}>
            <T k="headline" style={{ fontSize: 13, color: y === value ? '#fff' : colors.inkDim }}>{spans ? `${y}-${String((y + 1) % 100).padStart(2, '0')}` : y}</T>
          </View>
        </Press>
      ))}
    </ScrollView>
  );
}
