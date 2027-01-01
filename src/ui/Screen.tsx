import React from 'react';
import { RefreshControl, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { usePageLook } from './pageLook';
import { useCover } from './cover';
import { ChevronLeft } from 'lucide-react-native';
import { Press } from './Press';
import { Enter } from './Enter';
import { Glass } from './Glass';
import { T } from './Text';
import { colors, font } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

export function BackButton() {
  const r = useRouter();
  return (
    <Press onPress={() => (r.canGoBack() ? r.back() : r.replace('/'))} haptic>
      <Glass kind="nav" variant="liquid" radius={999} interactive style={{ width: 44, height: 44 }} contentStyle={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 44 }}>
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
  behind?: React.ReactNode; // drawn under the content, scrolling with it
  background?: string; // replaces the app background on this screen
};

export function ScreenHead({ title, subtitle, back, right }: Pick<Props, 'title' | 'subtitle' | 'back' | 'right'>) {
  if (!title && !back) return null;
  return (
    <Enter style={{ marginBottom: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {back && <BackButton />}
      <View style={{ flex: 1 }}>
        {title ? <T k={back ? 'title' : 'display'} numberOfLines={back ? 2 : 1} style={back ? { fontSize: 21, lineHeight: 25 } : undefined}>{title}</T> : null}
        {subtitle ? <T k="caption" numberOfLines={1}>{subtitle}</T> : null}
      </View>
      {right}
    </View>
    </Enter>
  );
}

export function useScreenPadding(tabs?: boolean) {
  const insets = useSafeAreaInsets();
  return { paddingTop: insets.top + 14, paddingHorizontal: 18, paddingBottom: (tabs ? 118 : 32) + insets.bottom };
}

export function Refresh({ refreshing, onRefresh, ...rest }: { refreshing?: boolean; onRefresh: () => void }) {
  const theme = useTheme();
  return <RefreshControl {...rest} refreshing={!!refreshing} onRefresh={onRefresh} tintColor={theme.accentSoft} colors={[theme.accent]} progressBackgroundColor={colors.sheet} />;
}

export function Screen(props: Props) {
  // pages that bring no look of their own get the shared one
  const shared = usePageLook('rest', undefined, 300);
  const { title, subtitle, back, right, children, refreshing, onRefresh, tabs, contentStyle, scroll = true } = props;
  const { behind, background } = 'background' in props ? props : shared;
  const pad = useScreenPadding(tabs);
  useCover(!!background);
  const head = <ScreenHead title={title} subtitle={subtitle} back={back} right={right} />;
  if (!scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: background }, pad, contentStyle]}>
        {behind}
        {head}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: background }}
      contentContainerStyle={[pad, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <Refresh refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
    >
      {behind}
      {head}
      {children}
    </ScrollView>
  );
}

export function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Enter i={1} style={{ marginTop: 28 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <T k="headline" style={{ fontSize: 18, lineHeight: 23, fontFamily: font.display, letterSpacing: -0.3 }}>{title}</T>
        {right}
      </View>
      {children}
    </Enter>
  );
}
