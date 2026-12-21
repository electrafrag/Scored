import React, { useState } from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { T } from './Text';

/** Remote image (logo / headshot) with an initials fallback so nothing is ever blank. */
export function Img({ uri, size, round, label, style, fit = 'contain' }: { uri?: string | null; size: number; round?: boolean; label?: string; style?: StyleProp<ViewStyle>; fit?: 'contain' | 'cover' }) {
  const radius = round ? size / 2 : size * 0.22;
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return (
      <View style={[{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: round ? 'rgba(255,255,255,0.08)' : 'transparent' }, style]}>
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit={fit} transition={220} recyclingKey={uri} onError={() => setFailed(true)} />
      </View>
    );
  }
  const initials = (label ?? '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: 'rgba(255,255,255,0.09)', alignItems: 'center', justifyContent: 'center' }, style]}>
      <T k="caption" style={{ fontSize: size * 0.34 }}>{initials}</T>
    </View>
  );
}
