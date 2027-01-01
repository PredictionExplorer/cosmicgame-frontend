import { protocolFacts } from '@/content/protocol-facts';

import type { CharityWithdrawal } from '@/services/api/types';

const guildAddress = protocolFacts.publicGoodsBeneficiary.address.toLowerCase();

// Older rows carry only a decimal ETH number. Expand its shortest decimal
// representation to 18 places without multiplying a float by 10^18.
const legacyEth = new Intl.NumberFormat('en-US', {
  useGrouping: false,
  minimumFractionDigits: 18,
  maximumFractionDigits: 18,
});

/** Use base units for each ledger entry as well as its contribution to the total. */
export function transferWei({ Amount, AmountEth }: CharityWithdrawal): bigint | null {
  if (Amount != null) {
    if (
      typeof Amount !== 'bigint' &&
      !(typeof Amount === 'string' && /^\d{1,78}$/.test(Amount)) &&
      !(typeof Amount === 'number' && Number.isSafeInteger(Amount))
    ) {
      return null;
    }
    const wei = BigInt(Amount);
    return wei >= 0n && wei < 1n << 256n ? wei : null;
  }
  if (!Number.isFinite(AmountEth) || AmountEth < 0 || (AmountEth > 0 && AmountEth < 1e-18)) {
    return null;
  }
  return BigInt(legacyEth.format(AmountEth).replace('.', ''));
}

/** Only completed transfers to the Guild count. An unreadable ledger has no reliable total. */
export function summarizeGuildTransfers(
  rows: readonly CharityWithdrawal[] | null | undefined,
): { totalWei: bigint; count: number; latest: number | null } | null {
  if (!Array.isArray(rows)) return null;

  let totalWei = 0n;
  let latest: number | null = null;
  const seen = new Set<string>();
  for (const row of rows) {
    if (typeof row?.DestinationAddr !== 'string' || !/^0x[\da-f]{40}$/i.test(row.DestinationAddr)) {
      return null;
    }
    if (row.DestinationAddr.toLowerCase() !== guildAddress) continue;

    const wei = transferWei(row);
    if (wei === null) return null;
    if (wei === 0n) continue;

    const { TxHash, EvtLogId, TimeStamp } = row;
    if (typeof TxHash !== 'string' || !TxHash || EvtLogId == null || EvtLogId === '') return null;
    if (!Number.isSafeInteger(TimeStamp) || TimeStamp <= 0) return null;
    const event = `${TxHash.toLowerCase()}:${EvtLogId}`;
    if (seen.has(event)) continue;
    seen.add(event);
    totalWei += wei;
    latest = Math.max(latest ?? 0, TimeStamp);
  }
  return { totalWei, count: seen.size, latest };
}
