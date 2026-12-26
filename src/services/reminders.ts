import * as Notifications from 'expo-notifications';
import { setupNotifications } from './alerts';
import { getState, patch } from '@/state/store';

const LEAD = 15 * 60 * 1000;

/** Turns the reminder for one match on or off. Returns a message when it could not be set. */
export async function toggleReminder(match: { id: string; home: string; away: string; kickoff: number }): Promise<string | null> {
  const all = getState().reminders;
  const had = all[match.id];
  if (had) {
    await Notifications.cancelScheduledNotificationAsync(had).catch(() => {});
    const next = { ...getState().reminders };
    delete next[match.id];
    patch({ reminders: next });
    return null;
  }
  await setupNotifications();
  if (!(await Notifications.getPermissionsAsync()).granted) return 'Allow notifications for Scored in your phone settings first.';
  const when = Math.max(match.kickoff - LEAD, Date.now() + 5000);
  const id = await Notifications.scheduleNotificationAsync({
    content: { title: 'Starting soon', body: `${match.home} v ${match.away}` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'match-alerts' },
  });
  patch({ reminders: { ...getState().reminders, [match.id]: id } });
  return null;
}
