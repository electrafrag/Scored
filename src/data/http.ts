import { setOfflineSince } from './offline';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** What a failed request means for the person using the app. */
const explain = (status: number) =>
  status === 404 ? 'The data source has nothing published for this yet.'
  : status === 401 || status === 403 ? 'The data source refused the request. Try again in a few minutes.'
  : status === 429 ? 'Too many requests. Wait a minute, then try again.'
  : status >= 500 ? 'The data source is having problems. Try again shortly.'
  : `The data source could not answer (code ${status}).`;

// The same address asked for twice at once is downloaded once.
const flying = new Map<string, Promise<any>>();

export function getJson<T = any>(url: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  if (init) return request<T>(url, init, timeoutMs);
  let run = flying.get(url);
  if (!run) {
    run = request<T>(url, undefined, timeoutMs)
      // one quick second try rides out a dropped connection or a provider hiccup
      .catch((e) => (e instanceof Retryable ? wait(600).then(() => request<T>(url, undefined, timeoutMs)) : Promise.reject(e)))
      .finally(() => flying.delete(url));
    flying.set(url, run);
  }
  return run;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
class Retryable extends HttpError {}

async function request<T>(url: string, init: RequestInit | undefined, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new (res.status >= 500 ? Retryable : HttpError)(res.status, explain(res.status));
    const body = (await res.json()) as T;
    setOfflineSince(null);
    return body;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('The data source took too long to answer. Try again.');
    if (e instanceof TypeError) throw new Retryable(0, 'No connection. Check your internet and try again.');
    throw e;
  } finally {
    clearTimeout(t);
  }
}
