import React, { useRef, useState } from 'react';
import { Modal, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, Text as SText } from 'react-native-svg';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '@/theme/theme';
import { Press } from './Press';
import { T } from './Text';

export type CardData = { top: string; big: string; lines: string[]; foot?: string };

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** A picture of a result, drawn as vectors so it needs nothing from the network, then handed to the phone's share sheet. */
export function ShareCard({ data, onClose }: { data: CardData; onClose: () => void }) {
  const theme = useTheme();
  const size = Math.min(useWindowDimensions().width - 48, 420);
  const ref = useRef<Svg>(null);
  const [note, setNote] = useState('');
  const send = () => {
    (ref.current as unknown as { toDataURL: (cb: (b64: string) => void, o: object) => void })?.toDataURL(async (b64) => {
      try {
        const file = `${FS.cacheDirectory}scored-share.png`;
        await FS.writeAsStringAsync(file, b64, { encoding: FS.EncodingType.Base64 });
        await Sharing.shareAsync(file, { mimeType: 'image/png', dialogTitle: 'Share' });
      } catch {
        setNote('Could not share the picture.');
      }
    }, { width: 1080, height: 1080 });
  };
  const line = (text: string, y: number, font: number, weight: 'bold' | 'normal', opacity = 1) => (
    <SText x={540} y={y} fontSize={font} fontWeight={weight} fill="#FFFFFF" fillOpacity={opacity} textAnchor="middle">{text}</SText>
  );
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Pressable style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} onPress={onClose} accessibilityLabel="Close" />
        <Svg ref={ref} width={size} height={size} viewBox="0 0 1080 1080">
          <Defs>
            <LinearGradient id="share" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={theme.colors[0]} />
              <Stop offset="1" stopColor={theme.colors[1]} />
            </LinearGradient>
          </Defs>
          <Rect width="1080" height="1080" fill="#0A0912" />
          <Rect width="1080" height="1080" fill="url(#share)" opacity={0.5} />
          {line(cut(data.top, 40), 170, 46, 'normal', 0.8)}
          {line(data.big, 520, data.big.length > 5 ? 190 : 250, 'bold')}
          {data.lines.slice(0, 4).map((t, i) => <React.Fragment key={i}>{line(cut(t, 34), 660 + i * 72, 52, 'bold', 0.95)}</React.Fragment>)}
          {line(data.foot ?? 'Scored', 1010, 40, 'bold', 0.65)}
        </Svg>
        <Press onPress={send}>
          <View style={{ paddingVertical: 13, paddingHorizontal: 44, borderRadius: 999, backgroundColor: theme.accent }}>
            <T k="headline" style={{ color: '#fff' }}>Share</T>
          </View>
        </Press>
        {note ? <T k="caption" style={{ color: '#fff' }}>{note}</T> : null}
      </View>
    </Modal>
  );
}
