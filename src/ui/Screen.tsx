import React from 'react';
import { RefreshControl, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Press } from './Press';
import { Glass } from './Glass';
import { T } from './Text';
import { colors } from '@/theme/tokens';

export function BackButton() {
  const r = useRouter();
  return (
    <Press onPress={() => (r.canGoBack() ? r.back() : r.replace('/'))} haptic>
      <Glass variant="liquid" radius={22} interactive style={{ width: 44, height: 44 }} contentStyle={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 44 }}>
        <ChevronLeft size={22} color={colors.ink} strokeWidth={2.2} />
      </Glass>
    </Press>
  );
}

type Props = {
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  tabs?: boolean; // reserve room for the floating tab bar
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
};

export function Screen({ title, subtitle, back, right, children, refreshing, onRefresh, tabs, contentStyle, scroll = true }: Props) {
  const insets = useSafeAreaInsets();
  const head = (title || back) && (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 }}>
      {back && <BackButton />}
      <View style={{ flex: 1 }}>
        {title ? <T k={back ? 'title' : 'display'} numberOfLines={1}>{title}</T> : null}
        {subtitle ? <T k="caption" numberOfLines={1}>{subtitle}</T> : null}
      </View>
      {right}
    </View>
  );
  const pad = { paddingTop: insets.top + 14, paddingHorizontal: 18, paddingBottom: (tabs ? 118 : 32) + insets.bottom };
  if (!scroll) {
    return (
      <View style={[{ flex: 1 }, pad, contentStyle]}>
        {head}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[pad, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.violetSoft} progressBackgroundColor="#1b1636" /> : undefined}
    >
      {head}
      {children}
    </ScrollView>
  );
}

export function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 26 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4 }}>
        <T k="micro">{title}</T>
        {right}
      </View>
      {children}
    </View>
  );
}
