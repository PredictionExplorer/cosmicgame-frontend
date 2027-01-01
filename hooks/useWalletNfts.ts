'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { isAddress, parseAbi, zeroAddress, type Address, type PublicClient } from 'viem';
import { usePublicClient } from 'wagmi';

import { networkConfig } from '@/config/networks';
import { WALLET_NFT_COLLECTIONS } from '@/config/walletNftCollections';
import { useContractAddresses } from '@/contexts/ContractAddressesContext';

const PAGE_SIZE = 12;
const abi = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
]);

export interface WalletNftCollection {
  address: Address;
  name: string;
  kind?: 'cosmic' | 'randomWalk' | 'openSea';
}

export interface WalletNft extends WalletNftCollection {
  tokenId: string;
}

/** Both protocol NFTs support ERC721Enumerable. The discount selector's
 * used-token filter doesn't apply to transfers of wallet-held Random Walks. */
export function useWalletNftCollections(): readonly WalletNftCollection[] {
  const { cosmicSignature, randomWalkNft } = useContractAddresses();
  const collections: WalletNftCollection[] = [];
  if (isAddress(cosmicSignature) && cosmicSignature !== zeroAddress) {
    collections.push({ address: cosmicSignature, name: 'Cosmic Signature', kind: 'cosmic' });
  }
  if (isAddress(randomWalkNft) && randomWalkNft !== zeroAddress) {
    collections.push({ address: randomWalkNft, name: 'Random Walk', kind: 'randomWalk' });
  }
  if (networkConfig.chainId === 42161) collections.push(...WALLET_NFT_COLLECTIONS);
  const unique = new Set<string>();
  return collections.filter(({ address }) => {
    const key = address.toLowerCase();
    if (unique.has(key)) return false;
    unique.add(key);
    return true;
  });
}

interface Cursor {
  blockNumber: bigint;
  pending: { collection: WalletNftCollection; index: bigint; count: bigint }[];
}

/** Owner indexes can shift after a transfer. Page through one snapshot, then
 * let the Gesture form verify the selected token against current ownership. */
async function readPage(
  client: PublicClient,
  owner: Address,
  collections: readonly WalletNftCollection[],
  cursor: Cursor | null,
  signal: AbortSignal,
) {
  const blockNumber = cursor?.blockNumber ?? (await client.getBlockNumber({ cacheTime: 0 }));
  // The local harness chain does not have Multicall3 deployed.
  const snapshot = { blockNumber, deployless: !client.chain?.contracts?.multicall3 };
  const pending = cursor?.pending.slice() ?? [];
  let partial = false;
  if (!cursor) {
    signal.throwIfAborted();
    const balances = await client.multicall({
      ...snapshot,
      contracts: collections.map(
        ({ address }) =>
          ({
            address,
            abi,
            functionName: 'balanceOf',
            args: [owner],
          }) as const,
      ),
    });
    if (balances.every((entry) => entry.status === 'failure'))
      throw new Error('NFT balances unavailable');
    collections.forEach((collection, i) => {
      const count = balances[i]?.result;
      if (count === undefined) partial = true;
      else if (count > 0n) pending.push({ collection, index: 0n, count });
    });
  }

  // Interleave collections so a large balance doesn't bury the others.
  // Only allocate the requested page, even for an enormous uint256 balance.
  const page: Cursor['pending'] = [];
  while (pending.length && page.length < PAGE_SIZE) {
    const entry = pending.shift()!;
    page.push(entry);
    if (entry.index + 1n < entry.count) pending.push({ ...entry, index: entry.index + 1n });
  }
  const items: WalletNft[] = [];
  if (page.length) {
    signal.throwIfAborted();
    const ids = await client.multicall({
      ...snapshot,
      contracts: page.map(
        ({ collection, index }) =>
          ({
            address: collection.address,
            abi,
            functionName: 'tokenOfOwnerByIndex',
            args: [owner, index],
          }) as const,
      ),
    });
    page.forEach(({ collection }, i) => {
      const id = ids[i]?.result;
      if (id === undefined) partial = true;
      else items.push({ ...collection, tokenId: id.toString() });
    });
    if (!items.length) throw new Error('NFT IDs unavailable');
  }
  return { items, partial, next: pending.length ? { blockNumber, pending } : null };
}

/** Read only the active deployment's collections through its configured RPC. */
export function useWalletNfts(owner: string | undefined) {
  const { chainId } = networkConfig;
  const collections = useWalletNftCollections();
  const client = usePublicClient({ chainId });
  const address = owner?.toLowerCase();
  const enabled =
    collections.length > 0 &&
    client?.chain?.id === chainId &&
    !!address &&
    isAddress(address) &&
    address !== zeroAddress;
  const query = useInfiniteQuery({
    queryKey: ['walletNfts', chainId, enabled ? address : null, collections],
    enabled,
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam, signal }) =>
      readPage(client!, address as Address, collections, pageParam, signal),
    getNextPageParam: (last) => last.next,
    gcTime: 15_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    retry: false,
  });
  const pages = query.data?.pages ?? [];
  const loadMore = () => {
    if (enabled && query.hasNextPage && !query.isFetching) {
      void query.fetchNextPage({ cancelRefetch: false });
    }
  };
  return {
    items: pages.flatMap((page) => page.items),
    isLoading: query.isLoading,
    isError: query.isError && pages.length === 0,
    partial: (query.isError && pages.length > 0) || pages.some((page) => page.partial),
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore,
    retry: () => {
      if (query.isFetchNextPageError) loadMore();
      else if (enabled && !query.isFetching) void query.refetch();
    },
  };
}
