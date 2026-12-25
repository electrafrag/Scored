import React from 'react';
import { View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { colors } from '@/theme/tokens';
import { T } from './Text';

/** Shown above data that could not be refreshed, so old scores are never mistaken for current ones. */
export function StaleNote({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 }}>
      <WifiOff size={14} color={colors.warn} />
      <T k="caption" style={{ flex: 1, color: colors.warn }}>Not up to date. {error}</T>
    </View>
  );
}
