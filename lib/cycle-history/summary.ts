import { isAddress } from 'viem';

import { cycleRoles, type CycleRoleId } from '@/components/winnings/cycleRoles';
import type {
  CSTAnchorDistribution,
  GestureInfo,
  RoundInfo,
  WinningHistoryEntry,
} from '@/services/api/types';
import { isZeroAddress, sameAddress } from '@/utils/format';
import { getGestureCstCredits, type GestureCstCreditContext } from '@/utils/gestureCstCredit';

import { holdAt, type CycleTimeline } from './timeline';

export const roleOrder = ['signature', 'chrono', 'endurance', 'finalCst'] as const;
export const momentByRole = {
  signature: 'finish',
  chrono: 'chrono',
  endurance: 'endurance',
  finalCst: 'cst',
} satisfies Record<CycleRoleId, string>;

export function participantHref(address: string, cycle: number) {
  return `/allocation?address=${encodeURIComponent(address)}&cycle=${cycle}#participant`;
}

/** Only explicitly selected public lookups belong in a URL. */
export function cycleHref(cycle: number, publicAddress?: string, focus?: string) {
  const params = new URLSearchParams(focus);
  if (publicAddress) params.set('wallet', publicAddress);
  return `/allocation/${cycle}` + (params.size ? '?' + params : '') + (focus ? '#timeline' : '');
}

export function roleHref(cycle: number, role: CycleRoleId, publicAddress?: string) {
  return cycleHref(cycle, publicAddress, 'moment=' + momentByRole[role]);
}

/** Check positions and event identities before attributing even a single credit.
 * Two different protocol versions credited opposite sides of the same gesture.
 * When the consecutive addresses coincide both interpretations are identical.
 */
export function participationWei(
  ordered: readonly GestureInfo[],
  address: string,
  context: GestureCstCreditContext,
): bigint | null {
  let amount = 0n;
  for (const [index, gesture] of ordered.entries()) {
    const result = getGestureCstCredits(gesture, context);
    if (result.status === 'unknown') {
      const previous = ordered[index - 1];
      if (
        !previous ||
        !sameAddress(previous.BidderAddr, gesture.BidderAddr) ||
        result.credits.length ||
        !result.unattributedAmountWei
      )
        return null;
      if (sameAddress(address, gesture.BidderAddr)) amount += BigInt(result.unattributedAmountWei);
    } else if (result.status === 'credited') {
      for (const credit of result.credits) {
        if (!credit.recipient || !credit.amountWei) return null;
        if (sameAddress(credit.recipient, address)) amount += BigInt(credit.amountWei);
      }
    }
  }
  return amount;
}

export function cycleTokens(cycle: RoundInfo) {
  const tokens = new Map<number, string>();
  for (const role of cycleRoles(cycle)) {
    for (const id of role.tokenIds ?? [role.tokenId]) {
      if (Number.isSafeInteger(id) && id >= 0) tokens.set(id, role.address);
    }
  }
  for (const row of cycle.AllPrizes ?? []) {
    if (row.RecordType == null || ![2, 3, 5, 9, 12, 14].includes(row.RecordType)) continue;
    if (row.TokenId != null && row.TokenId >= 0 && row.WinnerAddr)
      tokens.set(row.TokenId, row.WinnerAddr);
  }
  return [...tokens].sort(([a], [b]) => a - b);
}

/** Preserve direct records as a usable fallback. The collective deposit is
 * replaced by the individual entitlements only after their sum reconciles.
 * A later retrieval is never an additional finalized allocation. */
export function allocationLedger(cycle: RoundInfo, rows?: readonly CSTAnchorDistribution[]) {
  const ledger = (cycle.AllPrizes ?? []).filter(
    (row) => row.RecordType != null && row.RecordType >= 0 && row.RecordType <= 15,
  ) as WinningHistoryEntry[];
  const total = cycle.StakingDepositAmountEth;
  const fallback = { ledger, holders: null, tokens: null };
  if (!rows || !Number.isFinite(total)) return fallback;
  const holders = new Set<string>();
  let tokens = 0,
    amount = 0;
  const details: WinningHistoryEntry[] = [];
  for (const row of rows) {
    const { StakerAddr: address, StakerNumStakedNFTs: quantity, StakerAmountEth: eth } = row;
    if (
      !address ||
      !isAddress(address, { strict: false }) ||
      isZeroAddress(address) ||
      holders.has(address.toLowerCase()) ||
      !quantity ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      eth == null ||
      !Number.isFinite(eth) ||
      eth < 0 ||
      (row.RoundNum != null && row.RoundNum !== cycle.RoundNum)
    )
      return fallback;
    holders.add(address.toLowerCase());
    tokens += quantity;
    amount += eth;
    details.push({
      RoundNum: cycle.RoundNum,
      WinnerAddr: address,
      RecordType: 15,
      AmountEth: eth,
      EvtLogId: row.EvtLogId,
      TxHash: row.TxHash ?? cycle.TxHash,
      TimeStamp: row.TimeStamp ?? cycle.TimeStamp,
      BlockNum: cycle.BlockNum ?? 0,
      TxId: cycle.TxId ?? 0,
      DateTime: cycle.DateTime,
    });
  }
  // The contract divides in integer wei, retaining less than one wei per token.
  if (
    (total > 0 && !rows.length) ||
    Math.abs(amount - total) > tokens / 1e18 + Number.EPSILON * Math.abs(total) * (rows.length + 2)
  )
    return fallback;
  return {
    ledger: [...ledger.filter((row) => row.RecordType !== 15), ...details],
    holders: holders.size,
    tokens,
  };
}

export function participationStats(model: CycleTimeline, address: string) {
  const methods = [0, 0, 0];
  let longest = 0,
    held = 0;
  let first: GestureInfo | undefined, last: GestureInfo | undefined, best: GestureInfo | undefined;
  const events: { gesture: GestureInfo; hold: number }[] = [];
  model.gestures.forEach((gesture, i) => {
    if (!sameAddress(address, gesture.BidderAddr)) return;
    const hold = holdAt(model.gestures, i, model.end);
    first ??= gesture;
    last = gesture;
    held += hold;
    if (hold > longest || !best) {
      longest = hold;
      best = gesture;
    }
    const k = gesture.GestureType;
    if (k >= 0 && k < methods.length) methods[k] = (methods[k] ?? 0) + 1;
    events.push({ gesture, hold });
  });
  return { methods, held, longest, first, last, best, events };
}

/** One row per wallet. Each maximum belongs to one hold or reign. */
export function championRows(model: CycleTimeline) {
  const rows = new Map<
    string,
    { participant: string; championTime: number; chronoWarrior: number }
  >();
  for (const { gesture, hold, duration } of model.records) {
    const key = gesture.BidderAddr.toLowerCase();
    const current = rows.get(key) ?? {
      participant: gesture.BidderAddr,
      championTime: 0,
      chronoWarrior: 0,
    };
    current.championTime = Math.max(current.championTime, hold);
    current.chronoWarrior = Math.max(current.chronoWarrior, duration);
    rows.set(key, current);
  }
  return Array.from(rows.values()).sort((a, b) => b.championTime - a.championTime);
}
