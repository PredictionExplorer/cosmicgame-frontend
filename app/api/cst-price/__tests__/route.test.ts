/**
 * @jest-environment node
 */
import { createPublicClient } from 'viem';

import { CST_POOL_ID, UNISWAP_V4_STATE_VIEW_ARBITRUM } from '@/config/uniswap';

import { GET } from '../route';

jest.mock('viem', () => ({
  ...jest.requireActual('viem'),
  createPublicClient: jest.fn(),
}));

const multicall = jest.fn();
let timestamp = 1_800_000_000n;

function snapshot({
  chain = 42161n,
  block = timestamp,
  sqrt = 100n << 96n,
  liquidity = 5n,
  answer = 2500_00000000n,
  updatedAt = timestamp - 60n,
  decimals = 8,
  sequencer = 0n,
  startedAt = timestamp - 5000n,
} = {}) {
  return [
    chain,
    block,
    [sqrt, 0, 0, 100],
    liquidity,
    [1n, answer, updatedAt, updatedAt, 1n],
    decimals,
    [1n, sequencer, startedAt, startedAt, 1n],
  ];
}

beforeEach(() => {
  timestamp += 60n;
  jest.spyOn(Date, 'now').mockReturnValue(Number(timestamp) * 1_000);
  jest
    .mocked(createPublicClient)
    .mockReturnValue({ multicall } as unknown as ReturnType<typeof createPublicClient>);
  multicall.mockReset().mockResolvedValue(snapshot());
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('GET /api/cst-price', () => {
  it('converts CST per ETH to USD per CST, coalescing simultaneous and recent reads', async () => {
    const [response] = await Promise.all([GET(), GET()]);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toContain('s-maxage=15');
    const expected = { ethUsd: 2500, cstUsd: 0.25, sampledAtMs: Date.now() };
    await expect(response.json()).resolves.toEqual(expected);
    await expect((await GET()).json()).resolves.toEqual(expected);
    expect(multicall).toHaveBeenCalledTimes(1);
    expect(multicall).toHaveBeenCalledWith(
      expect.objectContaining({
        contracts: expect.arrayContaining([
          expect.objectContaining({
            functionName: 'getSlot0',
            address: UNISWAP_V4_STATE_VIEW_ARBITRUM,
            args: [CST_POOL_ID],
          }),
        ]),
      }),
    );
  });

  it('fails over to another RPC if a successful request reads a lagging block', async () => {
    multicall.mockResolvedValueOnce(snapshot({ block: timestamp - 90n }));
    expect((await GET()).status).toBe(200);
    expect(multicall).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['wrong network', () => ({ chain: 421614n })],
    ['empty active liquidity', () => ({ liquidity: 0n })],
    ['uninitialized pool', () => ({ sqrt: 0n })],
    ['stale ETH feed', () => ({ updatedAt: timestamp - 1801n })],
    ['future ETH feed', () => ({ updatedAt: timestamp + 1n })],
    ['invalid ETH answer', () => ({ answer: -1n })],
    ['unexpected ETH feed decimals', () => ({ decimals: 18 })],
    ['sequencer outage', () => ({ sequencer: 1n })],
    ['uninitialized sequencer feed', () => ({ startedAt: 0n })],
    ['sequencer grace period', () => ({ startedAt: timestamp - 120n })],
  ] as const)('does not publish a price during %s', async (_, overrides) => {
    multicall.mockResolvedValue(snapshot(overrides()));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    await expect(response.json()).resolves.toBeNull();
  });

  it('recovers after all upstreams fail, without exposing diagnostics', async () => {
    multicall.mockRejectedValue(new Error('RPC diagnostic'));
    const response = await GET();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toBeNull();
    multicall.mockResolvedValue(snapshot());
    expect((await GET()).status).toBe(200);
  });
});
