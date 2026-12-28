import React from 'react';
import { Switch, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { colors, line } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';
import { Enter } from './Enter';

export function Group({ children }: { children: React.ReactNode }) {
  return (
    <Glass variant="frost" radius={22} contentStyle={{ paddingVertical: 4 }}>
      {React.Children.toArray(children).map((c, i) => (
        <Enter key={i} i={i} limit={8} style={{ borderTopWidth: i ? 0.5 : 0, borderColor: line(0.08) }}>{c}</Enter>
      ))}
    </Glass>
  );
}

type Props = { label: string; detail?: string; Icon?: any; onPress?: () => void; value?: boolean; onValue?: (v: boolean) => void };

/** One settings line: opens something, or holds a switch. */
export function SettingsRow({ label, detail, Icon, onPress, value, onValue }: Props) {
  const theme = useTheme();
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 16, minHeight: 56 }}>
      {Icon ? (
        <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accentFill }}>
          <Icon size={18} color="#fff" />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T k="headline" style={{ fontSize: 14 }}>{label}</T>
        {detail ? <T k="caption">{detail}</T> : null}
      </View>
      {onValue ? <Switch value={value} onValueChange={onValue} trackColor={{ true: theme.accent, false: line(0.15) }} thumbColor="#fff" /> : onPress ? <ChevronRight size={17} color={colors.inkFaint} /> : null}
    </View>
  );
  return onPress ? <Press onPress={onPress} scale={0.99} accessibilityRole="button">{row}</Press> : row;
}
