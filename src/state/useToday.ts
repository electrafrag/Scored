import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/** Today's date as year*10000+month*100+day. Changes when the app comes back after midnight, so "today" is never yesterday. */
const now = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
let today = now();
const subs = new Set<() => void>();
const check = () => {
  const n = now();
  if (n === today) return;
  today = n;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  const app = AppState.addEventListener('change', (s) => s === 'active' && check());
  const timer = setInterval(check, 60_000);
  return () => { subs.delete(f); app.remove(); clearInterval(timer); };
};
export const useToday = () => useSyncExternalStore(subscribe, () => today);
