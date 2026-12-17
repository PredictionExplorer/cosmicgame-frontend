/** Money stays in base units until Amount formats it. Participation CST and attached
 * assets are intentionally outside the totals fixed at finalization. */
export const resultTracks = [
  'signature',
  'chrono',
  'endurance',
  'finalCst',
  'stellar',
  'anchored',
  'anchor',
] as const;
export type ResultTrack = (typeof resultTracks)[number];

export interface ResultAmounts {
  ethWei: bigint;
  cstWei: bigint;
  tokenIds: number[];
}

export interface ResultSource extends ResultAmounts {
  track: ResultTrack;
  ethSelections: number;
  anchorCount: number;
  pendingWei: bigint | null;
  /** Set when a different beneficiary retrieved some of the allocated ETH. */
  otherRecipientWei: bigint;
}

export interface AttachedResult {
  address: string;
  tokenId?: number;
  remainingBaseUnits?: bigint;
  pending: boolean;
  otherRecipient: boolean;
}

export interface WalletCycleResult extends ResultAmounts {
  cycle: number;
  sources: ResultSource[];
  /** Excludes the anchor contract, which has no secondary retrieval deadline. */
  pendingEthWei: bigint | null;
  pendingAnchorWei: bigint;
  pendingAttachments: number | null;
  attachments: AttachedResult[];
  deadline: number | null;
}

export interface ResultAllocation {
  cycle: number;
  track: ResultTrack;
  index: number;
  ethWei?: bigint;
  cstWei?: bigint;
  tokenId?: number;
  anchorCount?: number;
  pendingWei?: bigint;
}

export interface ResultDeposit {
  cycle: number;
  track: 'stellar' | 'chrono';
  index: number;
  ethWei: bigint;
  retrieved: boolean;
  otherRecipient: boolean;
}

export interface ResultCycle {
  cycle: number;
  deadline: number | null;
  isFinalizer: boolean;
  attachmentNfts: number;
  attachmentTokens: number;
  mainTokens: number[];
  mainEthWei?: bigint;
  mainCstWei?: bigint;
}

export function sumResults(rows: readonly ResultAmounts[]): ResultAmounts {
  const total: ResultAmounts = { ethWei: 0n, cstWei: 0n, tokenIds: [] };
  for (const row of rows) {
    total.ethWei += row.ethWei;
    total.cstWei += row.cstWei;
    total.tokenIds.push(...row.tokenIds);
  }
  total.tokenIds.sort((a, b) => a - b);
  return total;
}

/** The wallet's original receipts, independent of its present balance.
 * A secondary retrieval by another address was never sent to this wallet.
 * Don't infer delivery by subtraction if a deposit could not be verified. */
export function deliveryAmounts(result: WalletCycleResult) {
  const otherWei = result.sources.reduce((n, s) => n + s.otherRecipientWei, 0n);
  const sentEth = result.sources.reduce(
    (sum, source) =>
      source.pendingWei === null
        ? sum
        : sum + source.ethWei - source.pendingWei - source.otherRecipientWei,
    0n,
  );
  const sent = { ethWei: sentEth, cstWei: result.cstWei, tokenIds: result.tokenIds };
  const hasSent = sent.ethWei > 0n || sent.cstWei > 0n || sent.tokenIds.length > 0;
  const waiting =
    (result.pendingEthWei ?? 0n) > 0n ||
    result.attachments.some((a) => a.pending) ||
    result.sources.some((s) => s.track !== 'anchor' && (s.pendingWei ?? 0n) > 0n);
  return { sent: hasSent ? sent : null, otherWei, waiting };
}

export function retrievalState(result: WalletCycleResult) {
  if (result.pendingEthWei === null || result.pendingAttachments === null) return 'unknown';
  if (result.pendingEthWei > 0n || result.pendingAttachments > 0) return 'pending';
  if (result.pendingAnchorWei > 0n) return 'held';
  return 'complete';
}

/** One compact outcome for cycle navigation. Keep an allocation collected
 * by a different address distinct from the original wallet receiving it. */
export function cycleOutcome(result: WalletCycleResult) {
  if (!result.sources.length) return 'none';
  const state = retrievalState(result);
  const redirected =
    result.sources.some((s) => s.otherRecipientWei > 0n) ||
    result.attachments.some((a) => a.otherRecipient);
  return state === 'complete' && redirected ? 'other' : state;
}

/** Join each secondary ETH allocation to its own deposit. A failed or partial
 * ledger must never turn an allocation into a successful retrieval. */
export function buildWalletResults(
  cycles: ResultCycle[],
  allocations: ResultAllocation[],
  deposits: ResultDeposit[] | null,
  attachments: (AttachedResult & { cycle: number })[] | null,
): Map<number, WalletCycleResult> {
  const results = new Map<number, WalletCycleResult>();
  const seen = new Set<number>();
  const byCycle = new Map<number, ResultAllocation[]>();
  for (const allocation of allocations) {
    const rows = byCycle.get(allocation.cycle) ?? [];
    rows.push(allocation);
    byCycle.set(allocation.cycle, rows);
    if (allocation.tokenId !== undefined) {
      if (seen.has(allocation.tokenId)) throw new Error('Duplicate Signature');
      seen.add(allocation.tokenId);
    }
  }
  for (const cycle of cycles) {
    const id = cycle.cycle;
    const rows = byCycle.get(id) ?? [];
    byCycle.delete(id);
    const sources: ResultSource[] = [];
    for (const track of resultTracks) {
      const items = rows.filter((r) => r.track === track);
      const held = deposits?.filter((row) => row.cycle === id && row.track === track);
      if (!items.length) {
        if (held?.length) throw new Error('Missing ETH allocation');
        continue;
      }
      const source: ResultSource = {
        track,
        ethWei: 0n,
        cstWei: 0n,
        tokenIds: [],
        ethSelections: 0,
        anchorCount: 0,
        pendingWei: 0n,
        otherRecipientWei: 0n,
      };
      for (const item of items) {
        if (item.tokenId !== undefined) source.tokenIds.push(item.tokenId);
        source.cstWei += item.cstWei ?? 0n;
        source.ethWei += item.ethWei ?? 0n;
        if (track === 'anchor') {
          source.anchorCount += item.anchorCount!;
          source.pendingWei = (source.pendingWei ?? 0n) + item.pendingWei!;
        } else if ((track === 'stellar' || track === 'chrono') && item.ethWei !== undefined) {
          source.ethSelections++;
          const dep = held?.find((r) => r.index === item.index);
          if (!dep || dep.ethWei !== item.ethWei) source.pendingWei = null;
          else if (dep.retrieved && dep.otherRecipient) source.otherRecipientWei += dep.ethWei;
          else if (!dep.retrieved && source.pendingWei !== null) source.pendingWei += dep.ethWei;
        }
      }
      if (held && source.ethSelections !== held.length) source.pendingWei = null;
      source.tokenIds.sort((a, b) => a - b);
      sources.push(source);
    }
    const main = sources.find((s) => s.track === 'signature');
    if (
      cycle.isFinalizer !== !!main ||
      (main &&
        ((cycle.mainEthWei !== undefined && main.ethWei !== cycle.mainEthWei) ||
          (cycle.mainCstWei !== undefined && main.cstWei !== cycle.mainCstWei) ||
          main.tokenIds.length !== cycle.mainTokens.length ||
          cycle.mainTokens.some((t) => !main.tokenIds.includes(t))))
    ) {
      throw new Error('Incomplete Signature Allocation');
    }
    // A timeout retrieval from a different wallet's cycle grants no new allocation.
    const items = cycle.isFinalizer ? (attachments?.filter((a) => a.cycle === id) ?? []) : [];
    const complete =
      !cycle.isFinalizer ||
      (items.filter((a) => a.tokenId !== undefined).length === cycle.attachmentNfts &&
        items.filter((a) => a.remainingBaseUnits !== undefined).length === cycle.attachmentTokens);
    const secondary = sources.filter((s) => s.track === 'stellar' || s.track === 'chrono');
    results.set(id, {
      cycle: id,
      sources,
      ...sumResults(sources),
      pendingEthWei: secondary.some((s) => s.pendingWei === null)
        ? null
        : secondary.reduce((n, s) => n + s.pendingWei!, 0n),
      pendingAnchorWei: sources.find((s) => s.track === 'anchor')?.pendingWei ?? 0n,
      attachments: items,
      pendingAttachments: complete ? items.filter((a) => a.pending).length : null,
      deadline: cycle.deadline,
    });
  }
  if (byCycle.size) throw new Error('Unindexed cycle');
  return results;
}
