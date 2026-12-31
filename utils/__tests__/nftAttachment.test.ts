import { parseNftTokenId, parseOpenSeaNft } from '../nftAttachment';

const address = '0x17f4baa9d35ee54ffbcb2608e20786473c7aa49f';
const max = 2n ** 256n - 1n;

describe('NFT entry', () => {
  it.each(['0', '9007199254740993', max.toString()])('preserves the exact ID %s', (id) => {
    expect(parseNftTokenId(id)).toBe(BigInt(id));
    for (const path of ['item', 'assets']) {
      expect(
        parseOpenSeaNft(
          ` https://opensea.io/${path}/arbitrum/${address}/${id}/?ref=abc#top `,
          42161,
        ),
      ).toEqual({ address, tokenId: id });
    }
  });

  it('requires a matching deployment network, including for testnet links', () => {
    const url = `https://testnets.opensea.io/assets/arbitrum-sepolia/${address}/0002`;
    expect(parseOpenSeaNft(url, 421614)).toEqual({ address, tokenId: '2' });
    expect(parseOpenSeaNft(url, 42161)).toBeNull();
    expect(parseOpenSeaNft(`https://opensea.io/item/arbitrum/${address}/1`, 421614)).toBeNull();
  });

  it.each([
    'not a URL',
    'https://opensea.io/collection/a',
    `http://opensea.io/item/arbitrum/${address}/1`,
    `https://opensea.io:1234/item/arbitrum/${address}/1`,
    `https://evil.example@opensea.io/item/arbitrum/${address}/1`,
    `https://opensea.io.evil.example/item/arbitrum/${address}/1`,
    `https://opensea.io/item/ethereum/${address}/1`,
    `https://opensea.io/item/arbitrum/0x${'0'.repeat(40)}/1`,
    'https://opensea.io/item/arbitrum/0x123/1',
    `https://opensea.io/item/arbitrum/${address}/${max + 1n}`,
    `https://opensea.io/item/arbitrum/${address}/1/extra`,
    `https://opensea.io/item/arbitrum/${address}/1e3`,
  ])('rejects %s', (url) => {
    expect(parseOpenSeaNft(url, 42161)).toBeNull();
  });
});
