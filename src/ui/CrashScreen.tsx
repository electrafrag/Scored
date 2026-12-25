import React from 'react';
import { Pressable, Text, View } from 'react-native';

/** Last-resort screen. Plain components and fixed colours, so it works even when theming or fonts are what failed. */
export function CrashScreen({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#06050C', justifyContent: 'center', padding: 28, gap: 14 }}>
      <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700' }}>Something broke</Text>
      <Text style={{ color: '#B4B1C2', fontSize: 15, lineHeight: 22 }}>This screen could not be shown. Your follows and settings are safe.</Text>
      <Text selectable numberOfLines={4} style={{ color: '#7D7A8C', fontSize: 12 }}>{error.message}</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ alignSelf: 'flex-start', backgroundColor: '#fff', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 22 }}>
        <Text style={{ color: '#06050C', fontWeight: '600' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
