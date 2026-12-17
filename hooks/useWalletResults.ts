'use client';

import { useQuery } from '@tanstack/react-query';

import { participantAddress } from '@/components/winnings/participantAddress';
import { getWalletResults } from '@/services/api/results';
import { get_round_list } from '@/services/api/rounds';

/** All cycle strips share a single wallet read. A freshly indexed cycle
 * changes the key, even when the chain event arrived before its record. */
export function useWalletResults(address: string | null | undefined) {
  const account = participantAddress(address);
  const latest = useQuery({
    queryKey: ['roundList'],
    enabled: !!account,
    staleTime: 30_000,
    queryFn: ({ signal }) => get_round_list({ signal }),
    select: (rows) =>
      rows.reduce((n, row) => (row.TimeStamp > 0 ? Math.max(n, row.RoundNum) : n), -1),
  });
  return useQuery({
    queryKey: ['walletResults', account, latest.data],
    enabled: !!account && !latest.isPending,
    queryFn: async ({ signal }) => {
      const results = await getWalletResults(account!, { signal });
      if (latest.data !== undefined && latest.data >= 0 && !results.has(latest.data))
        throw new Error('Results still indexing');
      return results;
    },
    staleTime: 15_000,
    // Returning from a retrieval must always verify the state afresh.
    gcTime: 0,
    retry: 1,
  });
}
