import * as Haptics from 'expo-haptics';
import { getState } from '@/state/store';

export type Tap = 'select' | 'light' | 'heavy' | 'success' | 'error';

/** Every buzz goes through here, so the setting is honoured everywhere. */
export function tap(kind: Tap = 'select') {
  const level = getState().haptics;
  if (level === 'off' || (level === 'light' && kind === 'select')) return;
  const run =
    kind === 'select' ? Haptics.selectionAsync()
    : kind === 'light' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : kind === 'heavy' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
    : Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  run.catch(() => {});
}
