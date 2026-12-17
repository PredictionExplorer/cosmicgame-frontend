'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { validateHistory } from '@/lib/cycle-history/timeline';
import { getChatApiBase, getChatContext, getChatLegacyGestures } from '@/services/api/chat';
import type { RoundInfo } from '@/services/api/types';

/** Shared across archive portraits, wallet traces and replay. Finalized history
 * never polls. Changes to the confirmed record invalidate its reconstruction. */
export function historicalGestureOptions(cycle: RoundInfo | undefined) {
  const stats = cycle?.RoundStats;
  return queryOptions({
    queryKey: [
      'historicalGestures',
      cycle?.RoundNum,
      cycle?.TimeStamp,
      stats?.TotalBids,
      cycle?.EnduranceWinnerAddr,
      cycle?.ChronoWarriorAddr,
      cycle?.LastCstBidderAddr,
      stats?.EnduranceChampionDuration,
      stats?.ChronoWarriorDuration,
    ],
    enabled: !!cycle && cycle.TimeStamp > 0 && cycle.RoundStats.TotalBids > 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!cycle) throw new Error('Missing cycle');
      try {
        const { gestures } = await getChatContext(cycle.RoundNum, {
          base: getChatApiBase(),
          signal,
        });
        return validateHistory(cycle, gestures);
      } catch (error) {
        if (signal.aborted) throw error;
        // Older deployments lack compact history. A partial snapshot is also
        // recoverable if a complete independently validated legacy read exists.
        const rows = await getChatLegacyGestures(cycle.RoundNum, {
          base: getChatApiBase(),
          signal,
        });
        return validateHistory(cycle, rows);
      }
    },
  });
}

export function useHistoricalGestures(cycle: RoundInfo | undefined) {
  return useQuery(historicalGestureOptions(cycle));
}
