import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { tr } from '@/i18n';
import { colors, font } from '@/theme/tokens';

type Kind = 'display' | 'title' | 'headline' | 'body' | 'caption' | 'micro' | 'num';
/** Built on every render so the text follows the light or dark palette. */
const kinds = (k: Kind): object => {
  switch (k) {
    case 'display': return { fontFamily: font.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.8, color: colors.ink };
    case 'title': return { fontFamily: font.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.4, color: colors.ink };
    case 'headline': return { fontFamily: font.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.15, color: colors.ink };
    case 'body': return { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: colors.inkDim };
    case 'caption': return { fontFamily: font.medium, fontSize: 12, lineHeight: 16, color: colors.inkDim };
    case 'micro': return { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, color: colors.inkFaint };
    case 'num': return { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: colors.ink, fontVariant: ['tabular-nums'] };
  }
};

export function T({ k = 'body', style, children, ...rest }: TextProps & { k?: Kind }) {
  // whole labels are looked up in the chosen language; names and numbers have no entry and pass through
  return <RNText {...rest} style={StyleSheet.flatten([kinds(k), style])}>{typeof children === 'string' ? tr(children) : children}</RNText>;
}
