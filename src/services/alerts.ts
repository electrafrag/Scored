import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { Platform } from 'react-native';
import { matchesFor } from '@/data/espn';
import { addNotice, getState, hydrate } from '@/state/store';
import { readJson, writeJson } from '@/data/storage';

const TASK = 'scored-follow-alerts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function setupNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('match-alerts', {
      name: 'Match alerts',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#8B5CF6',
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (!cur.granted && cur.canAskAgain) await Notifications.requestPermissionsAsync();
}

async function notify(title: string, body: string, id: string) {
  addNotice(title, body, id);
  // with live alerts on, the Android service already shows this one
  if (getState().liveAlerts && Platform.OS === 'android') return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: Platform.OS === 'android' ? { channelId: 'match-alerts' } : null }).catch(() => {});
}

type Seen = Record<string, { h: number | null; a: number | null; status: string }>;

/** Compare the followed teams' matches with what we last saw and raise alerts for goals, kick-offs and full time. */
export async function checkFollowed(): Promise<number> {
  const s = getState();
  const names = new Set(s.favTeams.map((t) => t.name.toLowerCase()));
  if (!names.size) return 0;
  const seen = (await readJson<Seen>('scored:seen')) ?? {};
  const matches = await matchesFor('football', new Date()).catch(() => []);
  let raised = 0;
  for (const m of matches) {
    if (!names.has(m.home.name.toLowerCase()) && !names.has(m.away.name.toLowerCase())) continue;
    const prev = seen[m.id];
    const line = `${m.home.name} ${m.homeScore ?? 0} - ${m.awayScore ?? 0} ${m.away.name}`;
    if (prev) {
      if (s.alerts.kickoff && prev.status === 'scheduled' && m.status === 'live') {
        await notify('Kick-off', `${m.home.name} v ${m.away.name}`, `${m.id}-ko`);
        raised++;
      }
      // before kick-off there is no score, which counts as 0-0: a match that starts is not a goal
      const [wasH, wasA, h, a] = [prev.h ?? 0, prev.a ?? 0, m.homeScore ?? 0, m.awayScore ?? 0];
      if (s.alerts.goals && (wasH !== h || wasA !== a) && m.status !== 'scheduled') {
        await notify(h < wasH || a < wasA ? 'Score corrected' : 'Goal', line, `${m.id}-${h}-${a}`);
        raised++;
      }
      if (s.alerts.final && prev.status !== 'finished' && m.status === 'finished') {
        await notify('Full time', line, `${m.id}-ft`);
        raised++;
      }
    }
    seen[m.id] = { h: m.homeScore, a: m.awayScore, status: m.status };
  }
  await writeJson('scored:seen', seen);
  return raised;
}

TaskManager.defineTask(TASK, async () => {
  try {
    await hydrate(); // the phone may run this with no screen open, so nothing else has read the follows yet
    await checkFollowed();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundAlerts() {
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
  if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
    await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
  }
}
