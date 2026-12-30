/**
 * Returns `next`, but with every part that did not change taken from `prev`. A poll that brings back
 * the same forty matches and one new score then changes one object, so only that row redraws.
 */
export function share<T>(prev: unknown, next: T): T {
  if (Object.is(prev, next)) return next;
  if (Array.isArray(next)) {
    if (!Array.isArray(prev)) return next;
    // lists of records are matched by id, so a match moving up the list is still recognised
    const byId = new Map(prev.filter((x) => x && typeof x === 'object' && 'id' in x).map((x: any) => [x.id, x]));
    let same = prev.length === next.length;
    const out = next.map((x: any, i) => {
      const old = x && typeof x === 'object' && x.id != null && byId.has(x.id) ? byId.get(x.id) : prev[i];
      const v = share(old, x);
      if (v !== prev[i]) same = false;
      return v;
    });
    return (same ? prev : out) as T;
  }
  if (plain(prev) && plain(next)) {
    const a = prev as Record<string, unknown>;
    const b = next as Record<string, unknown>;
    const keys = Object.keys(b);
    let same = Object.keys(a).length === keys.length;
    const out: Record<string, unknown> = {};
    for (const k of keys) {
      out[k] = share(a[k], b[k]);
      if (!(k in a) || out[k] !== a[k]) same = false;
    }
    return (same ? prev : out) as T;
  }
  return next;
}

const plain = (v: unknown) => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
