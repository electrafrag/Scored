import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { circuitPhoto } from '@/data/circuitPhoto';
import { f1Circuit } from '@/data/circuits';
import { WIKI_UA } from '@/data/photos';
import { motoHistory, type Race, type Series } from '@/data/racing';
import { useAsync } from '@/state/useAsync';
import { useTheme } from '@/theme/theme';
import { colors, line } from '@/theme/tokens';
import { PlayerImg } from './Img';
import { T } from './Text';

const panel = { borderRadius: 22, backgroundColor: 'rgba(12,10,22,0.66)', borderWidth: 0.5, borderColor: line(0.1), overflow: 'hidden' } as const;
const word = (s?: string) => (s ? s[0] + s.slice(1).toLowerCase() : undefined);

function Record({ label, value, who }: { label: string; value: string; who?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 0.5, borderColor: line(0.08) }}>
      {who ? <PlayerImg name={who} sport="f1" size={38} /> : null}
      <View style={{ flex: 1 }}>
        <T k="caption" style={{ fontSize: 11 }}>{label}</T>
        {who ? <T k="headline" numberOfLines={1} style={{ fontSize: 14, color: '#fff' }}>{who}</T> : null}
      </View>
      <T k="headline" style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, color: '#fff' }}>{value}</T>
    </View>
  );
}

/** Everything about the track: a photograph, its shape, the numbers and the records. */
export function CircuitCard({ series, year, race, part }: { series: Series; year: number; race: Race; part: 'track' | 'records' }) {
  const theme = useTheme();
  const f1 = series === 'f1' ? f1Circuit(year, race.round) : null;
  const name = f1?.c.name ?? race.place.split(',')[0];
  const photo = useAsync(() => circuitPhoto(name), [name]);
  const past = useAsync(() => (series === 'motogp' && part === 'records' ? motoHistory(year, name) : Promise.resolve([])), [series, year, name, part]);
  const facts: [string, string | number | undefined][] = f1
    ? [['Lap', f1.km ? `${f1.km} km` : undefined], ['Turns', f1.turns], ['Race laps', f1.laps], ['Direction', word(f1.c.direction?.replace('_', '-'))], ['First race', f1.c.first ?? undefined], ['Races held', f1.c.held || undefined]]
    : [];
  return (
    <View style={{ gap: 8 }}>
      {part === 'track' ? (
      <View style={panel}>
        {photo.data ? (
          <View>
            <Image source={{ uri: photo.data.url, headers: { 'User-Agent': WIKI_UA } }} style={{ width: '100%', height: 180 }} contentFit="cover" transition={150} cachePolicy="memory-disk" />
            <T k="caption" numberOfLines={1} style={{ fontSize: 9, paddingHorizontal: 14, paddingTop: 5 }}>Photo: {photo.data.credit}</T>
          </View>
        ) : null}
        <T k="headline" style={{ fontSize: 16, color: '#fff', paddingHorizontal: 14, paddingTop: 10 }}>{name}</T>
        <T k="caption" style={{ paddingHorizontal: 14, paddingBottom: 10 }}>{f1?.c.place ?? race.place}</T>
        {f1?.map ? (
          <View style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Svg width={240} height={200} viewBox={f1.map.box}>
              <Path d={f1.map.d} fill="none" stroke={theme.accent} strokeWidth={26} strokeLinejoin="round" strokeOpacity={0.45} />
              <Path d={f1.map.d} fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinejoin="round" />
            </Svg>
          </View>
        ) : null}
        {facts.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 10, rowGap: 12 }}>
            {facts.filter(([, v]) => v).map(([l, v]) => (
              <View key={l} style={{ width: '33.33%', alignItems: 'center' }}>
                <T k="num" style={{ fontSize: 17, color: '#fff' }}>{v}</T>
                <T k="caption" style={{ fontSize: 10 }}>{l}</T>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      ) : null}
      {part === 'records' && f1 && (f1.lap || f1.quali || f1.c.wins) ? (
        <View style={panel}>
          <T k="headline" style={{ fontSize: 14, color: '#fff', padding: 14 }}>Records</T>
          {f1.lap ? <Record label={`Fastest race lap on this layout, ${f1.lap[2]}`} value={f1.lap[0]} who={f1.lap[1]} /> : null}
          {f1.quali ? <Record label={`Fastest qualifying lap on this layout, ${f1.quali[2]}`} value={f1.quali[0]} who={f1.quali[1]} /> : null}
          {f1.c.wins ? f1.c.wins[1].map((n) => <Record key={n} label="Most wins here" value={String(f1.c.wins![0])} who={n} />) : null}
          {f1.c.poles ? f1.c.poles[1].map((n) => <Record key={n} label="Most times fastest in qualifying" value={String(f1.c.poles![0])} who={n} />) : null}
        </View>
      ) : null}
      {part === 'records' && f1?.c.winners.length ? (
        <View style={panel}>
          <T k="headline" style={{ fontSize: 14, color: '#fff', padding: 14 }}>Recent winners here</T>
          {f1.c.winners.map(([y, n]) => <Record key={y + n} label={String(y)} value="" who={n} />)}
        </View>
      ) : null}
      {past.data?.length ? (
        <View style={panel}>
          <T k="headline" style={{ fontSize: 14, color: '#fff', padding: 14 }}>Recent winners here</T>
          {past.data.map((w) => <Record key={w.year} label={`${w.year}, ${w.team}`} value={w.time} who={w.name} />)}
        </View>
      ) : part === 'records' && series === 'motogp' ? <T k="caption" style={{ color: colors.inkDim, padding: 6 }}>{past.loading ? 'Loading past winners...' : 'No past winners found for this circuit.'}</T> : null}
    </View>
  );
}
