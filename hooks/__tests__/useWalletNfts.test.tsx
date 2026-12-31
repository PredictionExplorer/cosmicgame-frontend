import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { usePublicClient } from 'wagmi';

import { networkConfig } from '@/config/networks';

import { useWalletNfts } from '../useWalletNfts';

jest.unmock('@tanstack/react-query');
jest.mock('wagmi', () => ({ usePublicClient: jest.fn() }));
jest.mock('@/config/networks', () => ({ networkConfig: { chainId: 42161 } }));
jest.mock('@/config/walletNftCollections', () => ({
  WALLET_NFT_COLLECTIONS: [
    { name: 'A', address: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
    { name: 'B', address: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
  ],
}));

const owner = '0x1111111111111111111111111111111111111111';
const other = '0x2222222222222222222222222222222222222222';
const ok = (result: bigint) => ({ status: 'success', result });
const failure = { status: 'failure', error: new Error('reverted') };
const getBlockNumber = jest.fn();
const multicall = jest.fn();
const rpc = { getBlockNumber, multicall, chain: { id: 42161 } };

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return (account: string | undefined = owner) =>
    renderHook(useWalletNfts, { wrapper, initialProps: account });
}

beforeEach(() => {
  getBlockNumber.mockReset().mockResolvedValue(100n);
  multicall.mockReset();
  networkConfig.chainId = 42161;
  (usePublicClient as jest.Mock).mockReset().mockReturnValue(rpc);
});

it('never queries missing or invalid owners, other networks, or a mismatched client', () => {
  const { result, rerender } = setup()('');
  rerender(undefined);
  rerender('0x123');
  networkConfig.chainId = 421614;
  rerender(owner);
  networkConfig.chainId = 42161;
  (usePublicClient as jest.Mock).mockReturnValue({ ...rpc, chain: { id: 421614 } });
  rerender(owner);
  result.current.loadMore();
  result.current.retry();
  expect(result.current).toMatchObject({
    items: [],
    isLoading: false,
    isError: false,
    partial: false,
  });
  expect(getBlockNumber).not.toHaveBeenCalled();
  expect(multicall).not.toHaveBeenCalled();
});

it('reads bounded pages from one block, interleaves collections and preserves exact IDs', async () => {
  const hugeId = 2n ** 256n - 1n;
  multicall
    .mockResolvedValueOnce([ok(12n), ok(1n)])
    .mockResolvedValueOnce([
      ok(0n),
      ok(hugeId),
      ...Array.from({ length: 10 }, (_, i) => ok(BigInt(i + 1))),
    ])
    .mockResolvedValueOnce([ok(999n)]);
  const { result } = setup()();
  expect(result.current.isLoading).toBe(true);
  await waitFor(() => expect(result.current.items).toHaveLength(12));
  expect(multicall).toHaveBeenCalledTimes(2);
  expect(multicall).toHaveBeenNthCalledWith(1, {
    blockNumber: 100n,
    contracts: ['a', 'b'].map((letter) =>
      expect.objectContaining({
        address: '0x' + letter.repeat(40),
        functionName: 'balanceOf',
        args: [owner],
      }),
    ),
  });
  expect(result.current.items[0]).toMatchObject({ name: 'A', tokenId: '0' });
  expect(result.current.items[1]).toMatchObject({ name: 'B', tokenId: hugeId.toString() });
  expect(result.current.hasMore).toBe(true);
  act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.hasMore).toBe(false));
  expect(result.current.items).toHaveLength(13);
  expect(result.current.partial).toBe(false);
  expect(getBlockNumber).toHaveBeenCalledTimes(1);
  expect(multicall).toHaveBeenNthCalledWith(3, {
    blockNumber: 100n,
    contracts: [
      expect.objectContaining({ functionName: 'tokenOfOwnerByIndex', args: [owner, 11n] }),
    ],
  });
});

it('returns successful reads when individual balances and IDs fail, and retries on demand', async () => {
  multicall
    .mockResolvedValueOnce([failure, ok(2n)])
    .mockResolvedValueOnce([ok(41n), failure])
    .mockResolvedValueOnce([ok(0n), ok(0n)]);
  const { result } = setup()();
  await waitFor(() => expect(result.current.partial).toBe(true));
  expect(result.current.items).toEqual([
    { name: 'B', address: '0x' + 'b'.repeat(40), tokenId: '41' },
  ]);
  expect(result.current.isError).toBe(false);
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.partial).toBe(false));
  expect(result.current.items).toEqual([]);
  expect(multicall).toHaveBeenCalledTimes(3);
});

it('distinguishes RPC and enumeration failures from an empty wallet', async () => {
  multicall
    .mockResolvedValueOnce([failure, failure])
    .mockResolvedValueOnce([ok(0n), ok(1n)])
    .mockResolvedValueOnce([failure])
    .mockResolvedValueOnce([ok(0n), ok(0n)]);
  const { result } = setup()();
  await waitFor(() => expect(result.current.isError).toBe(true));
  act(() => result.current.retry());
  await waitFor(() => expect(multicall).toHaveBeenCalledTimes(3));
  await waitFor(() => expect(result.current.isError).toBe(true));
  act(() => result.current.retry());
  await waitFor(() => expect(multicall).toHaveBeenCalledTimes(4));
  await waitFor(() =>
    expect(result.current).toMatchObject({
      items: [],
      isLoading: false,
      isError: false,
      partial: false,
    }),
  );
});

it('keeps the previous page available and retries the failed page at the same position', async () => {
  multicall
    .mockResolvedValueOnce([ok(2n ** 250n), ok(0n)])
    .mockResolvedValueOnce(Array.from({ length: 12 }, (_, i) => ok(BigInt(i))))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Array.from({ length: 12 }, (_, i) => ok(BigInt(i + 12))));
  const { result } = setup()();
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  expect(result.current.items).toHaveLength(12);
  act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.partial).toBe(true));
  expect(result.current.items).toHaveLength(12);
  expect(result.current.isError).toBe(false);
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.items).toHaveLength(24));
  expect(multicall.mock.calls[2]).toEqual(multicall.mock.calls[3]);
  expect(result.current.partial).toBe(false);
});

it('clears previous-wallet cards immediately and checks ownership afresh when reopened', async () => {
  const mount = setup();
  multicall
    .mockResolvedValueOnce([ok(1n), ok(0n)])
    .mockResolvedValueOnce([ok(7n)])
    .mockResolvedValueOnce([ok(0n), ok(0n)])
    .mockResolvedValueOnce([ok(0n), ok(0n)]);
  const { result, rerender, unmount } = mount();
  await waitFor(() => expect(result.current.items).toHaveLength(1));
  rerender(other);
  expect(result.current.items).toEqual([]);
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(multicall.mock.calls[2]?.[0].contracts[0].args).toEqual([other]);
  unmount();
  const again = mount();
  await waitFor(() => expect(again.result.current.items).toEqual([]));
  expect(multicall).toHaveBeenCalledTimes(4);
});
