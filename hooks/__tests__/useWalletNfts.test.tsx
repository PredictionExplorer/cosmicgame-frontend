import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { usePublicClient } from 'wagmi';

import { networkConfig } from '@/config/networks';
import { useContractAddresses } from '@/contexts/ContractAddressesContext';

import { useWalletNfts } from '../useWalletNfts';

jest.unmock('@tanstack/react-query');
jest.mock('wagmi', () => ({ usePublicClient: jest.fn() }));
jest.mock('@/config/networks', () => ({ networkConfig: { chainId: 42161 } }));
jest.mock('@/contexts/ContractAddressesContext', () => ({ useContractAddresses: jest.fn() }));
jest.mock('@/config/walletNftCollections', () => ({
  WALLET_NFT_COLLECTIONS: [
    { name: 'A', address: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
    { name: 'B', address: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
  ],
}));

const owner = '0x1111111111111111111111111111111111111111';
const other = '0x2222222222222222222222222222222222222222';
const cosmicSignature = '0xcccccccccccccccccccccccccccccccccccccccc';
const randomWalkNft = '0xdddddddddddddddddddddddddddddddddddddddd';
const deployment = useContractAddresses as jest.Mock;
const ok = (result: bigint) => ({ status: 'success', result });
const failure = { status: 'failure', error: new Error('reverted') };
const getBlockNumber = jest.fn();
const multicall = jest.fn();
const rpc = { getBlockNumber, multicall, chain: { id: 42161, contracts: { multicall3: {} } } };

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
  deployment.mockReset().mockReturnValue({ cosmicSignature: '', randomWalkNft: '' });
  (usePublicClient as jest.Mock).mockReset().mockReturnValue(rpc);
});

it('never queries missing or invalid owners, an empty registry, or a mismatched client', () => {
  const { result, rerender } = setup()('');
  rerender(undefined);
  rerender('0x123');
  rerender('0x' + '0'.repeat(40));
  networkConfig.chainId = 421614;
  (usePublicClient as jest.Mock).mockReturnValue({ ...rpc, chain: { id: 421614 } });
  rerender(owner);
  networkConfig.chainId = 42161;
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

it('includes both protocol collections and lists every wallet-held Random Walk without a discount check', async () => {
  deployment.mockReturnValue({ cosmicSignature, randomWalkNft });
  multicall
    .mockResolvedValueOnce([ok(1n), ok(2n), ok(1n), ok(0n)])
    .mockResolvedValueOnce([ok(0n), ok(19n), ok(19n), ok(20n)]);
  const { result } = setup()();
  await waitFor(() =>
    expect(result.current.items).toEqual([
      { address: cosmicSignature, name: 'Cosmic Signature', kind: 'cosmic', tokenId: '0' },
      { address: randomWalkNft, name: 'Random Walk', kind: 'randomWalk', tokenId: '19' },
      { address: '0x' + 'a'.repeat(40), name: 'A', tokenId: '19' },
      { address: randomWalkNft, name: 'Random Walk', kind: 'randomWalk', tokenId: '20' },
    ]),
  );
  expect(multicall).toHaveBeenCalledTimes(2);
  expect(multicall.mock.calls[1]?.[0].contracts).toEqual(
    [0n, 0n, 0n, 1n].map((index) =>
      expect.objectContaining({ functionName: 'tokenOfOwnerByIndex', args: [owner, index] }),
    ),
  );
});

it.each([
  [421614, false],
  [31337, true],
] as const)('reads only the two deployment addresses on chain %i', async (chainId, deployless) => {
  networkConfig.chainId = chainId;
  (usePublicClient as jest.Mock).mockReturnValue({
    ...rpc,
    chain: { id: chainId, contracts: deployless ? {} : rpc.chain.contracts },
  });
  deployment.mockReturnValue({ cosmicSignature, randomWalkNft });
  multicall.mockResolvedValueOnce([ok(0n), ok(1n)]).mockResolvedValueOnce([ok(0n)]);
  const { result } = setup()();
  await waitFor(() => expect(result.current.items).toHaveLength(1));
  expect(usePublicClient).toHaveBeenCalledWith({ chainId });
  expect(multicall.mock.calls[0]?.[0]).toMatchObject({
    deployless,
    contracts: [{ address: cosmicSignature }, { address: randomWalkNft }],
  });
  expect(multicall.mock.calls[1]?.[0]).toMatchObject({
    deployless,
    contracts: [{ address: randomWalkNft }],
  });
});

it('ignores invalid deployment data and refreshes the same wallet after addresses arrive without duplicates', async () => {
  deployment.mockReturnValue({ cosmicSignature: '0x' + '0'.repeat(40), randomWalkNft: 'bad' });
  multicall
    .mockResolvedValueOnce([ok(0n), ok(0n)])
    .mockResolvedValueOnce([ok(1n), ok(0n), ok(0n)])
    .mockResolvedValueOnce([ok(17n)]);
  const { result, rerender } = setup()();
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(multicall.mock.calls[0]?.[0].contracts).toHaveLength(2);
  deployment.mockReturnValue({ cosmicSignature, randomWalkNft: cosmicSignature });
  rerender(owner);
  await waitFor(() => expect(result.current.items).toHaveLength(1));
  expect(multicall.mock.calls[1]?.[0].contracts).toHaveLength(3);
  expect(result.current.items[0]).toMatchObject({ kind: 'cosmic', address: cosmicSignature });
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
    deployless: false,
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
    deployless: false,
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
