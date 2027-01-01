import { formatEther, maxInt128, type PublicClient } from 'viem';
import { arbitrum } from 'viem/chains';

import { CST_TOKEN_ADDRESS_ARBITRUM } from '@/config/uniswap';
import { cstApprovalRequest, cstSwapRequest } from '@/lib/cstSwap';
import {
  canSubmitReview,
  IMPACT_LIMIT,
  parseSwapAmount,
  PERMIT_MINUTES,
  prepareSwapStep,
  priceImpact,
  QUOTE_LIFETIME_MS,
  readSwapBalances,
  readSwapQuote,
  type SwapReview,
} from '@/lib/swapReview';

jest.mock('viem', () => jest.requireActual('viem'));

const account = '0x1111111111111111111111111111111111111111';
const timestamp = 1_800_000_000n;
const sampledAtMs = Number(timestamp) * 1000;
const deadline = timestamp + 120n;
const pool = { sqrtPriceX96: 2n << 96n, feePpm: 10_000 };
const review: SwapReview = {
  input: 'ETH',
  amountIn: 2500n,
  amountOut: 9801n,
  feePpm: pool.feePpm,
  impact: 0.01,
  sampledAtMs,
  deadline,
  account,
  slippage: 50,
};

function mockClient() {
  const rpc = {
    getChainId: jest.fn().mockResolvedValue(arbitrum.id),
    getBlock: jest.fn().mockResolvedValue({ timestamp, number: 123n }),
    getBalance: jest.fn().mockResolvedValue(2n),
    readContract: jest.fn(),
    simulateContract: jest.fn().mockResolvedValue({ result: [review.amountOut, 12n] }),
    estimateGas: jest.fn().mockResolvedValue(120_000n),
    getGasPrice: jest.fn().mockResolvedValue(20_000_000n),
  };
  return { client: rpc as unknown as PublicClient, ...rpc };
}

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(sampledAtMs);
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('parseSwapAmount', () => {
  it('accepts decimal commas, fractional input and exact 18-place amounts', () => {
    expect(parseSwapAmount(' 1,25 ')).toBe(1_250_000_000_000_000_000n);
    expect(parseSwapAmount('.5')).toBe(500_000_000_000_000_000n);
    expect(parseSwapAmount('1.000000000000000001')).toBe(1_000_000_000_000_000_001n);
    expect(parseSwapAmount(formatEther(maxInt128))).toBe(maxInt128);
  });

  it.each([
    '',
    '.',
    '0',
    '0.00',
    '-1',
    '+1',
    '1e3',
    '0x10',
    '1,234.56',
    '1 000',
    '1.0000000000000000009',
    formatEther(maxInt128 + 1n),
  ])('rejects %j without rounding or truncating', (raw) => expect(parseSwapAmount(raw)).toBeNull());
});

describe('price impact and review validity', () => {
  it('uses reciprocal prices and excludes the fee in either direction', () => {
    // 4 CST/ETH. Either input has an expected output of 9,900 after the 1% fee.
    expect(priceImpact('ETH', 2500n, 9801n, pool)).toBeCloseTo(0.01, 10);
    expect(priceImpact('CST', 40_000n, 9801n, pool)).toBeCloseTo(0.01, 10);
    expect(priceImpact('ETH', 2500n, 9901n, pool)).toBe(0);
    expect(() => priceImpact('CST', 1n, 1n, pool)).toThrow(RangeError);
  });

  it('blocks exactly 10% impact and larger losses', () => {
    const allowed = (amountOut: bigint) =>
      canSubmitReview(
        { ...review, impact: priceImpact('ETH', 2500n, amountOut, pool) },
        sampledAtMs,
      );
    expect(allowed(8911n)).toBe(true);
    expect(allowed(8910n)).toBe(false);
    expect(allowed(8909n)).toBe(false);
  });

  it('rejects a future snapshot beyond clock tolerance and expires at the exact cutoff', () => {
    expect(canSubmitReview(review, sampledAtMs - 30_001)).toBe(false);
    expect(canSubmitReview(review, sampledAtMs + QUOTE_LIFETIME_MS - 1)).toBe(true);
    expect(canSubmitReview(review, sampledAtMs + QUOTE_LIFETIME_MS)).toBe(false);
  });
});

describe('readSwapQuote', () => {
  it('pins the pool, fee and simulation to the same block and uses its time for expiry', async () => {
    const { client, readContract, simulateContract } = mockClient();
    readContract.mockResolvedValue([pool.sqrtPriceX96, 0, 0, pool.feePpm]);
    const quote = await readSwapQuote(client, 'ETH', review.amountIn);
    expect(quote).toMatchObject({
      input: 'ETH',
      amountIn: review.amountIn,
      amountOut: review.amountOut,
      sampledAtMs,
      deadline,
      feePpm: pool.feePpm,
    });
    expect(quote.impact).toBeCloseTo(0.01, 10);
    expect(readContract).toHaveBeenCalledWith(expect.objectContaining({ blockNumber: 123n }));
    expect(simulateContract).toHaveBeenCalledWith(expect.objectContaining({ blockNumber: 123n }));
  });

  it.each([
    [421614, 0n],
    [arbitrum.id, -31n],
    [arbitrum.id, 31n],
  ] as const)(
    'refuses chain %i with a %s second offset before quoting',
    async (chainId, offset) => {
      const { client, getChainId, getBlock, simulateContract } = mockClient();
      getChainId.mockResolvedValue(chainId);
      getBlock.mockResolvedValue({ timestamp: timestamp + offset, number: 123n });
      await expect(readSwapQuote(client, 'CST', 1n)).rejects.toThrow(
        'Invalid Arbitrum One snapshot',
      );
      expect(simulateContract).not.toHaveBeenCalled();
    },
  );
});

describe('wallet balances and execution plan', () => {
  it('reads the same wallet’s native and CST balances', async () => {
    const { client, getBalance, readContract } = mockClient();
    readContract.mockResolvedValue(3n);
    await expect(readSwapBalances(client, account)).resolves.toEqual({ ETH: 2n, CST: 3n });
    expect(getBalance).toHaveBeenCalledWith({ address: account });
    expect(readContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: CST_TOKEN_ADDRESS_ARBITRUM,
        functionName: 'balanceOf',
        args: [account],
      }),
    );
  });

  it('skips permissions for ETH and estimates the exact reviewed transaction in wei', async () => {
    const { client, readContract, estimateGas } = mockClient();
    const request = cstSwapRequest({
      input: 'ETH',
      amountIn: review.amountIn,
      minimumOut: 9752n,
      deadline,
    });
    await expect(prepareSwapStep(client, review)).resolves.toEqual({
      approval: null,
      request,
      gasCost: 2_400_000_000_000n,
    });
    expect(readContract).not.toHaveBeenCalled();
    expect(estimateGas).toHaveBeenCalledWith({ ...request, account });
  });

  it('rechecks CST permissions and estimates one step at a time', async () => {
    const { client, readContract, estimateGas } = mockClient();
    const cstReview = { ...review, input: 'CST', amountIn: 40_000n } as const;
    const { amountIn } = cstReview;
    const expiry = timestamp + BigInt(PERMIT_MINUTES * 60);
    for (const approval of ['token', 'permit2', null] as const) {
      readContract
        .mockResolvedValueOnce(approval === 'token' ? 0n : amountIn)
        .mockResolvedValueOnce([amountIn, Number(approval ? timestamp : expiry), 1]);
      const request = approval
        ? cstApprovalRequest(approval, amountIn, expiry)
        : cstSwapRequest({ input: 'CST', amountIn, minimumOut: 9752n, deadline });
      await expect(prepareSwapStep(client, cstReview)).resolves.toMatchObject({
        approval,
        request,
      });
      expect(estimateGas).toHaveBeenLastCalledWith({ ...request, account });
    }
    expect(estimateGas).toHaveBeenCalledTimes(3);
  });

  it('refuses an invalid review or a changed network before building a transaction', async () => {
    const { client, getChainId, estimateGas } = mockClient();
    for (const invalid of [{ account: undefined }, { sampledAtMs: 0 }, { impact: IMPACT_LIMIT }]) {
      await expect(prepareSwapStep(client, { ...review, ...invalid })).rejects.toThrow();
    }
    getChainId.mockResolvedValue(421614);
    await expect(prepareSwapStep(client, review)).rejects.toThrow();
    expect(estimateGas).not.toHaveBeenCalled();
  });
});
