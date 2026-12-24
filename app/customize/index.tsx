import React from 'react';
import { useRouter } from 'expo-router';
import { Archive, Bookmark, Database, Gauge, Layers, LayoutList, Palette, Sparkles } from 'lucide-react-native';
import { useStore } from '@/state/store';
import { ANIMS } from '@/theme/theme';
import { SECTION_LABEL } from '@/theme/look';
import { Screen } from '@/ui/Screen';
import { Group, NavRow } from '@/ui/settings';

export default function Customize() {
  const r = useRouter();
  const anim = useStore((s) => s.anim);
  const style = useStore((s) => s.surface.style);
  const own = useStore((s) => Object.keys(s.overrides).length);
  const home = useStore((s) => s.home);
  const saved = useStore((s) => s.presets.length);
  const open = (path: string) => () => r.push(path as never);
  const visible = home.sections.filter((x) => !x.hidden).map((x) => SECTION_LABEL[x.id]);

  return (
    <Screen title="Customize" back>
      <Group title="Look">
        <NavRow Icon={Palette} title="Colours and background" detail={`${ANIMS.find((a) => a.id === anim)?.label} background`} onPress={open('/customize/theme')} />
        <NavRow Icon={Layers} title="Cards and glass" detail={`${style === 'auto' ? 'Scored' : style[0].toUpperCase() + style.slice(1)} style${own ? `, ${own} custom` : ''}`} onPress={open('/customize/cards')} />
        <NavRow Icon={Bookmark} title="Presets" detail={saved ? `${saved} saved` : 'Liquid Glass, Minimal, Classic, Performance'} onPress={open('/customize/presets')} />
      </Group>
      <Group title="Layout and feel">
        <NavRow Icon={LayoutList} title="Home screen" detail={visible.join(', ') || 'Everything hidden'} onPress={open('/home-editor')} />
        <NavRow Icon={Sparkles} title="Motion" detail="Transitions, speed, reduced motion" onPress={open('/customize/motion')} />
        <NavRow Icon={Gauge} title="Performance" detail="Trade effects for smoothness" onPress={open('/customize/performance')} />
      </Group>
      <Group title="Your data">
        <NavRow Icon={Database} title="Data and cache" detail="API key, saved pages" onPress={open('/customize/data')} />
        <NavRow Icon={Archive} title="Backup and reset" detail="Share or restore your settings" onPress={open('/customize/backup')} />
      </Group>
    </Screen>
  );
}
