'use client';

import { useQuery } from '@tanstack/react-query';

import { useNow } from '@/hooks/useNow';
import type { CstPrice } from '@/lib/cstPrice';

const MAX_SAMPLE_AGE_MS = 90_000;

function isFresh(price: CstPrice, now: number): boolean {
  const age = now - price.sampledAtMs;
  return age >= -30_000 && age <= MAX_SAMPLE_AGE_MS;
}

async function fetchCstPrice({ signal }: { signal: AbortSignal }): Promise<CstPrice> {
  const response = await fetch('/api/cst-price', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });
  if (!response.ok) throw new Error('CST price unavailable');
  const price: CstPrice | null = await response.json();
  if (
    !price ||
    !Number.isFinite(price.cstUsd) ||
    price.cstUsd <= 0 ||
    !Number.isFinite(price.ethUsd) ||
    price.ethUsd <= 0 ||
    !Number.isSafeInteger(price.sampledAtMs) ||
    !isFresh(price, Date.now())
  ) {
    throw new Error('Invalid CST price');
  }
  return price;
}

/** Share the same wallet-independent reference price across Observatory surfaces. */
export function useCstPrice() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['cstPrice'],
    queryFn: fetchCstPrice,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  // React Query keeps the last good data indefinitely after a failed refresh.
  // Bound its lifetime even if the browser is offline or the request hangs.
  const now = useNow(5_000);
  const expired = !!data && !!now && !isFresh(data, now);
  return {
    data: expired || isError ? undefined : data,
    isLoading,
    isError: expired || isError,
    refetch,
  };
}
