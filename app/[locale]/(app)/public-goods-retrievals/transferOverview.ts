import { isAddress } from 'viem';

import { summarizeGuildTransfers } from '@/lib/protocolGuild';
import type { CharityWithdrawal } from '@/services/api/types';

import { sumAmountEth } from '../publicDataMeasures';

/** Keep the whole ledger visible even if the vault changes beneficiaries. */
export function transferOverview(rows: readonly CharityWithdrawal[] | null) {
  if (rows === null) return null;
  let latest: CharityWithdrawal | undefined;
  for (const row of rows) {
    if (row.TimeStamp > (latest?.TimeStamp ?? 0)) latest = row;
  }
  return {
    guild: summarizeGuildTransfers(rows),
    totalEth: sumAmountEth(rows),
    count: rows.length,
    latest: latest?.TimeStamp ?? null,
    beneficiary: latest && isAddress(latest.DestinationAddr) ? latest.DestinationAddr : null,
  };
}
