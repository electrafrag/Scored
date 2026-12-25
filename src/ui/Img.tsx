import React, { useState } from 'react';
import { line } from '@/theme/tokens';
import { PixelRatio, View, StyleProp, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { T } from './Text';
import { PhotoSport, WIKI_UA, usePlayerPhoto } from '@/data/photos';

/** ESPN ships lighter logo artwork for dark backgrounds; dark red and navy crests are unreadable without it. */
const darkVariant = (u: string) => (/\/i\/(teamlogos|leaguelogos)\/[^/]+\/500\//.test(u) ? u.replace('/500/', '/500-dark/') : null);

/** ESPN article photos are far larger than a thumbnail; its image service can send a small crop. */
export function thumb(uri: string, px: number) {
  const m = /^https?:\/\/a\.espncdn\.com(\/(?:photo|media)\/[^?]+)/.exec(uri);
  if (!m) return uri;
  const side = Math.round(PixelRatio.getPixelSizeForLayoutSize(px));
  return `https://a.espncdn.com/combiner/i?img=${m[1]}&w=${side}&h=${side}&scale=crop`;
}

type ImgProps = {
  uri?: string | null;
  fallback?: string | null;
  size: number;
  round?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
  fit?: 'contain' | 'cover';
  top?: boolean; // keep the top of a portrait (the face) when cropping
  onFail?: (url: string) => void;
};

/** Remote image (logo / photo) with fallbacks, ending in initials so nothing is ever blank. */
export function Img({ uri, fallback, size, round, label, style, fit = 'contain', top, onFail }: ImgProps) {
  const radius = round ? size / 2 : size * 0.22;
  const [bad, setBad] = useState<string[]>([]);
  const src = [uri, fallback].flatMap((u) => (u ? [darkVariant(u), u] : [])).find((u): u is string => !!u && !bad.includes(u));
  if (src) {
    return (
      <View style={[{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: round ? line(0.08) : 'transparent' }, style]}>
        <Image
          source={src.includes('wikimedia.org') ? { uri: src, headers: { 'User-Agent': WIKI_UA } } : { uri: src }}
          style={{ width: size, height: size }}
          contentFit={fit}
          contentPosition={top ? 'top' : 'center'}
          transition={120}
          cachePolicy="memory-disk"
          recyclingKey={src}
          onError={() => {
            setBad((b) => (b.includes(src) ? b : [...b, src]));
            onFail?.(src);
          }}
        />
      </View>
    );
  }
  const initials = (label ?? '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: line(0.09), alignItems: 'center', justifyContent: 'center' }, style]}>
      <T k="caption" style={{ fontSize: size * 0.34, lineHeight: size * 0.46 }}>{initials}</T>
    </View>
  );
}

/** A player's face: the feed's own headshot when it has one, otherwise a checked Wikipedia photo. */
export function PlayerImg({ name, lookup, direct, sport = 'football', age, size, style, wait }: {
  name: string;
  lookup?: string; // article title to try, when it differs from the display name
  direct?: string | null;
  sport?: PhotoSport;
  age?: number | null;
  size: number;
  style?: StyleProp<ViewStyle>;
  wait?: boolean; // the feed's headshot is still loading, so do not search yet
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const need = !wait && (!direct || failed === direct);
  const found = usePlayerPhoto(need ? lookup ?? name : null, sport, age);
  return <Img uri={direct} fallback={found} label={name} size={size} round fit="cover" top style={style} onFail={(u) => u === direct && setFailed(direct)} />;
}
