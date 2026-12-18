import { MEDIA_ORIGINS } from '@/utils/urls';

import type { PublicationStage } from './art-frame';

type Confirmed = Exclude<PublicationStage, 'pending'> | 'ready';
export type Availability = PublicationStage | 'ready' | 'unavailable';
type Snapshot = { updatedAt: number; items: Record<string, unknown> };
const INTERVAL = 30_000;
const FRESH_FOR = 120_000;
const FUTURE_TOLERANCE = 60_000;
const PACKAGE_PATH = '/images/new/cosmicsignature/';

function fresh(updatedAt: number, at: number) {
  const age = at - updatedAt * 1000;
  return age <= FRESH_FOR && age >= -FUTURE_TOLERANCE;
}

/** Entries come from the generator, never from a wallet or an estimated queue length. */
export function parseSnapshot(raw: unknown, at: number): Snapshot | undefined {
  if (!raw || typeof raw !== 'object') return;
  const { version, updatedAt, items } = raw as Partial<Snapshot> & { version?: number };
  if (
    version !== 1 ||
    typeof updatedAt !== 'number' ||
    !Number.isSafeInteger(updatedAt) ||
    !items ||
    typeof items !== 'object' ||
    Array.isArray(items)
  )
    return;
  if (!fresh(updatedAt, at)) return;
  return { updatedAt, items };
}

export function readStage(snapshot: Snapshot | undefined, seed: string): Confirmed | undefined {
  const v = snapshot?.items[seed];
  if (v === 'queued' || v === 'rendering' || v === 'publishing' || v === 'ready') return v;
  return undefined;
}

export const packageRoot = (seed: string) => MEDIA_ORIGINS[0] + PACKAGE_PATH + seed;
const requestOptions = {
  cache: 'no-store',
  credentials: 'omit',
  referrerPolicy: 'no-referrer',
  redirect: 'error',
} as const;

async function readStatus() {
  for (const origin of MEDIA_ORIGINS.slice(0, 2)) {
    try {
      const url =
        origin + PACKAGE_PATH + 'generation-status.json?t=' + Math.floor(Date.now() / INTERVAL);
      const response = await fetch(url, { ...requestOptions, signal: AbortSignal.timeout(7000) });
      if (!response.ok) continue;
      const result = parseSnapshot(await response.json(), Date.now());
      if (result) return result;
    } catch {
      // An inaccessible or stale mirror cannot establish a render stage.
    }
  }
  return undefined;
}

/** Coalesce a wall of failed images into one small status read. A tab waking
 * from sleep never relies on a response from the previous polling window. */
let cached: { until: number; request: Promise<Snapshot | undefined> } | undefined;
const probes = new Map<string, Promise<Availability>>();

async function probe(seed: string): Promise<Availability> {
  let absent = false;
  for (const origin of MEDIA_ORIGINS.slice(0, 2)) {
    try {
      const url =
        origin +
        PACKAGE_PATH +
        seed +
        '/images/web/preview.webp?t=' +
        Math.floor(Date.now() / INTERVAL);
      const r = await fetch(url, {
        ...requestOptions,
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok && r.headers.get('content-type')?.startsWith('image/')) return 'ready';
      if (r.status === 404) absent = true;
    } catch {
      // A network error is not confirmation of a pending render.
    }
  }
  return absent ? 'pending' : 'unavailable';
}

/** After the first image miss a known job can skip the remaining files.
 * Absence from the snapshot must still allow the normal mirror chain. */
export async function reportedStage(seed: string): Promise<Confirmed | undefined> {
  const now = Date.now();
  if (!cached || now >= cached.until || cached.until - now > INTERVAL) {
    probes.clear();
    cached = { until: now + INTERVAL, request: readStatus() };
  }
  const snapshot = await cached.request;
  return snapshot && fresh(snapshot.updatedAt, Date.now()) ? readStage(snapshot, seed) : undefined;
}

export async function availability(seed: string): Promise<Availability> {
  if (!/^0x[0-9a-f]{64}$/.test(seed)) return 'unavailable';
  const stage = await reportedStage(seed);
  if (stage) return stage;
  // New imprints may precede the next queue scan. Check only visible, missing
  // items and never call an unconfirmed 404 an active job.
  const check = probes.get(seed) ?? probe(seed);
  probes.set(seed, check);
  return check;
}

/** Watch only while the page and this plate are in view. A failed fetch or
 * missed heartbeat does not terminate recovery. Stop permanently on decode. */
export function watchPublication(
  node: HTMLElement,
  seed: string,
  publish: (value: Availability) => void,
) {
  let inView = typeof IntersectionObserver === 'undefined';
  let stopped = false,
    busy = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const active = () => !stopped && inView && !document.hidden && navigator.onLine !== false;
  async function check() {
    clearTimeout(timer);
    if (!active() || busy) return;
    busy = true;
    const status = await availability(seed);
    busy = false;
    if (!active()) return;
    publish(status);
    timer = setTimeout(check, INTERVAL);
  }
  const observer = inView
    ? null
    : new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          void check();
        },
        { rootMargin: '100px' },
      );
  observer?.observe(node);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  void check();
  return () => {
    stopped = true;
    clearTimeout(timer);
    observer?.disconnect();
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('online', check);
  };
}
