import { NativeModules, Platform } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { Match } from '@/data/types';
import { getState } from '@/state/store';

type Native = {
  sync(teams: string, live: boolean, goals: boolean, kickoff: boolean, final: boolean): void;
  pinWidget(): Promise<boolean>;
  addEvent(title: string, place: string, begin: number, end: number): Promise<boolean>;
};

/** The Android module behind the widget and the live alerts; absent on iPhone. */
export const native: Native | null = Platform.OS === 'android' ? ((NativeModules.ScoredNative as Native) ?? null) : null;

export function syncNative() {
  const s = getState();
  native?.sync(JSON.stringify(s.favTeams.map((t) => t.name)), s.liveAlerts, s.alerts.goals, s.alerts.kickoff, s.alerts.final);
}

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);

/** Puts one match in the phone's calendar: the calendar app on Android, a calendar file on iPhone. */
export async function addToCalendar(m: Match): Promise<boolean> {
  const title = `${m.home.name} v ${m.away.name}`;
  const end = m.kickoff + 2 * 3600_000;
  if (native) return native.addEvent(title, m.venue ?? '', m.kickoff, end);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Scored//EN', 'BEGIN:VEVENT', `UID:${m.id}@scored`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(m.kickoff)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escape(title)}`, `LOCATION:${escape(m.venue ?? '')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const file = `${FS.cacheDirectory}match-${m.id}.ics`;
  await FS.writeAsStringAsync(file, ics);
  await Sharing.shareAsync(file, { mimeType: 'text/calendar', UTI: 'com.apple.ical.ics' });
  return true;
}
