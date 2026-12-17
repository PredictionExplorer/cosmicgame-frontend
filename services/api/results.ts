import * as z from 'zod';

import {
  buildWalletResults,
  type ResultAllocation,
  type ResultCycle,
  type ResultDeposit,
  type ResultTrack,
} from '@/lib/cycle-history/results';
import { apiBaseUrls, markServerDown } from '@/lib/serverRotation';

import { getChatApiBase } from './chat';
import { apiGet, isServerFailure, type ApiRequestOptions } from './client';

const id = z.number().int().nonnegative().safe();
const amount = z
  .string()
  .regex(/^\d{1,78}$/)
  .transform((raw) => BigInt(raw))
  .refine((value) => value < 1n << 256n);
const wallet = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/)
  .transform((s) => s.toLowerCase());
const pageSchema = z.object({
  data: z.array(z.unknown()).max(200),
  meta: z.object({
    limit: z.number().int().positive().max(200),
    nextCursor: z.string().min(1).max(512).optional(),
  }),
});

// lexicon-allow-start: sealed v2 indexer paths, resource fields and type tags.
const tracks = {
  mainPrizeEth: 'signature',
  mainPrizeCst: 'signature',
  mainPrizeNft: 'signature',
  chronoWarriorEth: 'chrono',
  chronoWarriorCst: 'chrono',
  chronoWarriorNft: 'chrono',
  lastCstBidderCst: 'finalCst',
  lastCstBidderNft: 'finalCst',
  enduranceChampionCst: 'endurance',
  enduranceChampionNft: 'endurance',
  bidderRaffleEth: 'stellar',
  bidderRaffleCst: 'stellar',
  bidderRaffleNft: 'stellar',
  randomWalkStakerRaffleCst: 'anchored',
  randomWalkStakerRaffleNft: 'anchored',
} as const satisfies Record<string, ResultTrack>;
const allocation = z.object({
  round: id,
  winnerAddress: wallet,
  winnerIndex: id,
  type: z.enum(Object.keys(tracks) as (keyof typeof tracks)[]),
  ethAmountWei: amount.optional(),
  cstAmountWei: amount.optional(),
  nftTokenId: id.optional(),
});
const summary = z.object({
  round: id,
  status: z.literal('completed'),
  donatedNftCount: id,
  erc20DonationCount: id,
  mainPrize: z.object({
    winnerAddress: wallet,
    ethAmountWei: amount.optional(),
    cstAmountWei: amount.optional(),
    nftTokenId: id,
    nftTokenIds: z.array(id).min(1).optional(),
    numCosmicSignatureNfts: id.optional(),
    secondaryPrizeClaimDeadline: z.string().datetime({ offset: true }).optional(),
  }),
});
const anchor = z
  .object({
    round: id,
    depositId: id,
    rewardWei: amount,
    claimedWei: amount,
    pendingWei: amount,
    stakedNftCount: id.positive(),
    fullyClaimed: z.boolean().optional(),
    amountPerTokenWei: amount.optional(),
  })
  .refine(
    (s) =>
      s.pendingWei + s.claimedWei === s.rewardWei &&
      (!s.fullyClaimed || s.pendingWei === 0n) &&
      (s.amountPerTokenWei === undefined ||
        s.amountPerTokenWei * BigInt(s.stakedNftCount) === s.rewardWei),
  );
const tokenEvent = z.object({
  round: id,
  eventLogId: id,
  tokenAddress: wallet,
  amountBaseUnits: amount,
});
const deposit = z
  .object({
    round: id,
    source: z.enum(['raffle', 'chronoWarrior']),
    winnerIndex: id,
    ethAmountWei: amount,
    claimed: z.boolean(),
    withdrawal: z.object({ beneficiaryAddress: wallet }).optional(),
  })
  .refine((s) => s.claimed === !!s.withdrawal);
const nft = z
  .object({
    round: id,
    donationIndex: id,
    tokenId: id,
    tokenAddress: wallet,
    claimed: z.boolean(),
    claim: z.object({ claimerAddress: wallet }).optional(),
  })
  .refine((s) => s.claimed === !!s.claim);
const token = z
  .object({
    round: id,
    tokenAddress: wallet,
    donatedBaseUnits: amount,
    claimedBaseUnits: amount,
    remainingBaseUnits: amount,
    lastClaim: z.object({ claimerAddress: wallet }).optional(),
  })
  .refine((s) => s.donatedBaseUnits === s.claimedBaseUnits + s.remainingBaseUnits);

// lexicon-allow-end

/** A snapshot uses one upstream. Cursor or identity repetition means the set
 * cannot be totalled safely, even when the page itself passed validation. */
async function pages<T>(
  url: string,
  schema: z.ZodType<T>,
  key: (row: T) => string,
  opts: ApiRequestOptions,
) {
  const out: T[] = [];
  const seen = new Set<string>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    const params = new URLSearchParams({ limit: '200' });
    if (cursor) params.set('cursor', cursor);
    const { data } = await apiGet(url + '?' + params, opts, { timeout: 15_000 });
    const page = pageSchema.parse(data);
    cursor = page.meta.nextCursor;
    if (
      page.data.length > page.meta.limit ||
      (cursor && (cursors.has(cursor) || !page.data.length))
    )
      throw new Error('Invalid result page');
    if (cursor) cursors.add(cursor);
    for (const entry of page.data) {
      const row = schema.parse(entry);
      const k = key(row);
      if (seen.has(k)) throw new Error('Duplicate result');
      seen.add(k);
      out.push(row);
    }
  } while (cursor);
  return out;
}

// lexicon-allow-start: sealed v2 result paths and field names.
export async function getWalletResults(address: string, opts: ApiRequestOptions = {}) {
  const account = wallet.parse(address);
  const base = getChatApiBase();
  const origin = base.replace(/\/api\/cosmicgame$/, '/api/v2/cosmicgame');
  const user = origin + '/users/' + account;
  try {
    const [summaries, awards, anchors] = await Promise.all([
      pages(origin + '/rounds', summary, (r) => String(r.round), opts),
      pages(user + '/prizes', allocation, (r) => [r.round, r.type, r.winnerIndex].join('/'), opts),
      pages(user + '/staking/cst/deposits', anchor, (r) => String(r.depositId), opts),
    ]);
    const cycles: ResultCycle[] = summaries.map((r) => {
      const main = r.mainPrize;
      const ids = main.nftTokenIds ?? [main.nftTokenId];
      if (
        ids.length !== (main.numCosmicSignatureNfts ?? 1) ||
        ids.some((tokenId, i) => tokenId !== main.nftTokenId + i)
      )
        throw new Error('Incomplete Signature list');
      return {
        cycle: r.round,
        isFinalizer: main.winnerAddress === account,
        mainTokens: ids,
        mainEthWei: main.ethAmountWei,
        mainCstWei: main.cstAmountWei,
        attachmentNfts: r.donatedNftCount,
        attachmentTokens: r.erc20DonationCount,
        deadline: main.secondaryPrizeClaimDeadline
          ? Date.parse(main.secondaryPrizeClaimDeadline) / 1000
          : null,
      };
    });
    const allocations: ResultAllocation[] = awards.map((a) => {
      if (
        a.winnerAddress !== account ||
        a.type.endsWith('Eth') !== (a.ethAmountWei !== undefined) ||
        a.type.endsWith('Cst') !== (a.cstAmountWei !== undefined) ||
        a.type.endsWith('Nft') !== (a.nftTokenId !== undefined)
      )
        throw new Error('Inconsistent allocation');
      return {
        cycle: a.round,
        index: a.winnerIndex,
        track: tracks[a.type],
        ethWei: a.ethAmountWei,
        cstWei: a.cstAmountWei,
        tokenId: a.nftTokenId,
      };
    });
    for (const a of anchors)
      allocations.push({
        cycle: a.round,
        index: a.depositId,
        track: 'anchor',
        ethWei: a.rewardWei,
        pendingWei: a.pendingWei,
        anchorCount: a.stakedNftCount,
      });

    // Retrieval reads can fail independently of the original allocations.
    const optional = async <T>(request: Promise<T>) => {
      try {
        return await request;
      } catch (error) {
        if (opts.signal?.aborted) throw error;
        return null;
      }
    };
    const [held, nfts, tokens] = await Promise.all([
      allocations.some(
        (a) => a.ethWei !== undefined && (a.track === 'stellar' || a.track === 'chrono'),
      )
        ? optional(
            pages(
              user + '/raffle-eth-deposits',
              deposit,
              (r) => [r.round, r.source, r.winnerIndex].join('/'),
              opts,
            ),
          )
        : [],
      cycles.some((c) => c.isFinalizer && c.attachmentNfts)
        ? optional(
            pages(user + '/donated-nfts', nft, (r) => [r.round, r.donationIndex].join('/'), opts),
          )
        : [],
      cycles.some((c) => c.isFinalizer && c.attachmentTokens)
        ? optional(
            pages(user + '/donated-erc20', token, (r) => [r.round, r.tokenAddress].join('/'), opts),
          )
        : [],
    ]);
    const deposits =
      held?.map(
        (r): ResultDeposit => ({
          cycle: r.round,
          track: r.source === 'raffle' ? 'stellar' : 'chrono',
          index: r.winnerIndex,
          ethWei: r.ethAmountWei,
          retrieved: r.claimed,
          otherRecipient: !!r.withdrawal && r.withdrawal.beneficiaryAddress !== account,
        }),
      ) ?? null;
    // The cycle counts contributions, but the wallet ledger groups them by
    // token. A smaller ledger can be valid only when several contributions
    // used the same token. Check those exceptional cycles before saying the
    // remaining balance is zero. If verification fails, leave it unknown.
    for (const cycle of cycles) {
      if (!cycle.isFinalizer || !cycle.attachmentTokens || !tokens) continue;
      const summaryRows = tokens.filter((row) => row.round === cycle.cycle);
      if (!summaryRows.length || summaryRows.length >= cycle.attachmentTokens) continue;
      const events = await optional(
        pages(
          origin + '/rounds/' + cycle.cycle + '/erc20-donations',
          tokenEvent,
          (row) => String(row.eventLogId),
          opts,
        ),
      );
      if (
        !events ||
        events.length !== cycle.attachmentTokens ||
        events.some((row) => row.round !== cycle.cycle)
      )
        continue;
      const byToken = new Map<string, bigint>();
      for (const event of events)
        byToken.set(
          event.tokenAddress,
          (byToken.get(event.tokenAddress) ?? 0n) + event.amountBaseUnits,
        );
      if (
        byToken.size === summaryRows.length &&
        summaryRows.every((row) => byToken.get(row.tokenAddress) === row.donatedBaseUnits)
      ) {
        cycle.attachmentTokens = byToken.size;
      }
    }
    return buildWalletResults(cycles, allocations, deposits, [
      ...(nfts ?? []).map((r) => ({
        cycle: r.round,
        address: r.tokenAddress,
        tokenId: r.tokenId,
        pending: !r.claimed,
        otherRecipient: !!r.claim && r.claim.claimerAddress !== account,
      })),
      ...(tokens ?? []).map((r) => ({
        cycle: r.round,
        address: r.tokenAddress,
        remainingBaseUnits: r.remainingBaseUnits,
        pending: r.remainingBaseUnits > 0n,
        otherRecipient: !!r.lastClaim && r.lastClaim.claimerAddress !== account,
      })),
    ]);
  } catch (error) {
    if (isServerFailure(error) && apiBaseUrls.length > 1)
      markServerDown(base, Date.now(), 'Result request failed');
    throw error;
  }
}
// lexicon-allow-end
