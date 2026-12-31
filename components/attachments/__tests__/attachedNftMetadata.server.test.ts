/**
 * @jest-environment node
 */
import { ContractFunctionExecutionError, ContractFunctionRevertedError, erc721Abi } from 'viem';

import { networkConfig } from '@/config/networks';
import { ARBITRUM_ODYSSEY } from '@/config/walletNftCollections';

import { IPFS_GATEWAYS } from '../attachedNftMetadata';
import {
  MAX_CACHED_IMAGE_BYTES,
  MAX_IMAGE_BYTES,
  assertPublicHost,
  displayContractName,
  fetchAttachedNftImage,
  fetchPublicHttps,
  findAttachedNftRecord,
  imageUrlCandidates,
  isPublicAddress,
  isPublicHttpsUrl,
  readAttachedNftContractName,
  readAttachedNftMetadataDocument,
  resolveAttachedNftDisplay,
  withSameOriginImage,
} from '../attachedNftMetadata.server';

const mockLookup = jest.fn();
jest.mock('node:dns/promises', () => ({
  lookup: (...args: unknown[]) => mockLookup(...args),
}));

const mockReadContract = jest.fn();
jest.mock('viem', () => ({
  ...jest.requireActual('viem'),
  createPublicClient: () => ({ readContract: (...args: unknown[]) => mockReadContract(...args) }),
}));

beforeEach(() => {
  // Every name resolves to a public address unless a test says otherwise.
  mockLookup.mockReset().mockResolvedValue([{ address: '93.184.215.14', family: 4 }]);
  mockReadContract.mockReset().mockRejectedValue(new Error('no chain in tests'));
  mockDataCache.clear();
});

const mockRecords = jest.fn();
// lexicon-allow-start: test mocks mirror sealed API module filenames.
jest.mock('../../../services/api/donations', () => ({
  get_donations_nft_list: () => mockRecords(),
}));
// lexicon-allow-end
/**
 * `unstable_cache` as Next runs it: an entry per key and arguments, stored
 * as JSON, and nothing stored when the callback throws.
 */
const mockDataCache = new Map<string, string>();
jest.mock('next/cache', () => ({
  unstable_cache:
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>, keyParts: string[] = []) =>
    async (...args: A): Promise<R> => {
      const key = JSON.stringify([keyParts, args]);
      const hit = mockDataCache.get(key);
      if (hit !== undefined) return JSON.parse(hit) as R;
      const result = await fn(...args);
      if (result !== undefined) mockDataCache.set(key, JSON.stringify(result));
      return result;
    },
}));

const CONTRACT = '0x17f4BAa9D35Ee54fFbCb2608e20786473c7aa49f';
const GATEWAY = IPFS_GATEWAYS[0];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function imageResponse(type: string, status = 200, bytes = new Uint8Array([1, 2, 3])) {
  return new Response(bytes, { status, headers: { 'Content-Type': type } });
}

/**
 * A `fetch` whose response behaves like one Next's data cache stores: the
 * body is teed and one copy is read to its end for the cache, whatever the
 * caller does with the other. The upstream stops only when the request's
 * signal is aborted (it gives out after 64 MB, so a regression fails the
 * test instead of hanging the run).
 */
function cachingFetchOfEndlessBody(contentType: string, chunkBytes = 1024 * 1024) {
  const state = { pulled: 0, signals: [] as AbortSignal[] };
  const fetchMock = jest.fn((_url: string, init: RequestInit = {}) => {
    const signal = init.signal ?? undefined;
    if (signal) state.signals.push(signal);
    const upstream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        await new Promise((resolve) => setImmediate(resolve));
        if (signal?.aborted) {
          controller.error(signal.reason);
          return;
        }
        if (state.pulled >= 64 * 1024 * 1024) {
          controller.close();
          return;
        }
        state.pulled += chunkBytes;
        controller.enqueue(new Uint8Array(chunkBytes));
      },
    });
    const [cacheCopy, body] = upstream.tee();
    void new Response(cacheCopy).arrayBuffer().catch(() => {});
    return Promise.resolve(
      new Response(body, { status: 200, headers: { 'Content-Type': contentType } }),
    );
  });
  return { fetchMock, state };
}

/** Whether the upstream stays still once the reader has given up. */
async function expectUpstreamStopped(state: { pulled: number }) {
  const pulledAtStop = state.pulled;
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(state.pulled).toBe(pulledAtStop);
}

describe('isPublicHttpsUrl', () => {
  it.each([
    'https://gateway.pinata.cloud/ipfs/bafy/1',
    'https://randomwalknft-api.com/metadata/4079',
  ])('accepts %s', (url) => {
    expect(isPublicHttpsUrl(url)).toBe(true);
  });

  it.each([
    'http://randomwalknft-api.com/metadata/4079',
    'https://localhost/x',
    'https://localhost./x',
    'https://metadata.google.internal./x',
    'https://127.0.0.1/x',
    'https://2130706433/x',
    'https://[::1]/x',
    'https://intranet/x',
    'https://metadata.internal/x',
    'https://printer.local/x',
    'https://user:pass@example.com/x',
    'https://example.com:8443/x',
    'javascript:alert(1)',
    'not a url',
  ])('refuses %s', (url) => {
    expect(isPublicHttpsUrl(url)).toBe(false);
  });
});

describe('isPublicAddress', () => {
  it.each(['93.184.215.14', '1.1.1.1', '2606:4700:4700::1111'])('accepts %s', (address) => {
    expect(isPublicAddress(address)).toBe(true);
  });

  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:a9fe:a9fe',
    '64:ff9b::a00:1',
    'not an address',
  ])('refuses %s', (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });
});

describe('assertPublicHost', () => {
  it('passes a name whose every address is public', async () => {
    await expect(assertPublicHost('art.example.com')).resolves.toBeUndefined();
    expect(mockLookup).toHaveBeenCalledWith('art.example.com', { all: true, verbatim: true });
  });

  it('refuses a public-looking name that resolves to a private address', async () => {
    mockLookup.mockResolvedValue([
      { address: '93.184.215.14', family: 4 },
      { address: '127.0.0.1', family: 4 },
    ]);
    await expect(assertPublicHost('127.0.0.1.nip.io')).rejects.toThrow('non-public');
  });

  it('refuses a name that resolves to nothing', async () => {
    mockLookup.mockResolvedValue([]);
    await expect(assertPublicHost('empty.example.com')).rejects.toThrow();
  });
});

function redirectResponse(location: string, status = 302) {
  return new Response(null, { status, headers: { Location: location } });
}

describe('fetchPublicHttps', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('follows a redirect to another public https host, checking each hop', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(redirectResponse('https://bafy.ipfs.dweb.link/1.json'))
      .mockResolvedValueOnce(jsonResponse({ name: 'GBC' }));

    const response = await fetchPublicHttps('https://dweb.link/ipfs/bafy/1.json');
    await expect(response.json()).resolves.toEqual({ name: 'GBC' });
    expect(global.fetch).toHaveBeenNthCalledWith(
      1,
      'https://dweb.link/ipfs/bafy/1.json',
      expect.objectContaining({ redirect: 'manual' }),
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      'https://bafy.ipfs.dweb.link/1.json',
      expect.objectContaining({ redirect: 'manual' }),
    );
  });

  it('never follows a public host to a private one', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(redirectResponse('http://169.254.169.254/latest/meta-data'));
    await expect(fetchPublicHttps('https://art.example.com/1.json')).rejects.toThrow(
      'Refused a non-public URL',
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('gives up after a few redirects', async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() => Promise.resolve(redirectResponse('https://art.example.com/loop')));
    await expect(fetchPublicHttps('https://art.example.com/loop')).rejects.toThrow(
      'Too many redirects',
    );
    expect(global.fetch).toHaveBeenCalledTimes(4);
  });

  it('refuses a private url before any request', async () => {
    global.fetch = jest.fn();
    await expect(fetchPublicHttps('https://127.0.0.1/x')).rejects.toThrow();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('never requests a host whose name resolves to a private address', async () => {
    global.fetch = jest.fn();
    mockLookup.mockResolvedValue([{ address: '10.0.0.8', family: 4 }]);
    await expect(fetchPublicHttps('https://internal.attacker.example/1.json')).rejects.toThrow(
      'non-public',
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('never reads through the fetch data cache, whatever the caller asks', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ name: 'GBC' }));
    await fetchPublicHttps('https://art.example.com/1.json', { next: { revalidate: 60 } });
    const [, init] = (global.fetch as jest.Mock).mock.calls[0] as [string, RequestInit];
    expect(init).toMatchObject({ cache: 'no-store', redirect: 'manual' });
    expect(init).not.toHaveProperty('next');
  });

  it('checks the address of every redirect hop', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(redirectResponse('https://rebind.attacker.example/x'));
    mockLookup
      .mockResolvedValueOnce([{ address: '93.184.215.14', family: 4 }])
      .mockResolvedValueOnce([{ address: '169.254.169.254', family: 4 }]);
    await expect(fetchPublicHttps('https://art.example.com/1.json')).rejects.toThrow('non-public');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe('displayContractName', () => {
  it('keeps one clean line of at most 64 characters', () => {
    expect(displayContractName('  Blueberry   Club\n')).toBe('Blueberry Club');
    expect(displayContractName('Evil\u202eeman')).toBe('Evileman');
    expect(displayContractName('x'.repeat(80))).toBe(`${'x'.repeat(63)}…`);
    expect(displayContractName('\u0000\u200b')).toBeUndefined();
    expect(displayContractName(42)).toBeUndefined();
  });
});

describe('readAttachedNftContractName', () => {
  it('reads the ERC-721 name of the contract', async () => {
    mockReadContract.mockResolvedValue('Blueberry Club');
    await expect(readAttachedNftContractName(CONTRACT)).resolves.toBe('Blueberry Club');
    expect(mockReadContract).toHaveBeenCalledWith(
      expect.objectContaining({ abi: erc721Abi, functionName: 'name' }),
    );
  });

  it('is undefined for a contract without a name or an unreadable chain', async () => {
    mockReadContract.mockRejectedValue(
      new ContractFunctionExecutionError(
        new ContractFunctionRevertedError({ abi: erc721Abi, functionName: 'name' }),
        {
          abi: erc721Abi,
          functionName: 'name',
        },
      ),
    );
    await expect(readAttachedNftContractName(CONTRACT)).resolves.toBeUndefined();
    mockDataCache.clear();
    mockReadContract.mockRejectedValue(new Error('network'));
    await expect(readAttachedNftContractName(CONTRACT)).resolves.toBeUndefined();
  });
});

describe('imageUrlCandidates', () => {
  it('tries the same file on every gateway, the given one first', () => {
    expect(imageUrlCandidates(`${IPFS_GATEWAYS[1]}bafy/4035.png`)).toEqual([
      `${IPFS_GATEWAYS[1]}bafy/4035.png`,
      ...IPFS_GATEWAYS.filter((gateway) => gateway !== IPFS_GATEWAYS[1]).map(
        (gateway) => `${gateway}bafy/4035.png`,
      ),
    ]);
  });

  it('keeps a public https file as is and refuses anything else', () => {
    expect(imageUrlCandidates('https://nfts.example.com/4079.png')).toEqual([
      'https://nfts.example.com/4079.png',
    ]);
    expect(imageUrlCandidates('http://10.0.0.1/4079.png')).toEqual([]);
  });
});

describe('withSameOriginImage', () => {
  it('moves a public image to the image route and keeps the upstream file as the fallback', () => {
    expect(
      withSameOriginImage({ name: 'GBC', image: `${GATEWAY}bafy/1.png` }, CONTRACT, '1'),
    ).toEqual({
      name: 'GBC',
      image: `/api/attached-nft/${CONTRACT.toLowerCase()}/1/image`,
      imageFallback: `${GATEWAY}bafy/1.png`,
    });
  });

  it('leaves an image the server may not fetch to the browser', () => {
    const metadata = { name: 'Local', image: 'http://example.com/1.png' };
    expect(withSameOriginImage(metadata, CONTRACT, '1')).toBe(metadata);
  });
});

describe('findAttachedNftRecord', () => {
  beforeEach(() => {
    mockRecords.mockResolvedValue([
      { TokenAddr: CONTRACT, NFTTokenId: 4035, NFTTokenURI: 'ipfs://bafy/4035' },
      { TokenAddr: CONTRACT, NFTTokenId: '8489', NFTTokenURI: 'ipfs://bafy/8489' },
    ]);
  });

  it('matches the contract case-insensitively and the id as a number', async () => {
    await expect(findAttachedNftRecord(CONTRACT.toLowerCase(), '8489')).resolves.toMatchObject({
      NFTTokenURI: 'ipfs://bafy/8489',
    });
  });

  it('resolves null for a token the indexer does not list', async () => {
    await expect(findAttachedNftRecord(CONTRACT, '1')).resolves.toBeNull();
  });
});

describe('resolveAttachedNftDisplay', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('reads the document and serves its image from our origin', async () => {
    mockReadContract.mockResolvedValue('Blueberry Club');
    global.fetch = jest.fn().mockImplementation((url: string) =>
      url.startsWith(GATEWAY)
        ? Promise.resolve(
            jsonResponse({
              name: 'GBC #4035',
              image: 'ipfs://bafy/4035.png',
              attributes: [{ trait_type: 'Hat', value: 'Beanie' }],
            }),
          )
        : Promise.reject(new Error('gateway down')),
    );

    await expect(
      resolveAttachedNftDisplay({
        TokenAddr: CONTRACT,
        NFTTokenId: 4035,
        NFTTokenURI: 'ipfs://bafy-doc/4035',
      }),
    ).resolves.toEqual({
      name: 'GBC #4035',
      description: undefined,
      image: `/api/attached-nft/${CONTRACT.toLowerCase()}/4035/image`,
      imageFallback: `${GATEWAY}bafy/4035.png`,
      external_url: undefined,
      collection_name: undefined,
      contract_name: 'Blueberry Club',
      artist: undefined,
      platform: undefined,
    });
    expect(global.fetch).toHaveBeenCalledWith(
      `${GATEWAY}bafy-doc/4035`,
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('never fetches a token uri on a private host', async () => {
    global.fetch = jest.fn();
    await expect(
      resolveAttachedNftDisplay({
        TokenAddr: CONTRACT,
        NFTTokenId: 1,
        NFTTokenURI: 'https://169.254.169.254/latest/meta-data',
      }),
    ).resolves.toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('Arbitrum Odyssey editions', () => {
  const originalFetch = global.fetch;
  const chain = networkConfig.chainId;
  const uri = (id: string) =>
    `https://graphigo.prd.galaxy.eco/metadata/${ARBITRUM_ODYSSEY}/${id}.json`;
  const read = (id: string) => readAttachedNftMetadataDocument(uri(id), ARBITRUM_ODYSSEY, id);

  beforeEach(() => {
    networkConfig.chainId = 42161;
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({}, 410));
  });

  afterEach(() => {
    global.fetch = originalFetch;
    networkConfig.chainId = chain;
  });

  it('maps #630545 to Pulsar from its on-chain campaign and survives a failed image host', async () => {
    mockReadContract.mockResolvedValueOnce(240904n);
    const art = await read('630545');
    expect(art).toEqual({
      name: 'Pulsar in the Distance',
      image: 'https://cdn.galxe.com/galaxy/arbitrum/89b2507d-2994-4748-b1a0-1ba3718a8cd7.jpeg',
    });
    expect(mockReadContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: ARBITRUM_ODYSSEY,
        functionName: 'cid',
        args: [630545n],
      }),
    );
    expect(await read('630545')).toEqual(art);
    expect(mockReadContract).toHaveBeenCalledTimes(1);
    expect(global.fetch).not.toHaveBeenCalled();
    const mirror = `https://raw2.seadn.io/arbitrum/${ARBITRUM_ODYSSEY}/7e01b5170b1954c5dd9f25b76f701f/637e01b5170b1954c5dd9f25b76f701f.jpeg`;
    expect(imageUrlCandidates(art!.image!)).toEqual([art!.image, mirror]);
    global.fetch = jest.fn(async (url) =>
      String(url) === mirror ? imageResponse('image/jpeg') : jsonResponse({}, 410),
    );
    expect(await fetchAttachedNftImage(art!.image!)).toMatchObject({ contentType: 'image/jpeg' });
  });

  it('uses the campaign for each token and leaves unfamiliar editions blank', async () => {
    mockReadContract
      .mockResolvedValueOnce(4017n)
      .mockResolvedValueOnce(240905n)
      .mockResolvedValueOnce(999999n);
    expect((await read('1'))?.name).toBe('Enter The Odyssey');
    expect((await read('646000'))?.name).toBe('Signs of Life');
    expect(await read('630546')).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('only uses the override for the matching contract, chain, token ID and retired endpoint', async () => {
    await readAttachedNftMetadataDocument(uri('1'), CONTRACT, '1');
    await readAttachedNftMetadataDocument(uri('1'), ARBITRUM_ODYSSEY, '2');
    await readAttachedNftMetadataDocument('https://art.example.com/1.json', ARBITRUM_ODYSSEY, '1');
    networkConfig.chainId = 421614;
    await read('1');
    expect(mockReadContract).not.toHaveBeenCalled();
  });

  it('retries RPC failures and serves the same art after attachment', async () => {
    mockReadContract
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(240904n)
      .mockResolvedValueOnce('Arbitrum Odyssey NFT');
    expect(await read('630545')).toBeNull();
    expect(await read('630545')).toMatchObject({ name: 'Pulsar in the Distance' });
    const record = { TokenAddr: ARBITRUM_ODYSSEY, NFTTokenId: 630545, NFTTokenURI: uri('630545') };
    expect(await resolveAttachedNftDisplay(record)).toMatchObject({
      name: 'Pulsar in the Distance',
      image: `/api/attached-nft/${ARBITRUM_ODYSSEY}/630545/image`,
    });
  });
});

describe('readAttachedNftMetadataDocument', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('keeps the normalized document, not the upstream body', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ name: 'GBC #1', junk: 'x' }));
    await expect(
      readAttachedNftMetadataDocument('https://art.example.com/1.json', CONTRACT, '1'),
    ).resolves.toEqual({ name: 'GBC #1' });
    await readAttachedNftMetadataDocument('https://art.example.com/1.json', CONTRACT, '1');
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect([...mockDataCache.values()].join()).not.toContain('junk');
  });

  it('never keeps a failed read', async () => {
    global.fetch = jest.fn().mockRejectedValueOnce(new Error('gateway down'));
    await expect(
      readAttachedNftMetadataDocument('https://art.example.com/2.json', CONTRACT, '2'),
    ).resolves.toBeNull();
    (global.fetch as jest.Mock).mockResolvedValue(jsonResponse({ name: 'GBC #2' }));
    await expect(
      readAttachedNftMetadataDocument('https://art.example.com/2.json', CONTRACT, '2'),
    ).resolves.toMatchObject({ name: 'GBC #2' });
  });

  it('aborts an endless document at the cap, even when a cache keeps a copy', async () => {
    const { fetchMock, state } = cachingFetchOfEndlessBody('application/json', 64 * 1024);
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      readAttachedNftMetadataDocument('https://art.example.com/endless.json', CONTRACT, '1'),
    ).resolves.toBeNull();
    expect(state.signals).toHaveLength(1);
    expect(state.signals[0]!.aborted).toBe(true);
    await expectUpstreamStopped(state);
  });
});

describe('fetchAttachedNftImage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('serves the first raster image a gateway answers with', async () => {
    global.fetch = jest
      .fn()
      .mockImplementation((url: string) =>
        Promise.resolve(
          url.startsWith(IPFS_GATEWAYS[1])
            ? imageResponse('image/png')
            : imageResponse('text/plain', 429),
        ),
      );

    const image = await fetchAttachedNftImage(`${GATEWAY}bafy/1.png`);
    expect(image?.contentType).toBe('image/png');
    expect(Array.from(image!.bytes)).toEqual([1, 2, 3]);
    expect(global.fetch).toHaveBeenCalledTimes(IPFS_GATEWAYS.length);
    expect(global.fetch).toHaveBeenCalledWith(
      `${IPFS_GATEWAYS[1]}bafy/1.png`,
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('aborts every request once it is done, the refused ones at once', async () => {
    const signals: AbortSignal[] = [];
    global.fetch = jest.fn().mockImplementation((url: string, init: RequestInit) => {
      signals.push(init.signal!);
      return Promise.resolve(
        url.startsWith(IPFS_GATEWAYS[1])
          ? imageResponse('image/png')
          : imageResponse('text/plain', 429),
      );
    });

    await fetchAttachedNftImage(`${GATEWAY}bafy/1.png`);
    expect(signals).toHaveLength(IPFS_GATEWAYS.length);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it('keeps a small image in the data cache, so the next width is served at once', async () => {
    global.fetch = jest.fn().mockImplementation(() => Promise.resolve(imageResponse('image/png')));
    await fetchAttachedNftImage('https://art.example.com/1.png');
    const again = await fetchAttachedNftImage('https://art.example.com/1.png');
    expect(Array.from(again!.bytes)).toEqual([1, 2, 3]);
    expect(again?.contentType).toBe('image/png');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('serves an image too large for a cache entry without caching it', async () => {
    const large = new Uint8Array(MAX_CACHED_IMAGE_BYTES + 1);
    global.fetch = jest
      .fn()
      .mockImplementation(() => Promise.resolve(imageResponse('image/png', 200, large)));
    const first = await fetchAttachedNftImage('https://art.example.com/large.png');
    const second = await fetchAttachedNftImage('https://art.example.com/large.png');
    expect(first?.bytes.byteLength).toBe(large.byteLength);
    expect(second?.bytes.byteLength).toBe(large.byteLength);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(mockDataCache.size).toBe(0);
  });

  it('refuses SVG, which could run script on our origin', async () => {
    global.fetch = jest.fn().mockResolvedValue(imageResponse('image/svg+xml'));
    await expect(fetchAttachedNftImage('https://art.example.com/1.svg')).resolves.toBeNull();
  });

  it('aborts an endless body at the size cap, even when a cache keeps a copy', async () => {
    const { fetchMock, state } = cachingFetchOfEndlessBody('image/png');
    global.fetch = fetchMock as unknown as typeof fetch;

    await expect(fetchAttachedNftImage('https://art.example.com/1.png')).resolves.toBeNull();
    expect(state.signals).toHaveLength(1);
    expect(state.signals[0]!.aborted).toBe(true);
    expect(state.pulled).toBeLessThanOrEqual(MAX_IMAGE_BYTES + 2 * 1024 * 1024);
    await expectUpstreamStopped(state);
  });
});
