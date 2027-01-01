import {
  decodeEventLog,
  encodeAbiParameters,
  encodeFunctionData,
  erc20Abi,
  maxInt128,
  padHex,
  parseAbi,
  parseAbiParameters,
  toEventSelector,
  type Address,
  type Log,
  type PublicClient,
} from 'viem';

import {
  CST_POOL_ID,
  CST_POOL_KEY,
  CST_TOKEN_ADDRESS_ARBITRUM,
  PERMIT2_ARBITRUM,
  UNISWAP_V4_POOL_MANAGER_ARBITRUM,
  UNISWAP_V4_QUOTER_ARBITRUM,
  UNISWAP_V4_STATE_VIEW_ARBITRUM,
  UNIVERSAL_ROUTER_ARBITRUM,
} from '@/config/uniswap';

export type SwapAsset = 'ETH' | 'CST';
export type CstApproval = 'token' | 'permit2';

export const stateViewAbi = parseAbi([
  'function getSlot0(bytes32 poolId) view returns (uint160 sqrtPriceX96, int24 tick, uint24 protocolFee, uint24 lpFee)',
  'function getLiquidity(bytes32 poolId) view returns (uint128)',
]);

const poolKey =
  '(address currency0, address currency1, uint24 fee, int24 tickSpacing, address hooks) poolKey';
const quoterAbi = parseAbi([
  `function quoteExactInputSingle((${poolKey}, bool zeroForOne, uint128 exactAmount, bytes hookData) params) returns (uint256 amountOut, uint256 gasEstimate)`,
]);
const routerAbi = parseAbi([
  'function execute(bytes commands, bytes[] inputs, uint256 deadline) payable',
]);
const permit2Abi = parseAbi([
  'function allowance(address owner, address token, address spender) view returns (uint160 amount, uint48 expiration, uint48 nonce)',
  'function approve(address token, address spender, uint160 amount, uint48 expiration)',
]);
const swapEventAbi = parseAbi([
  'event Swap(bytes32 indexed id, address indexed sender, int128 amount0, int128 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick, uint24 fee)',
]);

/** Report only an unambiguous fill. An unreadable receipt must not turn a confirmed swap into a failure. */
export function decodeCstSwap(
  logs: readonly Log[] | null | undefined,
  input: SwapAsset,
): { amountIn: bigint; amountOut: bigint } | undefined {
  try {
    const event = toEventSelector(swapEventAbi[0]);
    const sender = padHex(UNIVERSAL_ROUTER_ARBITRUM, { size: 32 }).toLowerCase();
    const matches = logs?.filter(
      (log) =>
        !log.removed &&
        log.address.toLowerCase() === UNISWAP_V4_POOL_MANAGER_ARBITRUM.toLowerCase() &&
        log.topics[0]?.toLowerCase() === event &&
        log.topics[1]?.toLowerCase() === CST_POOL_ID &&
        log.topics[2]?.toLowerCase() === sender,
    );
    if (matches?.length !== 1) return undefined;
    const [log] = matches;
    if (!log || log.topics.length !== 3 || !/^0x[0-9a-f]{384}$/i.test(log.data)) return undefined;
    const {
      args: { amount0, amount1 },
    } = decodeEventLog({
      abi: swapEventAbi,
      topics: log.topics,
      data: log.data,
    });
    // In the router's signed deltas, debt is negative and credit is positive.
    const [amountIn, amountOut] = input === 'ETH' ? [-amount0, amount1] : [-amount1, amount0];
    if (amountIn <= 0n || amountOut <= 0n) return undefined;
    return { amountIn, amountOut };
  } catch {
    return undefined;
  }
}

// v4 balance deltas are signed int128, and zero has special meaning in the router.
function checkAmount(amount: bigint) {
  if (amount <= 0n || amount > maxInt128) throw new RangeError('Invalid swap amount');
}

function checkDeadline(deadline: bigint) {
  if (deadline <= 0n || deadline >= 1n << 48n) throw new RangeError('Invalid deadline');
}

/** Spot reference and directional total fee (parts per million), as in v4-core ProtocolFeeLibrary. */
export async function readSwapPool(client: PublicClient, input: SwapAsset, blockNumber?: bigint) {
  const [sqrtPriceX96, , packedFees, lpFee] = await client.readContract({
    address: UNISWAP_V4_STATE_VIEW_ARBITRUM,
    abi: stateViewAbi,
    functionName: 'getSlot0',
    args: [CST_POOL_ID],
    blockNumber,
  });
  if (sqrtPriceX96 === 0n) throw new Error('Pool unavailable');
  const protocolFee = input === 'ETH' ? packedFees & 0xfff : packedFees >> 12;
  const feePpm = protocolFee + lpFee - Math.floor((protocolFee * lpFee) / 1_000_000);
  return { sqrtPriceX96, feePpm };
}

/** Simulate the real trade size, including all fees and tick crossings. No wallet required. */
export async function quoteCstSwap(
  client: PublicClient,
  input: SwapAsset,
  amountIn: bigint,
  blockNumber?: bigint,
): Promise<bigint> {
  checkAmount(amountIn);
  const {
    result: [amountOut],
  } = await client.simulateContract({
    address: UNISWAP_V4_QUOTER_ARBITRUM,
    abi: quoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [
      { poolKey: CST_POOL_KEY, zeroForOne: input === 'ETH', exactAmount: amountIn, hookData: '0x' },
    ],
    blockNumber,
  });
  checkAmount(amountOut);
  return amountOut;
}

/** Round the loss allowance down, so even a one-wei quote has a positive minimum. */
export function minimumOutput(quotedOut: bigint, slippageBps: number): bigint {
  checkAmount(quotedOut);
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps > 500) {
    throw new RangeError('Invalid slippage');
  }
  return quotedOut - (quotedOut * BigInt(slippageBps)) / 10_000n;
}

/** First missing approval, requiring the router's allowance to last through the swap deadline. */
export async function getCstApproval(
  client: PublicClient,
  owner: Address,
  amountIn: bigint,
  deadline: bigint,
): Promise<CstApproval | null> {
  checkAmount(amountIn);
  checkDeadline(deadline);
  const [token, [permit, expiration]] = await Promise.all([
    client.readContract({
      address: CST_TOKEN_ADDRESS_ARBITRUM,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [owner, PERMIT2_ARBITRUM],
    }),
    client.readContract({
      address: PERMIT2_ARBITRUM,
      abi: permit2Abi,
      functionName: 'allowance',
      args: [owner, CST_TOKEN_ADDRESS_ARBITRUM, UNIVERSAL_ROUTER_ARBITRUM],
    }),
  ]);
  if (token < amountIn) return 'token';
  return permit < amountIn || BigInt(expiration) < deadline ? 'permit2' : null;
}

/** Both spenders are pinned, and neither is given an unlimited allowance. */
export function cstApprovalRequest(step: CstApproval, amountIn: bigint, deadline: bigint) {
  checkAmount(amountIn);
  checkDeadline(deadline);
  if (step === 'token') {
    return {
      to: CST_TOKEN_ADDRESS_ARBITRUM,
      value: 0n,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [PERMIT2_ARBITRUM, amountIn],
      }),
    } as const;
  }
  return {
    to: PERMIT2_ARBITRUM,
    value: 0n,
    data: encodeFunctionData({
      abi: permit2Abi,
      functionName: 'approve',
      args: [CST_TOKEN_ADDRESS_ARBITRUM, UNIVERSAL_ROUTER_ARBITRUM, amountIn, Number(deadline)],
    }),
  } as const;
}

interface CstSwapParams {
  input: SwapAsset;
  amountIn: bigint;
  minimumOut: bigint;
  deadline: bigint;
}

/** Universal Router 2.1.2: a single v4 pool, never an externally supplied route or recipient. */
export function cstSwapRequest({ input, amountIn, minimumOut, deadline }: CstSwapParams) {
  checkAmount(amountIn);
  checkAmount(minimumOut);
  checkDeadline(deadline);
  const zeroForOne = input === 'ETH';
  const { currency0, currency1 } = CST_POOL_KEY;
  // Unlike earlier releases, 2.1.2 includes minHopPriceX36. The absolute output
  // floor covers the entire single hop, so no separate per-hop limit is needed.
  const swap = encodeAbiParameters(
    parseAbiParameters(
      `(${poolKey}, bool zeroForOne, uint128 amountIn, uint128 amountOutMinimum, uint256 minHopPriceX36, bytes hookData)`,
    ),
    [
      {
        poolKey: CST_POOL_KEY,
        zeroForOne,
        amountIn,
        amountOutMinimum: minimumOut,
        minHopPriceX36: 0n,
        hookData: '0x',
      },
    ],
  );
  const payment = parseAbiParameters('address, uint256');
  const settle = encodeAbiParameters(payment, [zeroForOne ? currency0 : currency1, amountIn]);
  const take = encodeAbiParameters(payment, [zeroForOne ? currency1 : currency0, minimumOut]);
  // SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE_ALL. The router pays the full
  // output directly to msgSender(), including any improvement on the quote.
  const inputs = [
    encodeAbiParameters(parseAbiParameters('bytes, bytes[]'), ['0x060c0f', [swap, settle, take]]),
  ];
  // After V4_SWAP, SWEEP any unused native ETH back to the caller (address(1)
  // is the router's MSG_SENDER sentinel). Permit2 only pulls the actual debt.
  if (zeroForOne) {
    const sender = '0x0000000000000000000000000000000000000001';
    inputs.push(
      encodeAbiParameters(parseAbiParameters('address, address, uint256'), [currency0, sender, 0n]),
    );
  }
  return {
    to: UNIVERSAL_ROUTER_ARBITRUM,
    value: zeroForOne ? amountIn : 0n,
    data: encodeFunctionData({
      abi: routerAbi,
      functionName: 'execute',
      args: [zeroForOne ? '0x1004' : '0x10', inputs, deadline],
    }),
  } as const;
}
