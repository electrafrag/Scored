/** The last answer of each screen, in memory, so going back to a page shows it at once. */
type Kept = { t: number; v: unknown };
const MAX = 60;
const store = new Map<string, Kept>();
const running = new Map<string, Promise<void>>();

export const kept = (key?: string): Kept | undefined => (key ? store.get(key) : undefined);

export function keep(key: string, v: unknown) {
  store.delete(key);
  store.set(key, { t: Date.now(), v });
  if (store.size > MAX) store.delete(store.keys().next().value!);
}

export const forget = () => store.clear();

/** Starts loading a page before it is opened, unless there is a recent answer already. */
export function prime(key: string, load: () => Promise<unknown>, maxAge = 20_000) {
  const hit = store.get(key);
  if (running.has(key) || (hit && Date.now() - hit.t < maxAge)) return;
  running.set(
    key,
    load().then((v) => keep(key, v), () => {}).finally(() => running.delete(key)),
  );
}
