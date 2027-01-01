import { gravityManifest } from '@/test-utils/gravity';

import { mediaFailoverUrl } from '@/utils/urls';

import { fetchInkFilms } from '../ink';
import { gravityFromManifest, gravityIndex, gravityPhoto, isGravityView } from '../gravity';
jest.mock('@/utils/urls', () => ({
  ...jest.requireActual('@/utils/urls'),
  mediaFailoverUrl: jest.fn(),
}));

const seed = '0x' + '1'.repeat(64);
const base = 'https://media.example/images/new/cosmicsignature/' + seed + '/';

const sample = () => gravityManifest(0, seed);

describe('overlapping releases on two media hosts', () => {
  const existing = global.fetch;
  const mockFetch = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
  const answer = (data: unknown) => ({ ok: true, status: 200, json: async () => data }) as Response;
  const old = {
    schema_version: 2,
    assets: [
      { role: 'ember_web_full', path: 'images/web/ember_full.webp', kind: 'image', format: 'webp' },
    ],
  };
  const gravity = { tokenId: 0, film: false };
  beforeEach(() => {
    global.fetch = mockFetch;
    jest.mocked(mediaFailoverUrl).mockReturnValue(base + 'metadata/assets.json');
  });
  afterEach(() => {
    global.fetch = existing;
    mockFetch.mockReset();
    jest.mocked(mediaFailoverUrl).mockReset();
  });

  it('finds the requested print on the second host and keeps the first Ink image', async () => {
    mockFetch.mockResolvedValueOnce(answer(old)).mockResolvedValueOnce(answer(sample()));
    const work = await fetchInkFilms(seed, { gravity });
    expect(work?.image?.url).toContain('/images/web/ember_full.webp');
    expect(work?.gravity?.photos[0]?.full).toBe(base + 'images/web/gravity_syzygy_full.webp');
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
  it('reads a second manifest only for a missing linked edition', async () => {
    mockFetch.mockResolvedValue(answer(sample()));
    await fetchInkFilms(seed, { gravity });
    await fetchInkFilms(seed, { gravity: { ...gravity, film: true } });
    mockFetch.mockResolvedValueOnce(answer(old));
    await fetchInkFilms(seed);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mediaFailoverUrl).not.toHaveBeenCalled();
  });
  it('retains valid photographs if a newer film is unavailable, then finds it on release', async () => {
    const pictures = sample();
    pictures.assets.pop();
    const wanted = { ...gravity, film: true };
    mockFetch.mockResolvedValueOnce(answer(pictures)).mockRejectedValueOnce(new Error('offline'));
    expect((await fetchInkFilms(seed, { gravity: wanted }))?.gravity?.photos).toHaveLength(6);
    mockFetch.mockResolvedValueOnce(answer(pictures)).mockResolvedValueOnce(answer(sample()));
    const published = await fetchInkFilms(seed, { gravity: wanted });
    expect(published?.gravity?.film?.url).toBe(base + 'videos/web/gravity.mp4');
  });
  it('refuses another number even when its artwork is well formed', async () => {
    const other = sample();
    other.gravity.token_id = 91;
    mockFetch.mockResolvedValueOnce(answer(old)).mockResolvedValueOnce(answer(other));
    expect((await fetchInkFilms(seed, { gravity }))?.gravity).toBeUndefined();
  });
});

describe('Gravity media', () => {
  it('uses the selected cover with canonical names and preserves independent views', () => {
    const doc = gravityFromManifest(sample(), base);
    if (!doc) throw Error('Missing fixture');
    expect(gravityPhoto(doc, 'cover').full).toBe(base + 'images/web/gravity_full.webp');
    expect(gravityPhoto(doc, 'orbit').wall).toBe(base + 'images/source/gravity_orbit_wall.png');
    expect(gravityPhoto(doc, 'syzygy').coverage).toEqual([0.32, 0.5]);
    expect(doc.film?.apexFrame).toBe(158);
    expect(doc.film?.mobile).toBe(base + 'videos/web/gravity_mobile.mp4');
  });
  it('publishes the pictures independently of waiting video files', () => {
    const packet = sample();
    packet.assets.pop();
    expect(gravityFromManifest(packet, base)?.film).toBeUndefined();
    expect(gravityFromManifest(packet, base)?.photos).toHaveLength(6);
    const early = sample();
    early.gravity.film.apex_frame = 3540;
    expect(gravityFromManifest(early, base)?.film).toBeUndefined();
  });
  it('rejects substitutions of path, recording or angular position', () => {
    const data = sample();
    data.assets[0]!.path = 'https://other.example/image.webp';
    expect(gravityFromManifest(data, base)).toBeUndefined();
    expect(gravityFromManifest(sample(), base.replace(seed, 'wrong'))).toBeUndefined();
    const other = sample();
    other.gravity.views[2]!.step = other.gravity.views[0]!.step;
    expect(gravityFromManifest(other, base)).toBeUndefined();
    const swapped = sample();
    swapped.gravity.views[2]!.elevation = NaN;
    expect(gravityFromManifest(swapped, base)).toBeUndefined();
    const duplicate = sample();
    duplicate.assets.push(duplicate.assets[1]!);
    expect(gravityFromManifest(duplicate, base)).toBeUndefined();
  });
  it('checks each index row before accepting an edition', () => {
    const work = { id: 0, seed, cover: 'orbit', film: false };
    const doc = { version: 1, algorithm: 'gravity-v1', works: [work] };
    expect(gravityIndex(doc)).toEqual([work]);
    expect(gravityIndex({ ...doc, works: [work, work] })).toBeNull();
    expect(gravityIndex({ ...doc, works: [{ ...work, cover: '../../a' }] })).toBeNull();
    expect(isGravityView('image')).toBe(false);
    expect(isGravityView('cover')).toBe(true);
    expect(isGravityView('film')).toBe(true);
  });
});
