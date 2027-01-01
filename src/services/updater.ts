import * as Application from 'expo-application';
import * as FS from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';
import { getJson } from '@/data/http';

export const REPO = 'electrafrag/Scored';

export type UpdateInfo = { tag: string; build: number; url: string; notes: string };

export const currentBuild = () => Number(Application.nativeBuildVersion ?? 0) || 0;

/** Latest GitHub release whose tag ends in a build number higher than the installed build. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  const rel = await getJson(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
  const build = Number(String(rel?.tag_name ?? '').split('.').pop());
  const asset = (rel?.assets ?? []).find((a: any) => String(a.name).endsWith(Platform.OS === 'ios' ? '.ipa' : '.apk'));
  if (!asset || !Number.isFinite(build) || build <= currentBuild()) return null;
  return { tag: rel.tag_name, build, url: asset.browser_download_url, notes: rel.body ?? '' };
}

/** Android downloads the APK and opens the installer. An iPhone cannot install from inside an app, so it gets the download page. */
export async function installUpdate(u: UpdateInfo, onProgress?: (p: number) => void) {
  if (Platform.OS !== 'android') return Linking.openURL(`https://github.com/${REPO}/releases/latest`).then(() => {});
  const dest = `${FS.cacheDirectory}Scored-${u.build}.apk`;
  const dl = FS.createDownloadResumable(u.url, dest, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) onProgress?.(p.totalBytesWritten / p.totalBytesExpectedToWrite);
  });
  const res = await dl.downloadAsync();
  if (!res || res.status !== 200) throw new Error('Download failed. Try again.');
  const uri = await FS.getContentUriAsync(res.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: uri,
    flags: 1 | 0x10000000, // GRANT_READ_URI_PERMISSION | NEW_TASK
    type: 'application/vnd.android.package-archive',
  });
}
