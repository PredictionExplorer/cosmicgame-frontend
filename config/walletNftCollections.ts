import type { Address } from 'viem';

export const ARBITRUM_ODYSSEY = '0xfae39ec09730ca0f14262a636d2d7c5539353752';

/**
 * Arbitrum One only. These ERC-721 collections support tokenOfOwnerByIndex.
 * Other ERC-721s remain available through OpenSea links or manual entry.
 * For collections with unavailable metadata, show the public item link
 * preview and label its source separately from the on-chain identity.
 * See docs/wallet-nft-collections.md for selection and verification.
 */
export const WALLET_NFT_COLLECTIONS = [
  { name: 'Arbitrum Odyssey NFT', address: ARBITRUM_ODYSSEY },
  {
    name: 'Government Toucans',
    kind: 'openSea',
    address: '0x642ffab2752df3bce97083709f36080fb1482c80',
  },
  { name: 'ArbiDudes', kind: 'openSea', address: '0x1ac7a2fc7f66fa4edf2713a88cd4bad24220c86c' },
  { name: 'Zeeverse: ZEE', address: '0x094fa8ae08426ab180e71e60fa253b079e13b9fe' },
  { name: 'GMX Blueberry Club', address: '0x17f4baa9d35ee54ffbcb2608e20786473c7aa49f' },
  { name: 'ArbiPunks', kind: 'openSea', address: '0x4772fb92e6606c87f7cddccdb880f7677768815c' },
  { name: 'The Knowers', address: '0x986094d0b882005f9f58081b20c310772bf3688d' },
  { name: 'Arbitrum Genesis NFT', address: '0xea521f642d1ee05aca25979b7b6d7c83b24aa901' },
  { name: 'Realm', address: '0x4de95c1e202102e22e801590c51d7b979f167fbb' },
  { name: 'Arbibots', address: '0xc1fcf330b4b4c773fa7e6835f681e8f798e9ebff' },
] as const satisfies readonly { name: string; address: Address; kind?: 'openSea' }[];

/** Only called with a registry address and a validated, canonical token ID. */
export function openSeaItemLink(address: Address, tokenId: string) {
  return `https://opensea.io/item/arbitrum/${address.toLowerCase()}/${tokenId}`;
}
