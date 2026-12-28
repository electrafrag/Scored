import React from 'react';
import { Heart } from 'lucide-react-native';
import { Glass } from './Glass';
import { Press } from './Press';
import { T } from './Text';
import { Beat } from './Motion';
import { colors } from '@/theme/tokens';

/** Follow / following toggle. `compact` shows only the heart, for headers. */
export function FollowButton({ on, onPress, compact }: { on: boolean; onPress: () => void; compact?: boolean }) {
  return (
    <Press onPress={onPress} hitSlop={8} accessibilityLabel={on ? 'Unfollow' : 'Follow'}>
      <Glass variant="flat" radius={999} tint={on ? 'accent' : undefined} contentStyle={compact ? { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } : { paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <Beat on={on} size={1.45}>
          <Heart size={compact ? 18 : 14} color={on ? '#fff' : colors.ink} fill={on ? '#fff' : 'transparent'} />
        </Beat>
        {compact ? null : <T k="caption" style={{ color: on ? '#fff' : colors.ink }}>{on ? 'Following' : 'Follow'}</T>}
      </Glass>
    </Press>
  );
}
