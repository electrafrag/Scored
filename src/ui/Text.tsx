import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { colors, font } from '@/theme/tokens';

type Kind = 'display' | 'title' | 'headline' | 'body' | 'caption' | 'micro' | 'num';
const kinds: Record<Kind, object> = {
  display: { fontFamily: font.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.8, color: colors.ink },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  headline: { fontFamily: font.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.15, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.inkDim },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: colors.inkDim },
  micro: { fontFamily: font.semibold, fontSize: 10, lineHeight: 13, letterSpacing: 1.1, color: colors.inkFaint, textTransform: 'uppercase' },
  num: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: colors.ink, fontVariant: ['tabular-nums'] },
};

export function T({ k = 'body', style, ...rest }: TextProps & { k?: Kind }) {
  return <RNText {...rest} style={StyleSheet.flatten([kinds[k], style])} />;
}
