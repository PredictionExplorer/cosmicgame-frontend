import { isAddress } from 'viem/utils';

/** Token IDs are uint256, so never pass them through a JS number. */
export function parseNftTokenId(text: string): bigint | null {
  const trimmed = text.trim();
  if (!/^\d{1,78}$/.test(trimmed)) return null;
  const id = BigInt(trimmed);
  return id < 2n ** 256n ? id : null;
}

export function validNftAddress(value: string): boolean {
  return isAddress(value) && !/^0x0{40}$/.test(value);
}

/** Decode current and legacy OpenSea item links locally. Never fetch pasted URLs. */
export function parseOpenSeaNft(input: string, chainId: number) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  const chain =
    chainId === 42161 && ['opensea.io', 'www.opensea.io'].includes(url.hostname)
      ? 'arbitrum'
      : chainId === 421614 && url.hostname === 'testnets.opensea.io'
        ? 'arbitrum-sepolia'
        : null;
  const match = /^\/(?:item|assets)\/([^/]+)\/(0x[\da-fA-F]{40})\/(\d+)\/?$/.exec(url.pathname);
  if (!match || match[1] !== chain || !match[2] || !match[3] || !validNftAddress(match[2]))
    return null;
  const tokenId = parseNftTokenId(match[3]);
  return tokenId === null ? null : { address: match[2], tokenId: tokenId.toString() };
}
