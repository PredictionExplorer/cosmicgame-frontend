import { createPublicClient, http, parseAbi } from 'viem';
import { arbitrum } from 'viem/chains';

import { networkConfig } from '@/config/networks';
import { CST_POOL_ID, UNISWAP_V4_STATE_VIEW_ARBITRUM } from '@/config/uniswap';
import type { CstPrice } from '@/lib/cstPrice';
import { stateViewAbi } from '@/lib/cstSwap';
import { pickServer, rpcUrls } from '@/lib/serverRotation';

export const dynamic = 'force-dynamic';

// https://docs.chain.link/data-feeds/price-feeds/addresses?network=arbitrum
// https://docs.chain.link/data-feeds/l2-sequencer-feeds
const ETH_USD = '0x639Fe6ab55C921f74e7fac1ee960C0B6293ba612';
const SEQUENCER = '0xFdB631F5EE196F0ed6FAa767959853A9F217697D';
const MAX_ORACLE_AGE_SEC = 1_800n; // 1,755s heartbeat plus propagation time
const SEQUENCER_GRACE_SEC = 3_600n;
const feedAbi = parseAbi([
  'function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)',
  'function decimals() view returns (uint8)',
]);
const block = {
  address: arbitrum.contracts.multicall3.address,
  abi: parseAbi([
    'function getCurrentBlockTimestamp() view returns (uint256)',
    'function getChainId() view returns (uint256)',
  ]),
};
const pool = {
  address: UNISWAP_V4_STATE_VIEW_ARBITRUM,
  abi: stateViewAbi,
  args: [CST_POOL_ID],
} as const;

/** One eth_call reads both legs of the conversion and all health checks at the same block. */
async function readPrice(url: string): Promise<CstPrice> {
  const client = createPublicClient({
    chain: arbitrum,
    transport: http(url, { timeout: 2_500, retryCount: 0, fetchOptions: { cache: 'no-store' } }),
  });
  const [chainId, timestamp, [sqrtPriceX96], liquidity, feed, decimals, sequencer] =
    await client.multicall({
      allowFailure: false,
      batchSize: 0,
      contracts: [
        { ...block, functionName: 'getChainId' },
        { ...block, functionName: 'getCurrentBlockTimestamp' },
        { ...pool, functionName: 'getSlot0' },
        { ...pool, functionName: 'getLiquidity' },
        { address: ETH_USD, abi: feedAbi, functionName: 'latestRoundData' },
        { address: ETH_USD, abi: feedAbi, functionName: 'decimals' },
        { address: SEQUENCER, abi: feedAbi, functionName: 'latestRoundData' },
      ],
    });

  const sampledAtMs = Number(timestamp) * 1_000;
  const [, answer, , updatedAt] = feed;
  const [, status, startedAt] = sequencer;
  if (
    chainId !== BigInt(arbitrum.id) ||
    Math.abs(Date.now() - sampledAtMs) > 30_000 ||
    status !== 0n ||
    startedAt === 0n ||
    timestamp - startedAt <= SEQUENCER_GRACE_SEC ||
    answer <= 0n ||
    decimals !== 8 ||
    updatedAt > timestamp ||
    timestamp - updatedAt > MAX_ORACLE_AGE_SEC ||
    sqrtPriceX96 <= 0n ||
    liquidity <= 0n
  ) {
    throw new Error('Unusable CST price snapshot');
  }

  // Currency 0 is native ETH and currency 1 is CST. Both have 18 decimals,
  // so (sqrtPriceX96 / 2^96)^2 is CST per ETH without decimal adjustment.
  const ethUsd = Number(answer) / 10 ** decimals;
  const cstUsd = ethUsd / (Number(sqrtPriceX96) / 2 ** 96) ** 2;
  return { cstUsd, ethUsd, sampledAtMs };
}

async function loadPrice(): Promise<CstPrice> {
  // Keep the reference on Arbitrum One even when previewing a test network.
  const primary = networkConfig.chainId === arbitrum.id ? pickServer(rpcUrls) : '';
  const urls = new Set([
    primary,
    arbitrum.rpcUrls.default.http[0],
    'https://arbitrum-one.publicnode.com',
  ]);
  for (const url of urls) {
    if (!url) continue;
    try {
      return await readPrice(url);
    } catch {
      // A lagging RPC can respond successfully with an old block. Try the next node.
    }
  }
  throw new Error('CST price unavailable');
}

// Coalesce concurrent requests on a cold instance. Never cache an upstream failure.
let cached: CstPrice | undefined;
let pending: Promise<CstPrice> | undefined;

export async function GET(): Promise<Response> {
  try {
    if (!cached || Date.now() - cached.sampledAtMs >= 15_000) {
      pending ??= loadPrice().finally(() => {
        pending = undefined;
      });
      cached = await pending;
    }
    return Response.json(cached, {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=15, must-revalidate' },
    });
  } catch {
    return Response.json(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
