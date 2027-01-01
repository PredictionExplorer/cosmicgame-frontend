import { editionFromSearch, includesEdition, readPublishedEditions } from '../usePublishedEditions';

const token = 'ab'.repeat(32);
const row = { id: 0, seed: '0x' + token, cover: 'syzygy', film: false };
const packet = { version: 1, algorithm: 'gravity-v1', works: [row], ink: [row.seed] };
const original = global.fetch;
afterEach(() => {
  global.fetch = original;
});

describe('published media in the collection', () => {
  it('defaults to Light and only accepts one named edition', () => {
    expect(editionFromSearch('')).toBe('light');
    expect(editionFromSearch('edition=unknown')).toBe('light');
    expect(editionFromSearch('edition=gravity&edition=ink')).toBe('light');
    expect(editionFromSearch('q=0&edition=gravity')).toBe('gravity');
    expect(editionFromSearch('edition=ink')).toBe('ink');
  });
  it('matches both the selected number and its seed', async () => {
    const fetcher = jest
      .fn()
      .mockResolvedValue({ ok: true, headers: { get: () => null }, json: async () => packet });
    global.fetch = fetcher;
    const index = await readPublishedEditions(new AbortController().signal);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(includesEdition('gravity', index, 0, token)).toBe(true);
    expect(includesEdition('gravity', index, 1, token)).toBe(false);
    expect(includesEdition('gravity', index, 0, '0xff')).toBe(false);
    expect(includesEdition('ink', index, 0, token)).toBe(true);
    expect(includesEdition('light', undefined, 0)).toBe(true);
  });
  it('starts no requests after navigation has cancelled a read', async () => {
    const stop = new AbortController();
    stop.abort();
    const fetcher = jest.fn();
    global.fetch = fetcher;
    await expect(readPublishedEditions(stop.signal)).rejects.toBeDefined();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
