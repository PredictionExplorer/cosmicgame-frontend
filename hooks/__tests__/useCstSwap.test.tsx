import * as query from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { parseEther } from 'viem';
import { arbitrum, arbitrumSepolia } from 'viem/chains';

import { CST_TOKEN_ADDRESS_ARBITRUM, UNIVERSAL_ROUTER_ARBITRUM } from '@/config/uniswap';
import * as review from '@/lib/swapReview';

jest.unmock('@tanstack/react-query');
jest.unmock('viem');
jest.mock('wagmi', () => ({
  useConfig: () => ({}),
  useConnection: () => ({ address: mockAddress }),
  usePublicClient: () => mockClient,
}));
jest.mock('@wagmi/core', () => ({ getWalletClient: () => mockWallet }));
jest.mock('@/hooks/useRequireChain', () => ({ useRequireChain: () => mockNetwork }));
jest.mock('@/lib/swapReview', () => ({
  ...jest.requireActual('@/lib/swapReview'),
  readSwapQuote: jest.fn(),
  readSwapBalances: jest.fn(),
  prepareSwapStep: jest.fn(),
}));

const owner = '0x1111111111111111111111111111111111111111';
const other = '0x2222222222222222222222222222222222222222';
const hash = '0x1234';
const mockNetwork = { isWrongChain: false, ensureCorrectChain: jest.fn() };
let mockAddress: string | undefined;
const mockClient = {
  getChainId: jest.fn(),
  call: jest.fn(),
  waitForTransactionReceipt: jest.fn(),
};
const mockWallet = {
  account: { address: owner },
  getChainId: jest.fn(),
  getAddresses: jest.fn(),
  sendTransaction: jest.fn(),
};
const quote = jest.mocked(review.readSwapQuote);
const prepare = jest.mocked(review.prepareSwapStep);
const request = { to: UNIVERSAL_ROUTER_ARBITRUM, data: '0xabcd', value: parseEther('1') } as const;

// The hook snapshots its app network on import. Share React and the query
// provider across isolated loads so both build configurations exercise real hooks.
function loadHook(chainId: number, preview = false) {
  let hook!: typeof import('../useCstSwap').useCstSwap;
  const env = jest.replaceProperty(process, 'env', {
    ...process.env,
    NEXT_PUBLIC_SWAP_PREVIEW: preview ? '1' : '0',
  });
  try {
    jest.isolateModules(() => {
      jest.doMock('react', () => React);
      jest.doMock('@tanstack/react-query', () => query);
      jest.doMock('@/lib/swapReview', () => review);
      jest.doMock('@/config/chains', () => ({ activeChain: { id: chainId } }));
      hook = jest.requireActual<typeof import('../useCstSwap')>('../useCstSwap').useCstSwap;
    });
    return hook;
  } finally {
    env.restore();
  }
}

const useSwap = loadHook(arbitrum.id);
const useTestnetPreview = loadHook(arbitrumSepolia.id);
const useMainnetPreview = loadHook(arbitrum.id, true);

function mount(useHook = useSwap) {
  const client = new query.QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <query.QueryClientProvider client={client}>{children}</query.QueryClientProvider>
  );
  return renderHook((open: boolean) => useHook(open), { initialProps: true, wrapper });
}

async function reviewed(asset: 'ETH' | 'CST' = 'ETH') {
  const hook = mount();
  act(() => hook.result.current.edit('1', asset));
  await waitFor(() => expect(hook.result.current.current?.amountIn).toBe(parseEther('1')));
  act(() => hook.result.current.startReview());
  await waitFor(() => expect(hook.result.current.step.isSuccess).toBe(true));
  return hook;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  mockAddress = owner;
  mockNetwork.isWrongChain = false;
  mockNetwork.ensureCorrectChain.mockResolvedValue(true);
  mockClient.getChainId.mockResolvedValue(arbitrum.id);
  mockClient.call.mockResolvedValue({});
  mockClient.waitForTransactionReceipt.mockResolvedValue({
    status: 'success',
    transactionHash: hash,
  });
  mockWallet.getChainId.mockResolvedValue(arbitrum.id);
  mockWallet.getAddresses.mockResolvedValue([owner]);
  mockWallet.sendTransaction.mockResolvedValue(hash);
  jest
    .mocked(review.readSwapBalances)
    .mockResolvedValue({ ETH: parseEther('5'), CST: parseEther('10') });
  quote.mockImplementation(async (_, input, amountIn) => ({
    input,
    amountIn,
    amountOut: amountIn * 2n,
    sampledAtMs: Date.now(),
    deadline: BigInt(Math.floor(Date.now() / 1000) + 120),
    impact: 0.001,
    feePpm: 100,
  }));
  prepare.mockResolvedValue({ request, approval: null, gasCost: 42n });
});

afterEach(() => jest.useRealTimers());

it('debounces typing and discards the old result on reversal or invalid input', async () => {
  const { result, rerender } = mount();
  act(() => result.current.edit('1'));
  act(() => jest.advanceTimersByTime(250));
  act(() => result.current.edit('12'));
  act(() => jest.advanceTimersByTime(299));
  expect(quote).not.toHaveBeenCalled();
  await waitFor(() => expect(result.current.current?.input).toBe('ETH'));
  expect(quote).toHaveBeenCalledTimes(1);
  expect(quote).toHaveBeenCalledWith(mockClient, 'ETH', parseEther('12'));
  act(() => result.current.edit('12', 'CST'));
  expect(result.current.current).toBeUndefined();
  await waitFor(() => expect(result.current.current?.input).toBe('CST'));
  act(() => result.current.edit('1e4'));
  expect(result.current.current).toBeUndefined();
  rerender(false);
  act(() => result.current.edit('2'));
  act(() => jest.advanceTimersByTime(500));
  expect(quote).toHaveBeenCalledTimes(2);
});

it.each([
  ['testnet', useTestnetPreview],
  ['preview flag', useMainnetPreview],
] as const)(
  'previews quotes without accessing the connected wallet (%s)',
  async (_, usePreview) => {
    const { result } = mount(usePreview);
    expect(result.current.preview).toBe(true);
    expect(result.current.account).toBeUndefined();
    act(() => result.current.edit('1'));
    await waitFor(() => expect(result.current.current?.input).toBe('ETH'));
    if (usePreview === useTestnetPreview)
      expect(quote.mock.calls[0]?.[0].chain?.id).toBe(arbitrum.id);
    act(() => result.current.startReview());
    await act(() => result.current.submit());
    expect(review.readSwapBalances).not.toHaveBeenCalled();
    expect(prepare).not.toHaveBeenCalled();
    expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
  },
);

it('requires the connected account and network to match the reviewed swap', async () => {
  const { result, rerender } = await reviewed();
  mockAddress = other;
  rerender(true);
  expect(result.current.changed).toBe(true);
  await act(() => result.current.submit());
  mockAddress = owner;
  mockNetwork.isWrongChain = true;
  rerender(true);
  expect(result.current.changed).toBe(true);
  await act(() => result.current.submit());
  expect(mockNetwork.ensureCorrectChain).not.toHaveBeenCalled();
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
});

it.each([
  ['network guard', () => mockNetwork.ensureCorrectChain.mockResolvedValue(false)],
  ['RPC chain', () => mockClient.getChainId.mockResolvedValue(arbitrumSepolia.id)],
  ['wallet chain', () => mockWallet.getChainId.mockResolvedValue(arbitrumSepolia.id)],
  ['wallet address', () => mockWallet.getAddresses.mockResolvedValue([other])],
] as const)('rechecks the %s at submission and refuses a mismatch', async (_, change) => {
  const { result } = await reviewed();
  change();
  await act(() => result.current.submit());
  expect(result.current.tx.status).toBe('accountChanged');
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
});

it('will not open a new wallet prompt after closing the review', async () => {
  const { result, rerender } = await reviewed();
  rerender(false);
  await act(() => result.current.submit());
  expect(mockNetwork.ensureCorrectChain).not.toHaveBeenCalled();
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
});

it.each(['close and reopen', 'unmount', 'account change', 'network change'])(
  'cancels a pending simulation before signing on %s',
  async (interruption) => {
    const { result, rerender, unmount } = await reviewed('CST');
    let finish!: () => void;
    mockClient.call.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.submit();
    });
    expect(mockClient.call).toHaveBeenCalledTimes(1);
    if (interruption === 'unmount') {
      unmount();
    } else if (interruption === 'close and reopen') {
      rerender(false);
      rerender(true);
    } else {
      if (interruption === 'account change') mockAddress = other;
      else mockNetwork.isWrongChain = true;
      rerender(true);
      mockAddress = owner;
      mockNetwork.isWrongChain = false;
      rerender(true);
    }
    await act(async () => {
      finish();
      await pending;
    });
    expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
    if (interruption !== 'unmount') expect(result.current.busy).toBe(false);
  },
);

it('continues receipt tracking when the dialog closes after submission', async () => {
  const { result, rerender } = await reviewed();
  let finish!: () => void;
  mockClient.waitForTransactionReceipt.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve({ status: 'success', transactionHash: hash });
    }),
  );
  let pending!: Promise<void>;
  await act(async () => {
    pending = result.current.submit();
  });
  expect(result.current.tx).toEqual({ status: 'pending', hash });
  rerender(false);
  await act(async () => {
    finish();
    await pending;
  });
  rerender(true);
  expect(result.current.tx).toEqual({ status: 'success', hash });
  expect(mockWallet.sendTransaction).toHaveBeenCalledTimes(1);
});

it('refuses a quote that expires while re-simulating the transaction', async () => {
  const { result } = await reviewed();
  mockClient.call.mockImplementationOnce(async () => {
    jest.setSystemTime(Date.now() + review.QUOTE_LIFETIME_MS);
  });
  await act(() => result.current.submit());
  expect(result.current.tx.status).toBe('expired');
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
});

it('freezes reviewed amounts until an expired quote is explicitly refreshed', async () => {
  const { result } = await reviewed();
  act(() => jest.advanceTimersByTime(review.QUOTE_LIFETIME_MS + 1000));
  expect(result.current.expired).toBe(true);
  expect(quote).toHaveBeenCalledTimes(1);
  await act(() => result.current.submit());
  expect(mockNetwork.ensureCorrectChain).not.toHaveBeenCalled();
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
  act(() => result.current.refresh());
  await waitFor(() => expect(result.current.expired).toBe(false));
  expect(result.current.review).toBeNull();
  expect(quote).toHaveBeenCalledTimes(2);
});

it('will not sign if the reviewed call reverts', async () => {
  const { result } = await reviewed();
  mockClient.call.mockRejectedValueOnce(new Error('reverted'));
  await act(() => result.current.submit());
  expect(result.current.tx.status).toBe('failed');
  expect(mockWallet.sendTransaction).not.toHaveBeenCalled();
});

it('submits the exact simulated request once even with simultaneous clicks', async () => {
  const { result } = await reviewed();
  await act(async () => {
    await Promise.all([result.current.submit(), result.current.submit()]);
  });
  expect(mockClient.call).toHaveBeenCalledWith({ account: owner, ...request });
  expect(mockWallet.sendTransaction).toHaveBeenCalledWith({
    account: owner,
    chain: expect.objectContaining({ id: arbitrum.id }),
    ...request,
  });
  expect(mockWallet.sendTransaction).toHaveBeenCalledTimes(1);
  expect(result.current.tx).toEqual({ status: 'success', hash });
});

it('checks allowances again after approval and waits for a separate confirmation', async () => {
  const approval = { to: CST_TOKEN_ADDRESS_ARBITRUM, data: '0xaaaa', value: 0n } as const;
  prepare.mockResolvedValueOnce({ request: approval, approval: 'token', gasCost: 20n });
  const { result } = await reviewed('CST');
  await act(() => result.current.submit());
  expect(result.current.tx).toEqual({ status: 'approved', hash });
  await waitFor(() => expect(result.current.step.data?.approval).toBeNull());
  expect(mockWallet.sendTransaction).toHaveBeenCalledTimes(1);
  expect(mockWallet.sendTransaction).toHaveBeenCalledWith(expect.objectContaining(approval));
});

it('distinguishes wallet rejection from a broadcast with an unknown outcome', async () => {
  const { result } = await reviewed();
  mockWallet.sendTransaction.mockRejectedValueOnce({ code: 4001 });
  await act(() => result.current.submit());
  expect(result.current.tx.status).toBe('cancelled');
  expect(mockClient.waitForTransactionReceipt).not.toHaveBeenCalled();
  mockClient.waitForTransactionReceipt.mockRejectedValueOnce(new Error('timeout'));
  await act(() => result.current.submit());
  expect(result.current.tx).toEqual({ status: 'unknown', hash });
  await act(() => result.current.submit());
  expect(mockWallet.sendTransaction).toHaveBeenCalledTimes(2);
});

it('reports a reverted receipt as a failed swap with its transaction hash', async () => {
  const { result } = await reviewed();
  mockClient.waitForTransactionReceipt.mockResolvedValueOnce({
    status: 'reverted',
    transactionHash: hash,
  });
  await act(() => result.current.submit());
  expect(result.current.tx).toEqual({ status: 'failed', hash });
  await act(() => result.current.submit());
  expect(mockWallet.sendTransaction).toHaveBeenCalledTimes(1);
});

it('never reports a successful replacement cancellation as a confirmed swap', async () => {
  const { result } = await reviewed();
  mockClient.waitForTransactionReceipt.mockImplementationOnce(async ({ onReplaced }) => {
    onReplaced({ reason: 'cancelled', transaction: { hash: '0xffff' } });
    return { status: 'success', transactionHash: '0xffff' };
  });
  await act(() => result.current.submit());
  expect(result.current.tx).toEqual({ status: 'cancelled', hash: '0xffff' });
});
