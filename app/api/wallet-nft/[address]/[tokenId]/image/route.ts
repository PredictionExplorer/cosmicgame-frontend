import { join } from 'node:path';

import sharp from 'sharp';
import { createPublicClient, erc721Abi, http } from 'viem';
import { arbitrum } from 'viem/chains';

import {
  fetchAttachedNftImage,
  readAttachedNftMetadataDocument,
} from '@/components/attachments/attachedNftMetadata.server';
import { networkConfig } from '@/config/networks';
import { openSeaItemLink, WALLET_NFT_COLLECTIONS } from '@/config/walletNftCollections';
import { pickServer, rpcUrls } from '@/lib/serverRotation';
import { parseNftTokenId } from '@/utils/nftAttachment';

interface RouteParams {
  params: Promise<{ address: string; tokenId: string }>;
}

function miss(status: 400 | 404 | 502) {
  return new Response(null, {
    status,
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
  });
}

// The serverless Linux image has no system fonts. Configure fontconfig
// before librsvg's first render, including cold starts that draw an Arbibot.
// An explicit configuration supplied by the host still takes precedence.
if (process.platform === 'linux') {
  process.env.FONTCONFIG_FILE ??= join(process.cwd(), 'assets/fonts/realm/fonts.conf');
}

const JSON_PREFIX = 'data:application/json;base64,';
const SVG_PREFIX = 'data:image/svg+xml;base64,';

/** Realm and Arbibots store both the document and the artwork on chain. */
async function readArtwork(uri: string, address: string, tokenId: string) {
  if (uri.startsWith(JSON_PREFIX)) {
    if (uri.length > 32_768) return null;
    const json = Buffer.from(uri.slice(JSON_PREFIX.length), 'base64').toString('utf8');
    const image: unknown = JSON.parse(json)?.image;
    if (typeof image !== 'string' || !image.startsWith(SVG_PREFIX)) return null;
    // Render a small in-memory SVG without a base URL, never a file or link.
    const svg = Buffer.from(image.slice(SVG_PREFIX.length), 'base64')
      .toString('utf8')
      .replace(/^<\?xml version="1.0" encoding="UTF-8"\?>/, '');
    if (
      /<(?!\/?(?:svg|rect|line|text|style)\b)|href\s*=|\bon\w+\s*=|url\s*\(|data:|@import/i.test(
        svg,
      )
    ) {
      return null;
    }
    const source = sharp(Buffer.from(svg), { limitInputPixels: 1_000_000 });
    return (await source.metadata()).format === 'svg' ? source : null;
  }
  if (!uri || uri.length > 4096) return null;
  const metadata = await readAttachedNftMetadataDocument(uri, address, tokenId);
  if (!metadata?.image) return null;
  const image = await fetchAttachedNftImage(metadata.image);
  if (!image) return null;

  // Network images must be raster files, even if an upstream mislabels them.
  const source = sharp(image.bytes, { limitInputPixels: 25_000_000 });
  const { format } = await source.metadata();
  return ['png', 'jpeg', 'gif', 'webp', 'heif'].includes(format) ? source : null;
}

/**
 * Resolve only the picker’s curated contracts, before an NFT has an indexed
 * attachment record. Never take a URI from the caller. The shared readers
 * check public HTTPS hosts at every hop and cap transfer times and sizes.
 */
export async function GET(_request: Request, { params }: RouteParams) {
  const { address, tokenId } = await params;
  const collection = WALLET_NFT_COLLECTIONS.find(
    (item) => item.address.toLowerCase() === address.toLowerCase(),
  );
  if (!collection || networkConfig.chainId !== arbitrum.id) return miss(404);
  const id = parseNftTokenId(tokenId);
  if (id === null || id.toString() !== tokenId) return miss(400);
  // For discontinued or unavailable sources the picker labels a public item
  // link preview. Let the browser display it directly, without sending the
  // referring page, scraping a marketplace or rehosting a preview as art.
  if ('kind' in collection && collection.kind === 'openSea') {
    return new Response(null, {
      status: 307,
      headers: {
        Location: `${openSeaItemLink(collection.address, tokenId)}/opengraph-image`,
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'public, max-age=300, s-maxage=3600',
      },
    });
  }
  const rpcUrl = pickServer(rpcUrls);
  if (!rpcUrl) return miss(502);

  try {
    const client = createPublicClient({
      chain: arbitrum,
      // No contract-directed off-chain requests outside the guarded readers.
      ccipRead: false,
      transport: http(rpcUrl, { timeout: 4_000, retryCount: 0 }),
    });
    const uri = await client.readContract({
      address: collection.address,
      abi: erc721Abi,
      functionName: 'tokenURI',
      args: [id],
    });
    const source = await readArtwork(uri, collection.address, tokenId);
    if (!source) return miss(404);
    // Serve a small still, never the third-party bytes or embedded metadata.
    const thumbnail = await source
      .resize(384, 384, { fit: 'inside', withoutEnlargement: true })
      .timeout({ seconds: 3 })
      .webp()
      .toBuffer();
    return new Response(new Uint8Array(thumbnail), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return miss(502);
  }
}
