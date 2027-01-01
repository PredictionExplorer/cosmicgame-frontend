import {
  decodeAbiParameters,
  decodeFunctionData,
  encodeAbiParameters,
  erc20Abi,
  keccak256,
  maxInt128,
  padHex,
  parseAbi,
  parseAbiParameters,
  zeroAddress,
  type Log,
  type PublicClient,
} from 'viem';

import { CST_GECKOTERMINAL_POOL_URL } from '@/config/geckoterminal';
import {
  CST_POOL_ID,
  CST_POOL_KEY,
  CST_TOKEN_ADDRESS_ARBITRUM as cst,
  PERMIT2_ARBITRUM as permit2,
  UNISWAP_V4_POOL_MANAGER_ARBITRUM as manager,
  UNISWAP_V4_QUOTER_ARBITRUM,
  UNISWAP_V4_STATE_VIEW_ARBITRUM,
  UNIVERSAL_ROUTER_ARBITRUM as router,
} from '@/config/uniswap';

import {
  cstApprovalRequest,
  cstSwapRequest,
  decodeCstSwap,
  getCstApproval,
  minimumOutput,
  quoteCstSwap,
  readSwapPool,
} from '../cstSwap';

jest.mock('viem', () => jest.requireActual('viem'));

const owner = '0x00000000000000000000000000000000000000ab';
const deadline = 2_000_000_000n;
const amountIn = 10_000_000_000_000_001n;
const minimumOut = 12_345n;
const readContract = jest.fn();
const simulateContract = jest.fn();
const client = { readContract, simulateContract } as unknown as PublicClient;

beforeEach(() => {
  readContract.mockReset();
  simulateContract.mockReset();
});

describe('the native Arbitrum ETH/CST pool', () => {
  it('derives the exact pool ID listed on the site from the key used for swaps', () => {
    const { currency0, currency1, fee, tickSpacing, hooks } = CST_POOL_KEY;
    const encoded = encodeAbiParameters(
      parseAbiParameters('address,address,uint24,int24,address'),
      [currency0, currency1, fee, tickSpacing, hooks],
    );
    expect(keccak256(encoded)).toBe(CST_POOL_ID);
    expect(CST_GECKOTERMINAL_POOL_URL).toBe(
      `https://www.geckoterminal.com/arbitrum/pools/${CST_POOL_ID}`,
    );
  });

  it('uses the directional protocol fee and the LP fee on the remaining input', async () => {
    readContract.mockResolvedValue([123n, 0, (501 << 12) | 25, 3000]);
    await expect(readSwapPool(client, 'ETH', 42n)).resolves.toEqual({
      sqrtPriceX96: 123n,
      feePpm: 3025,
    });
    await expect(readSwapPool(client, 'CST', 42n)).resolves.toEqual({
      sqrtPriceX96: 123n,
      feePpm: 3500,
    });
    expect(readContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: UNISWAP_V4_STATE_VIEW_ARBITRUM,
        args: [CST_POOL_ID],
        blockNumber: 42n,
      }),
    );
  });

  it.each(['ETH', 'CST'] as const)(
    'quotes the exact %s input at the selected block',
    async (input) => {
      simulateContract.mockResolvedValue({ result: [123n, 55_000n] });
      await expect(quoteCstSwap(client, input, amountIn, 42n)).resolves.toBe(123n);
      expect(simulateContract).toHaveBeenCalledWith(
        expect.objectContaining({
          address: UNISWAP_V4_QUOTER_ARBITRUM,
          functionName: 'quoteExactInputSingle',
          blockNumber: 42n,
          args: [
            {
              poolKey: CST_POOL_KEY,
              zeroForOne: input === 'ETH',
              exactAmount: amountIn,
              hookData: '0x',
            },
          ],
        }),
      );
    },
  );

  it('rejects a missing pool, dust outputs and invalid input amounts', async () => {
    readContract.mockResolvedValue([0n, 0, 0, 0]);
    await expect(readSwapPool(client, 'ETH')).rejects.toThrow();
    await expect(quoteCstSwap(client, 'ETH', 0n)).rejects.toThrow();
    await expect(quoteCstSwap(client, 'ETH', maxInt128 + 1n)).rejects.toThrow();
    expect(simulateContract).not.toHaveBeenCalled();
    simulateContract.mockResolvedValue({ result: [0n, 55_000n] });
    await expect(quoteCstSwap(client, 'ETH', 1n)).rejects.toThrow();
  });
});

describe('Universal Router calldata', () => {
  it('applies slippage in integer units without exceeding the chosen loss allowance', () => {
    expect(minimumOutput(amountIn, 50)).toBe(9_950_000_000_000_001n);
    expect(minimumOutput(1n, 50)).toBe(1n);
    expect(minimumOutput(1n, 0)).toBe(1n);
    for (const bps of [-1, 0.1, 501, NaN]) expect(() => minimumOutput(100n, bps)).toThrow();
  });

  it.each(['ETH', 'CST'] as const)('bounds %s payment, output and execution time', (input) => {
    const native = input === 'ETH';
    const request = cstSwapRequest({ input, amountIn, minimumOut, deadline });
    expect(request.to).toBe(router);
    expect(request.value).toBe(native ? amountIn : 0n);
    const {
      args: [commands, inputs, expiry],
    } = decodeFunctionData({
      abi: parseAbi(['function execute(bytes,bytes[],uint256) payable']),
      data: request.data,
    });
    expect(expiry).toBe(deadline);
    expect(commands).toBe(native ? '0x1004' : '0x10');
    expect(inputs).toHaveLength(native ? 2 : 1);
    const [actions, params] = decodeAbiParameters(parseAbiParameters('bytes,bytes[]'), inputs[0]!);
    expect(actions).toBe('0x060c0f');
    expect(params).toHaveLength(3);
    const [swap] = decodeAbiParameters(
      parseAbiParameters(
        '((address,address,uint24,int24,address),bool,uint128,uint128,uint256,bytes)',
      ),
      params[0]!,
    );
    expect(swap).toEqual([
      [zeroAddress, cst, 100, 1, zeroAddress],
      native,
      amountIn,
      minimumOut,
      0n,
      '0x',
    ]);
    const payment = parseAbiParameters('address,uint256');
    expect(decodeAbiParameters(payment, params[1]!)).toEqual([
      native ? zeroAddress : cst,
      amountIn,
    ]);
    expect(decodeAbiParameters(payment, params[2]!)).toEqual([
      native ? cst : zeroAddress,
      minimumOut,
    ]);
    if (native) {
      expect(
        decodeAbiParameters(parseAbiParameters('address,address,uint256'), inputs[1]!),
      ).toEqual([zeroAddress, '0x0000000000000000000000000000000000000001', 0n]);
    }
  });

  it('refuses a zero minimum, out-of-range amounts and invalid expiry', () => {
    const params = { input: 'ETH', amountIn, minimumOut, deadline } as const;
    for (const invalid of [0n, -1n, maxInt128 + 1n]) {
      expect(() => cstSwapRequest({ ...params, minimumOut: invalid })).toThrow();
      expect(() => cstSwapRequest({ ...params, amountIn: invalid })).toThrow();
      expect(() => cstApprovalRequest('token', invalid, deadline)).toThrow();
    }
    expect(() => cstSwapRequest({ ...params, deadline: 0n })).toThrow();
    expect(() => cstApprovalRequest('permit2', amountIn, 1n << 48n)).toThrow();
  });
});

describe('CST approvals', () => {
  it.each([
    [0n, 0n, 0n, 'token'],
    [amountIn, amountIn - 1n, deadline, 'permit2'],
    [amountIn, amountIn, deadline - 1n, 'permit2'],
    [amountIn, amountIn, deadline, null],
  ] as const)('checks token=%s, permit=%s, expiration=%s', async (token, permit, expiry, step) => {
    readContract.mockResolvedValueOnce(token).mockResolvedValueOnce([permit, Number(expiry), 4]);
    await expect(getCstApproval(client, owner, amountIn, deadline)).resolves.toBe(step);
    expect(readContract).toHaveBeenCalledWith(
      expect.objectContaining({ address: cst, args: [owner, permit2] }),
    );
    expect(readContract).toHaveBeenCalledWith(
      expect.objectContaining({ address: permit2, args: [owner, cst, router] }),
    );
  });

  it('approves only the exact input for the two pinned spenders', () => {
    const first = cstApprovalRequest('token', amountIn, deadline);
    expect(first).toMatchObject({ to: cst, value: 0n });
    expect(decodeFunctionData({ abi: erc20Abi, data: first.data })).toEqual({
      functionName: 'approve',
      args: [permit2, amountIn],
    });
    const second = cstApprovalRequest('permit2', amountIn, deadline);
    expect(second).toMatchObject({ to: permit2, value: 0n });
    const abi = parseAbi(['function approve(address,address,uint160,uint48)']);
    expect(decodeFunctionData({ abi, data: second.data }).args).toEqual([
      cst,
      router,
      amountIn,
      Number(deadline),
    ]);
  });
});

describe('confirmed swap receipts', () => {
  const topic = '0x40e9cecb9f5f1f1c5b9c97dec2917b7ee92e57ba5563708daca94dd84ad7112f';
  const sender = padHex(router, { size: 32 });
  function swapLog(amount0: bigint, amount1: bigint): Log {
    return {
      address: manager.toLowerCase() as Log['address'],
      blockHash: null,
      blockNumber: null,
      transactionHash: null,
      transactionIndex: null,
      logIndex: null,
      removed: false,
      topics: [topic, CST_POOL_ID, sender],
      data: encodeAbiParameters(parseAbiParameters('int128,int128,uint160,uint128,int24,uint24'), [
        amount0,
        amount1,
        1n << 96n,
        10n ** 20n,
        0,
        125,
      ]),
    };
  }
  const buy = swapLog(-amountIn, minimumOut);
  const sell = swapLog(minimumOut, -amountIn);

  it('reads the actual signed deltas in both directions and ignores unrelated logs', () => {
    const unrelated: Log[] = [
      { ...buy, address: cst },
      { ...buy, topics: [topic, CST_POOL_ID, padHex(owner, { size: 32 })] },
      { ...buy, topics: [topic, padHex(owner, { size: 32 }), sender] },
      { ...buy, topics: [CST_POOL_ID, CST_POOL_ID, sender] },
      { ...buy, removed: true },
    ];
    expect(decodeCstSwap(unrelated, 'ETH')).toBeUndefined();
    expect(decodeCstSwap([...unrelated, buy], 'ETH')).toEqual({ amountIn, amountOut: minimumOut });
    expect(decodeCstSwap([sell], 'CST')).toEqual({ amountIn, amountOut: minimumOut });
  });

  it('omits amounts for ambiguous, reversed or zero-value swaps', () => {
    expect(decodeCstSwap([buy, buy], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([buy, sell], 'CST')).toBeUndefined();
    expect(decodeCstSwap([sell], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([swapLog(0n, 1n)], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([swapLog(-1n, 0n)], 'ETH')).toBeUndefined();
  });

  it('does not throw on missing, malformed or truncated receipts', () => {
    expect(decodeCstSwap(undefined, 'ETH')).toBeUndefined();
    expect(decodeCstSwap([], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([{} as Log], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([{ ...buy, data: '0x00' }], 'ETH')).toBeUndefined();
    expect(decodeCstSwap([{ ...buy, topics: [] }], 'ETH')).toBeUndefined();
  });
});
