import { createPublicClient, http, parseAbi } from 'viem';
import { arbitrum } from 'viem/chains';

import { networkConfig } from '@/config/networks';
import { ARBITRUM_ODYSSEY } from '@/config/walletNftCollections';
import { pickServer, rpcUrls } from '@/lib/serverRotation';
import { parseNftTokenId } from '@/utils/nftAttachment';

import type { AttachedNftMetadata } from './attachedNftMetadata';

const retiredBase = `https://graphigo.prd.galaxy.eco/metadata/${ARBITRUM_ODYSSEY}/`;
const campaignAbi = parseAbi(['function cid(uint256 tokenId) view returns (uint256)']);

/**
 * Odyssey editions share artwork by Galxe campaign. IDs from different
 * campaigns overlap in sequence, so only the contract's cid identifies it.
 * These are fixed public raster assets, never URLs supplied by the caller.
 * Sources and sample tokens: docs/wallet-nft-collections.md.
 */
function edition(name: string, file: string, original?: string) {
  const path = `arbitrum/${ARBITRUM_ODYSSEY}/${file}`;
  const archive = `https://raw2.seadn.io/${path}`;
  return {
    name,
    image: original ? `https://cdn.galxe.com/galaxy/arbitrum/${original}` : archive,
    // Explicit width preserves the original aspect ratio on the preview CDN.
    mirror: original ? archive : `https://i2c.seadn.io/${path}?w=1000`,
  };
}

const editions = new Map<bigint, ReturnType<typeof edition>>([
  [
    4017n,
    edition(
      'Enter The Odyssey',
      '5fd87cffc8840a3bc8dfdaf2afdd8c/ef5fd87cffc8840a3bc8dfdaf2afdd8c.png',
    ),
  ],
  [
    4173n,
    edition(
      'The Blueberry Nebula',
      'a447efd4c89906e3e1f9f8eedb1654/0ca447efd4c89906e3e1f9f8eedb1654.png',
    ),
  ],
  [
    207576n,
    edition(
      'Travel in Packs',
      'c7d9a419b123bca1541ca090a14ff4/f3c7d9a419b123bca1541ca090a14ff4.png',
      '1916f165-dae3-4efb-80f0-ebab98ac1304.png',
    ),
  ],
  [
    240904n,
    edition(
      'Pulsar in the Distance',
      '7e01b5170b1954c5dd9f25b76f701f/637e01b5170b1954c5dd9f25b76f701f.jpeg',
      '89b2507d-2994-4748-b1a0-1ba3718a8cd7.jpeg',
    ),
  ],
  [
    240905n,
    edition(
      'Signs of Life',
      'b66c3f220992110764257b1c324b11/bcb66c3f220992110764257b1c324b11.jpeg',
      '85c35236-193c-408a-816c-976f597b52f5.jpeg',
    ),
  ],
  [
    245496n,
    edition(
      'An Unexpected Friend',
      '73556ed0f7d6006f2781cb722ece56/9e73556ed0f7d6006f2781cb722ece56.png',
      'f4a82df6-c7ec-4910-87c9-db8943d54f71.png',
    ),
  ],
  [
    245497n,
    edition(
      'Galaxy of the Predatoooors',
      '0465561874f1f7d59425ed9033fe72/180465561874f1f7d59425ed9033fe72.jpeg',
      'cc5e5cbf-640d-4bc9-aeab-d188013b6292.jpeg',
    ),
  ],
  [
    245564n,
    edition(
      'Dark Matter',
      'bee7fd9fb1095315edcbe9ee5066d2/8dbee7fd9fb1095315edcbe9ee5066d2.png',
      '9938f9d2-ecd7-4926-ac59-b7a72c81f6a4.png',
    ),
  ],
  [
    245597n,
    edition(
      'Eternal Tranquility',
      'ec28dfeeb45aa79118309c48b215bb/02ec28dfeeb45aa79118309c48b215bb.jpeg',
      '0008ca32-f244-4001-b37d-07132045a525.jpeg',
    ),
  ],
  [
    245598n,
    edition(
      'A Peculiar Encounter',
      '5b1f4184831031e5741cbba084fa21/a35b1f4184831031e5741cbba084fa21.png',
      'd50127a2-5142-4cfc-896c-2b4d99ec3449.png',
    ),
  ],
  [
    245631n,
    edition(
      'Traversing the Lavender Sea',
      '2309015e41be7b400003e5eaffeb75/522309015e41be7b400003e5eaffeb75.png',
      'aacb83d1-5830-4937-ae05-22240fadded7.png',
    ),
  ],
  [
    261881n,
    edition(
      'The Treasureverse',
      '1f59b6c3a6ee12c42777a7474764b6/5c1f59b6c3a6ee12c42777a7474764b6.png',
      '01eed9cf-e3c1-484e-aea8-37f3638a1ebe.png',
    ),
  ],
  [
    262711n,
    edition(
      'Mechanical Encounter',
      'b9d33e35806612231c9518e11399ea/a4b9d33e35806612231c9518e11399ea.png',
      '48319211-a4ce-4af0-80a0-b14209089b60.png',
    ),
  ],
  [
    263548n,
    edition(
      'Intergalactic Discourse',
      '66895f2cb4bf77c1cebc16797460c4/4d66895f2cb4bf77c1cebc16797460c4.jpeg',
      '6ce0640e-3b13-4daf-a440-c1aed3927ae3.jpeg',
    ),
  ],
  [
    263549n,
    edition(
      'Flashing Lights',
      '0dd7dc4df519c5575f5aa2eba46f0c/450dd7dc4df519c5575f5aa2eba46f0c.png',
      'e4094ff9-e878-467a-ab19-9aaefc66ed49.png',
    ),
  ],
  [
    265264n,
    edition(
      'The Odyssey',
      '5067068e32849a8ec13a44d858857b/9d5067068e32849a8ec13a44d858857b.jpeg',
      'd8d50f14-1893-4164-88a6-d51d50c54e05.jpeg',
    ),
  ],
]);

const mirrors = new Map([...editions.values()].map(({ image, mirror }) => [image, mirror]));

export function odysseyImageMirror(url: string) {
  return mirrors.get(url);
}

/** A different contract cannot opt into this lookup by copying a token URI. */
export function hasRetiredOdysseyUri(uri: string, address: string, tokenId: string) {
  return (
    networkConfig.chainId === arbitrum.id &&
    address.toLowerCase() === ARBITRUM_ODYSSEY &&
    uri === `${retiredBase}${tokenId}.json`
  );
}

export async function readOdysseyEdition(tokenId: string): Promise<AttachedNftMetadata | null> {
  const id = parseNftTokenId(tokenId);
  if (id === null || id.toString() !== tokenId) return null;
  const rpcUrl = pickServer(rpcUrls);
  if (!rpcUrl) throw new Error('Arbitrum RPC unavailable');
  const client = createPublicClient({
    chain: arbitrum,
    ccipRead: false,
    transport: http(rpcUrl, { timeout: 4000, retryCount: 0 }),
  });
  const campaign = await client.readContract({
    address: ARBITRUM_ODYSSEY,
    abi: campaignAbi,
    functionName: 'cid',
    args: [id],
  });
  const art = editions.get(campaign);
  return art ? { name: art.name, image: art.image } : null;
}
