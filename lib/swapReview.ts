import { erc20Abi, maxInt128, parseEther, type Address, type PublicClient } from 'viem';
import { arbitrum } from 'viem/chains';

import { CST_TOKEN_ADDRESS_ARBITRUM } from '@/config/uniswap';
import {
  cstApprovalRequest,
  cstSwapRequest,
  getCstApproval,
  minimumOutput,
  quoteCstSwap,
  readSwapPool,
  type SwapAsset,
} from '@/lib/cstSwap';

export const SLIPPAGE_OPTIONS = [10, 50, 100] as const;
export const QUOTE_LIFETIME_MS = 45_000;
export const PERMIT_MINUTES = 10;
export const IMPACT_LIMIT = 0.1;
const SWAP_WINDOW_SECONDS = 120n;

/** Never round a pasted amount or accept exponents, signed or grouped amounts. */
export function parseSwapAmount(raw: string): bigint | null {
  const normalized = raw.trim().replace(',', '.');
  if (!/^(?:\d{1,21}(?:\.\d{0,18})?|\.\d{1,18})$/.test(normalized)) return null;
  const amount = parseEther(normalized);
  return amount > 0n && amount <= maxInt128 ? amount : null;
}

/** The difference from the no-impact output after fees. Both tokens have 18 decimals. */
export function priceImpact(
  input: SwapAsset,
  amountIn: bigint,
  amountOut: bigint,
  { sqrtPriceX96, feePpm }: { sqrtPriceX96: bigint; feePpm: number },
) {
  const square = sqrtPriceX96 ** 2n;
  const q192 = 1n << 192n;
  const [numerator, denominator] = input === 'ETH' ? [square, q192] : [q192, square];
  const spot = (amountIn * numerator * BigInt(1_000_000 - feePpm)) / (denominator * 1_000_000n);
  if (spot <= 0n) throw new RangeError('No reference price');
  // Compare at fixed precision so exactly 10% cannot slip below the limit
  // through floating-point subtraction (1 - 0.9).
  const scale = 1_000_000_000_000n;
  return Math.max(0, Number(((spot - amountOut) * scale) / spot) / Number(scale));
}

export async function readSwapQuote(client: PublicClient, input: SwapAsset, amountIn: bigint) {
  const [chainId, block] = await Promise.all([client.getChainId(), client.getBlock()]);
  const sampledAtMs = Number(block.timestamp) * 1000;
  if (chainId !== arbitrum.id || Math.abs(Date.now() - sampledAtMs) > 30_000) {
    throw new Error('Invalid Arbitrum One snapshot');
  }
  const [amountOut, pool] = await Promise.all([
    quoteCstSwap(client, input, amountIn, block.number),
    readSwapPool(client, input, block.number),
  ]);
  return {
    input,
    amountIn,
    amountOut,
    sampledAtMs,
    feePpm: pool.feePpm,
    impact: priceImpact(input, amountIn, amountOut, pool),
    deadline: block.timestamp + SWAP_WINDOW_SECONDS,
  };
}

export type SwapQuote = Awaited<ReturnType<typeof readSwapQuote>>;
export interface SwapReview extends SwapQuote {
  account?: Address;
  slippage: number;
}

export function canSubmitReview(review: SwapReview, now: number) {
  const age = now - review.sampledAtMs;
  return age >= -30_000 && age < QUOTE_LIFETIME_MS && review.impact < IMPACT_LIMIT;
}

export async function readSwapBalances(client: PublicClient, address: Address) {
  const [ETH, CST] = await Promise.all([
    client.getBalance({ address }),
    client.readContract({
      address: CST_TOKEN_ADDRESS_ARBITRUM,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [address],
    }),
  ]);
  return { ETH, CST };
}

/**
 * Prepare exactly one wallet prompt. The only writable targets are compiled
 * into cstSwap.ts. A price feed, dashboard or quote cannot supply calldata.
 */
export async function prepareSwapStep(client: PublicClient, review: SwapReview) {
  const { account, input, amountIn, amountOut, deadline, slippage } = review;
  if (
    !account ||
    !canSubmitReview(review, Date.now()) ||
    (await client.getChainId()) !== arbitrum.id
  ) {
    throw new Error('Invalid swap review');
  }
  const approval =
    input === 'CST' ? await getCstApproval(client, account, amountIn, deadline) : null;
  const request = approval
    ? cstApprovalRequest(
        approval,
        amountIn,
        BigInt(Math.floor(review.sampledAtMs / 1000) + PERMIT_MINUTES * 60),
      )
    : cstSwapRequest({ input, amountIn, minimumOut: minimumOutput(amountOut, slippage), deadline });
  const [gas, gasPrice] = await Promise.all([
    client.estimateGas({ ...request, account }),
    client.getGasPrice(),
  ]);
  return { request, approval, gasCost: gas * gasPrice };
}
