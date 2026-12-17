'use client';

import { useMemo } from 'react';

import { activeChain } from '@/config/chains';
import { useContractAddresses } from '@/contexts/ContractAddressesContext';
import { participationWei } from '@/lib/cycle-history/summary';
import { validateHistory } from '@/lib/cycle-history/timeline';
import type { RoundInfo } from '@/services/api/types';

import { useGestureListByCycle } from './useApiQuery';

type Credits = { status: 'ready'; wei: bigint } | { status: 'loading' | 'unknown' };

/** Participation CST is a credit during the cycle. It does not belong in
 * finalization totals or in a list of items still to retrieve. */
export function useCycleCredits(
  cycle: RoundInfo | undefined,
  address: string | null | undefined,
): Credits {
  const { cosmicGame } = useContractAddresses();
  const read = useGestureListByCycle(cycle?.RoundNum ?? -1, 'desc', undefined, {
    finalized: true,
    enabled: !!address && !!cycle,
  });
  return useMemo(() => {
    if (!cycle || !address || !read.data) return { status: read.isLoading ? 'loading' : 'unknown' };
    try {
      const ordered = validateHistory(cycle, read.data);
      const wei = participationWei(ordered, address, {
        chainId: activeChain.id,
        protocolAddress: cosmicGame,
      });
      return wei === null ? { status: 'unknown' } : { status: 'ready', wei };
    } catch {
      return { status: 'unknown' };
    }
  }, [cycle, address, cosmicGame, read.data, read.isLoading]);
}
