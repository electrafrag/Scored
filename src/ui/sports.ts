import { Bike, CircleDot, Disc3, Flag, Target } from 'lucide-react-native';
import type { Sport } from '@/data/types';

/** One icon and colour per sport, the same everywhere. */
export const SPORT_LOOK: Record<Sport, { Icon: typeof Flag; tint: string }> = {
  football: { Icon: CircleDot, tint: '#22C55E' },
  basketball: { Icon: Disc3, tint: '#F97316' },
  f1: { Icon: Flag, tint: '#EF4444' },
  motogp: { Icon: Bike, tint: '#A855F7' },
  tennis: { Icon: Target, tint: '#EAB308' },
};
