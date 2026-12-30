import React from 'react';
import type { ViewStyle } from 'react-native';
import { useStore, type BlackPage } from '@/state/store';
import { useTheme } from '@/theme/theme';
import { MatchBackdrop, matchBase } from './MatchBackdrop';

export type Tint = readonly [string, string];

const COMPETITIONS: Record<string, Tint> = {
  'esp.1': ['#EE2A30', '#B5121B'], 'eng.1': ['#8B3FD1', '#5B1076'], 'eng.2': ['#2563EB', '#0F2F6B'], 'ita.1': ['#1D6FE0', '#0A2A6B'],
  'ger.1': ['#D20515', '#8A0010'], 'fra.1': ['#1E4DB7', '#9BBF1E'], 'uefa.champions': ['#2250D8', '#1B1F7A'], 'uefa.europa': ['#F26A1B', '#8A3206'],
  'uefa.europa.conf': ['#19B56A', '#0A5C36'], 'ned.1': ['#F36C21', '#1E3A8A'], 'por.1': ['#0E8A4A', '#B91C1C'], 'gre.1': ['#1D6FE0', '#0B3A82'],
  'tur.1': ['#E30A17', '#7F0008'],
};
export const competitionTint = (slug: string): Tint | undefined => COMPETITIONS[slug];
export const F1_TINT: Tint = ['#E10600', '#7A0300'];
export const MOTOGP_TINT: Tint = ['#D0021B', '#3A3A3A'];

/**
 * What a page needs to be drawn black with the background in its own colours at the top.
 * Empty when the reader has switched that off, so the page shows the app background.
 */
export function usePageLook(page: BlackPage, tint?: Tint, height = 340, style?: ViewStyle) {
  const on = useStore((s) => s.black[page]);
  const theme = useTheme();
  if (!on) return { background: undefined, behind: undefined };
  return { background: matchBase(), behind: <MatchBackdrop home={tint?.[0] ?? theme.colors[0]} away={tint?.[1] ?? theme.colors[1]} height={height} style={style} /> };
}
