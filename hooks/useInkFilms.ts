import { useQuery } from '@tanstack/react-query';

import {
  fetchInkFilms,
  hasRequestedGravity,
  type GravityRequest,
  InkFilmsError,
  normalizeInkSeed,
  type InkFilms,
} from '@/lib/nftMetadata/ink';

/**
 * Mount only for the focused artwork. The small availability manifest is cached;
 * video requests belong to the player after the visitor chooses an ink film.
 */
export function useInkFilms(seed: string | number | null | undefined, gravity?: GravityRequest) {
  const normalized = normalizeInkSeed(seed);
  return useQuery<InkFilms | null>({
    queryKey: ['inkFilms', normalized ?? null],
    // A publication signal invalidates this exact seed. Change the request
    // URL only then, bypassing cached 404s while keeping normal reads stable.
    queryFn: ({ signal, client, queryKey }) =>
      fetchInkFilms(normalized!, {
        signal,
        ...(gravity ? { gravity } : {}),
        ...(client.getQueryState(queryKey)?.isInvalidated ? { published: Date.now() } : {}),
      }),
    enabled: normalized !== undefined,
    // Reopening a previously visited work from the live wall should see
    // the new release even if an older Light or Ink visit is still cached.
    staleTime: (q) => (gravity && !hasRequestedGravity(q.state.data, gravity) ? 0 : 5 * 60_000),
    gcTime: 30 * 60_000,
    // New variants can arrive while this artwork remains open. Keep the light
    // manifest fresh while visible, including confirmed missing packages.
    refetchInterval: (q) =>
      gravity && !hasRequestedGravity(q.state.data, gravity) ? 60_000 : 5 * 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) =>
      failureCount < 1 && error instanceof InkFilmsError && error.retryable,
  });
}
