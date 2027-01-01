import { formatNumber, UNAVAILABLE_VALUE } from '@/utils/format';

/** Indicative USD values only. Swap amounts must come from the Uniswap quoter. */
export interface CstPrice {
  cstUsd: number;
  ethUsd: number;
  /** Arbitrum One block time of the pool and oracle snapshot. */
  sampledAtMs: number;
}

/** Keep small token prices legible, even when a cent exceeds the entire amount. */
export function formatCstUsd(amountUsd: number, locale: string): string {
  if (!Number.isFinite(amountUsd) || amountUsd < 0) return UNAVAILABLE_VALUE;
  return formatNumber(amountUsd, locale, {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
    ...(amountUsd > 0 && amountUsd < 1
      ? { minimumSignificantDigits: 2, maximumSignificantDigits: 4 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  });
}
