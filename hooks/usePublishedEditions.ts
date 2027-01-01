import { useQuery } from '@tanstack/react-query';

import { runningTimes } from '@/lib/nftMetadata/galleryFilms';
import { gravityIndex } from '@/lib/nftMetadata/gravity';
import { bareSeed, getAssetsUrl, mediaFailoverUrl } from '@/utils/urls';

export type WallEdition = 'light' | 'ink' | 'gravity';

export function editionFromSearch(search: string): WallEdition {
  const values = new URLSearchParams(search).getAll('edition');
  return values.length === 1 && (values[0] === 'ink' || values[0] === 'gravity')
    ? values[0]
    : 'light';
}

export async function readPublishedEditions(signal: AbortSignal) {
  const primary = getAssetsUrl('cosmicsignature/gravity-index.json');
  for (const address of [primary, mediaFailoverUrl(primary)]) {
    if (!address) continue;
    signal.throwIfAborted();
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(address, {
        cache: 'no-cache',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok || Number(response.headers.get('content-length')) > 2 * 1024 * 1024)
        continue;
      const raw: unknown = await response.json();
      controller.signal.throwIfAborted();
      const works = gravityIndex(raw);
      if (
        !works ||
        !raw ||
        typeof raw !== 'object' ||
        !('ink' in raw) ||
        !Array.isArray(raw.ink) ||
        raw.ink.length > 10000 ||
        !raw.ink.every((s: unknown) => typeof s === 'string' && /^0x[0-9a-f]{64}$/.test(s))
      )
        continue;
      return {
        ink: new Set<string>(raw.ink),
        gravity: new Map(works.map((w) => [w.id, w])),
        films: runningTimes('films' in raw ? raw.films : undefined),
      };
    } catch {
      signal.throwIfAborted();
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
    }
  }
  throw new Error('Artwork catalogue unavailable');
}

export function includesEdition(
  edition: WallEdition,
  index: Awaited<ReturnType<typeof readPublishedEditions>> | undefined,
  tokenId: number,
  seed?: string | number,
) {
  if (edition === 'light') return true;
  if (!index || seed == null) return false;
  const key = '0x' + bareSeed(seed);
  return edition === 'ink' ? index.ink.has(key) : index.gravity.get(tokenId)?.seed === key;
}

/** One index supplies all the cards, including Light's running times. */
export function usePublishedEditions() {
  return useQuery({
    queryKey: ['artwork-editions'],
    queryFn: ({ signal }) => readPublishedEditions(signal),
    staleTime: 60_000,
    refetchInterval: 300_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}
