// The building blocks of the Customize screens, so every page lines up the same way.
import React from 'react';
import { Switch, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme, rgba } from '@/theme/theme';
import { colors, font } from '@/theme/tokens';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';

export const input = { color: colors.ink, fontFamily: font.medium, fontSize: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.07)' } as const;

/** A titled card of rows with hairlines between them. */
export function Group({ title, note, children }: { title?: string; note?: string; children: React.ReactNode }) {
  const rows = React.Children.toArray(children);
  return (
    <View style={{ marginTop: 22 }}>
      {title ? <T k="micro" style={{ marginBottom: 10, marginLeft: 6 }}>{title}</T> : null}
      <Glass variant="frost" radius={22}>
        {rows.map((row, i) => (
          <View key={i} style={{ borderTopWidth: i ? 0.5 : 0, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 14 }}>{row}</View>
        ))}
      </Glass>
      {note ? <T k="caption" style={{ marginTop: 8, marginHorizontal: 6 }}>{note}</T> : null}
    </View>
  );
}

export function IconBadge({ Icon }: { Icon: any }) {
  const theme = useTheme();
  return (
    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: rgba(theme.accent, 0.28), alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={19} color="#fff" strokeWidth={2} />
    </View>
  );
}

export function NavRow({ Icon, title, detail, onPress }: { Icon?: any; title: string; detail?: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {Icon ? <IconBadge Icon={Icon} /> : null}
        <View style={{ flex: 1 }}>
          <T k="headline">{title}</T>
          {detail ? <T k="caption" numberOfLines={1}>{detail}</T> : null}
        </View>
        <ChevronRight size={18} color={colors.inkFaint} />
      </View>
    </Press>
  );
}

export function ToggleRow({ title, detail, value, onChange }: { title: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1 }}>
        <T k="headline">{title}</T>
        {detail ? <T k="caption">{detail}</T> : null}
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: theme.accent, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
    </View>
  );
}

/** Equal-width choices in one track. */
export function Segmented<V extends string | number>({ label, items, value, onChange }: { label: string; items: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <T k="headline">{label}</T>
      <View style={{ flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.28)' }}>
        {items.map((it) => {
          const on = it.id === value;
          return (
            <Press key={String(it.id)} haptic={false} style={{ flex: 1 }} accessibilityState={{ selected: on }} onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(it.id); }}>
              <View style={{ paddingVertical: 9, borderRadius: 11, alignItems: 'center', backgroundColor: on ? theme.accent : 'transparent' }}>
                <T k="caption" numberOfLines={1} style={{ color: on ? '#fff' : colors.inkDim }}>{it.label}</T>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export function Button({ label, onPress, quiet }: { label: string; onPress: () => void; quiet?: boolean }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} accessibilityRole="button">
      <View style={{ paddingHorizontal: 18, paddingVertical: 11, borderRadius: 999, alignItems: 'center', backgroundColor: quiet ? 'rgba(255,255,255,0.09)' : theme.accent }}>
        <T k="caption" style={{ color: '#fff' }}>{label}</T>
      </View>
    </Press>
  );
}
