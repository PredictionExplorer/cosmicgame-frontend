/**
 * @jest-environment node
 */
import sharp from 'sharp';

import { networkConfig } from '@/config/networks';
import { WALLET_NFT_COLLECTIONS } from '@/config/walletNftCollections';

import { GET } from '../[address]/[tokenId]/image/route';

const mockReadContract = jest.fn();
const mockMetadata = jest.fn();
const mockImage = jest.fn();
const mockRpcUrl = jest.fn();
jest.mock('viem', () => ({
  ...jest.requireActual('viem'),
  createPublicClient: () => ({ readContract: mockReadContract }),
}));
jest.mock('@/config/networks', () => ({ networkConfig: { chainId: 42161 } }));
jest.mock('@/lib/serverRotation', () => ({ rpcUrls: [], pickServer: () => mockRpcUrl() }));
jest.mock('@/components/attachments/attachedNftMetadata.server', () => ({
  readAttachedNftMetadataDocument: (...args: string[]) => mockMetadata(...args),
  fetchAttachedNftImage: (url: string) => mockImage(url),
}));

const contract = WALLET_NFT_COLLECTIONS[0]!.address;
function request(tokenId = '0', address: string = contract) {
  return GET(new Request('https://app.example.org/?uri=https://example.org/ignored'), {
    params: Promise.resolve({ address, tokenId }),
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  networkConfig.chainId = 42161;
  mockRpcUrl.mockReturnValue('https://rpc.example.org');
  mockReadContract.mockResolvedValue('ipfs://metadata');
  mockMetadata.mockResolvedValue({ image: 'https://example.org/art.png' });
});

it('resolves only configured Arbitrum collections and canonical uint256 IDs', async () => {
  for (const id of ['', '-1', '1.0', ' 2', '03', String(2n ** 256n)]) {
    expect((await request(id)).status).toBe(400);
  }
  expect((await request('1', '0x' + '0'.repeat(40))).status).toBe(404);
  networkConfig.chainId = 421614;
  expect((await request()).status).toBe(404);
  expect(mockReadContract).not.toHaveBeenCalled();
});

it('reads the exact ID on chain and converts the guarded image to a cacheable small still', async () => {
  const bytes = await sharp({
    create: { width: 800, height: 400, channels: 3, background: 'blue' },
  })
    .png()
    .toBuffer();
  mockImage.mockResolvedValue({ bytes, contentType: 'image/png' });
  const id = 2n ** 256n - 1n;
  const response = await request(String(id), contract.toLowerCase());
  expect(mockReadContract).toHaveBeenCalledWith(
    expect.objectContaining({ address: contract, functionName: 'tokenURI', args: [id] }),
  );
  expect(mockMetadata).toHaveBeenCalledWith('ipfs://metadata', contract, String(id));
  expect(mockImage).toHaveBeenCalledWith('https://example.org/art.png');
  expect(response.status).toBe(200);
  expect(response.headers.get('Content-Type')).toBe('image/webp');
  expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  expect(response.headers.get('Cache-Control')).toContain('s-maxage=86400');
  const thumbnail = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
  expect(thumbnail).toMatchObject({ format: 'webp', width: 384, height: 192 });
});

function inline(content: string, size = 32) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
    content +
    '</svg>';
  const image = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  return (
    'data:application/json;base64,' + Buffer.from(JSON.stringify({ image })).toString('base64')
  );
}

it('renders distinct narrow and wide Realm letters instead of missing-font squares', async () => {
  const realm = WALLET_NFT_COLLECTIONS.find((item) => item.name === 'Realm')!;
  async function inkWidth(text: string) {
    mockReadContract.mockResolvedValueOnce(
      inline(`<text x="10" y="90" font-family="Georgia" font-size="32px">${text}</text>`, 200),
    );
    const response = await request('4', realm.address);
    expect(response.status).toBe(200);
    const { info } = await sharp(Buffer.from(await response.arrayBuffer()))
      .trim()
      .toBuffer({ resolveWithObject: true });
    return info.width;
  }
  const narrow = await inkWidth('iii');
  expect(narrow).toBeGreaterThan(4);
  expect(await inkWidth('WWW')).toBeGreaterThan(narrow * 2);
});

it('rasterizes small on-chain art without fetching external files or serving markup', async () => {
  mockReadContract.mockResolvedValueOnce(inline('<rect width="16" height="16"/>'));
  const response = await request();
  expect(response.status).toBe(200);
  const thumbnail = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
  expect(thumbnail).toMatchObject({ format: 'webp', width: 32, height: 32 });
  mockReadContract.mockResolvedValueOnce(inline('<image href="https://example.org/art.png"/>'));
  expect((await request()).status).toBe(404);
  mockReadContract.mockResolvedValueOnce(inline('<script>void 0</script>'));
  expect((await request()).status).toBe(404);
  mockReadContract.mockResolvedValueOnce(inline(' '.repeat(32_768)));
  expect((await request()).status).toBe(404);
  expect(mockMetadata).not.toHaveBeenCalled();
  expect(mockImage).not.toHaveBeenCalled();
});

it('returns short-lived misses for RPC, metadata or image failures and refuses mislabeled SVG', async () => {
  mockRpcUrl.mockReturnValueOnce('');
  expect((await request()).status).toBe(502);
  mockReadContract.mockRejectedValueOnce(new Error('RPC failed'));
  expect((await request()).status).toBe(502);
  mockReadContract.mockResolvedValueOnce('');
  expect((await request()).status).toBe(404);
  mockMetadata.mockResolvedValueOnce(null);
  expect((await request()).status).toBe(404);
  expect(mockImage).not.toHaveBeenCalled();
  mockImage.mockResolvedValueOnce(null);
  expect((await request()).status).toBe(404);
  mockImage.mockResolvedValueOnce({
    contentType: 'image/png',
    bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>'),
  });
  const miss = await request();
  expect(miss.status).toBe(404);
  expect(miss.headers.get('Cache-Control')).toContain('s-maxage=300');
  expect(miss.body).toBeNull();
});

it('uses the exact public link preview only for configured collections, without forwarding the referrer', async () => {
  const previews = WALLET_NFT_COLLECTIONS.filter(
    (item) => 'kind' in item && item.kind === 'openSea',
  );
  expect(previews.map(({ name }) => name)).toEqual([
    'Government Toucans',
    'ArbiDudes',
    'ArbiPunks',
  ]);
  for (const { address } of previews) {
    const response = await request('0', address);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      `https://opensea.io/item/arbitrum/${address}/0/opengraph-image`,
    );
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect((await request('8?redirect=other', address)).status).toBe(400);
  }
  networkConfig.chainId = 421614;
  expect((await request('0', previews[0]!.address)).status).toBe(404);
  expect(mockReadContract).not.toHaveBeenCalled();
  expect(mockMetadata).not.toHaveBeenCalled();
});
