import { assertApiBody, flattenTxArray } from './payload';
import type { CharityWithdrawal } from './types';

/** The indexer's complete list of outbound transfers from the Public Goods Vault. */
export const VAULT_TRANSFERS_PATH = 'donations/charity/withdrawals'; // lexicon-allow-backend-type

/**
 * Both hosts read the same vault ledger. The Go endpoint returns [] when
 * empty. A missing list must never turn a failed read into a zero total.
 */
export function parseVaultTransfers(payload: unknown): CharityWithdrawal[] {
  assertApiBody(payload);
  const rows = (payload as { CharityWithdrawals?: unknown } | null)?.CharityWithdrawals;
  if (!Array.isArray(rows)) throw new Error('Missing Public Goods transfer list');
  return flattenTxArray<CharityWithdrawal>(rows);
}
