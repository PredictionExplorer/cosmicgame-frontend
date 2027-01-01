import { bareSeed } from '@/utils/urls';

import type { InkFilmVariant } from './ink';

type Cut = 'light' | InkFilmVariant | 'gravity';
export type RunningTimes = Partial<Record<Cut, number>>;
export interface GalleryFilm {
  cut: Cut;
  duration: number;
}

const cuts = ['light', 'medium', 'short', 'slow', 'gravity'] as const;

/** An index can advertise a running time, never an asset URL. Ignore a bad
 * entry independently so an unavailable film cannot take the wall with it. */
export function runningTimes(raw: unknown): ReadonlyMap<string, RunningTimes> {
  const output = new Map<string, RunningTimes>();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return output;
  const rows = Object.entries(raw);
  if (rows.length > 10000) return output;
  for (const [seed, value] of rows) {
    if (
      !/^0x[0-9a-f]{64}$/.test(seed) ||
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    )
      continue;
    const times: RunningTimes = {};
    for (const cut of cuts) {
      const seconds = (value as Record<string, unknown>)[cut];
      if (
        typeof seconds === 'number' &&
        seconds > 0 &&
        seconds <= 86400 &&
        (cut !== 'gravity' || (Number.isInteger(seconds) && seconds >= 48 && seconds <= 63))
      ) {
        times[cut] = seconds;
      }
    }
    if (Object.keys(times).length) output.set(seed, times);
  }
  return output;
}

/** Ink opens at the same cut as the individual work. */
export function galleryFilm(
  times: ReadonlyMap<string, RunningTimes> | undefined,
  seed: string | number | undefined,
  edition: 'light' | 'ink' | 'gravity',
): GalleryFilm | undefined {
  if (seed == null) return;
  const files = times?.get('0x' + bareSeed(seed));
  if (!files) return;
  const order: readonly Cut[] = edition === 'ink' ? ['medium', 'short', 'slow'] : [edition];
  for (const cut of order) {
    const duration = files[cut];
    if (duration) return { cut, duration };
  }
  return undefined;
}

export function filmClock(seconds: number) {
  const total = Math.max(1, Math.round(seconds));
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}
