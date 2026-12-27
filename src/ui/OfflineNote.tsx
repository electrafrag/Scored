import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useOfflineSince } from '@/data/offline';
import { colors } from '@/theme/tokens';
import { T } from './Text';

/** A small pill at the top while saved data is being shown, so old scores never pass for current ones. */
export function OfflineNote() {
  const since = useOfflineSince();
  const { top } = useSafeAreaInsets();
  if (!since) return null;
  const at = new Date(since).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: top + 2, left: 0, right: 0, alignItems: 'center' }}>
      <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(20,16,30,0.94)' }}>
        <WifiOff size={13} color={colors.warn} />
        <T k="caption" style={{ color: '#fff' }}>Offline. Saved data from {at}</T>
      </View>
    </View>
  );
}
