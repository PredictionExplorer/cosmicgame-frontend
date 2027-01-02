import { RECIPIENT_SERIES, exhibitWork } from '../featured-art';
import { loadOutcome, parseOutcome } from '../orbit-record';
import { viewQuery, viewSources, zoomSources } from '../showcase-art';

jest.mock('@/utils/urls', () => ({
  ...jest.requireActual('@/utils/urls'),
  getMetadataUrl: (id: number) => 'https://primary.test/metadata/' + id,
  mediaFailoverUrl: (url: string) => url.replace('primary.test', 'mirror.test'),
}));

const work = { TokenId: 91, Seed: 'ae'.repeat(32) };
const record = (fate: unknown) => ({
  properties: { token_id: work.TokenId, seed: '0x' + work.Seed, simulation: { fate } },
});
const together = { outcome: 'eternal_dance', horizon_steps: 8_000_000 };
const escape = { outcome: 'ejection', horizon_steps: 8_000_000, ejection_step: 1_530_000 };

describe('the simulation behind the selected Signature', () => {
  it('keeps each featured photograph, record and full-size image on the same camera and seed', () => {
    const published = [
      [23, 'syzygy', 'together', 8_000_000],
      [57, 'slingshot', 'escape', 1_760_000],
      [24, 'eclipse', 'escape', 1_530_000],
      [2, 'inscription', 'together', 8_000_000],
      [67, 'horizon', 'escape', 1_320_000],
    ] as const;
    expect(RECIPIENT_SERIES.map((entry) => entry.TokenId)).toEqual(published.map(([id]) => id));
    for (const [id, camera, kind, step] of published) {
      const entry = RECIPIENT_SERIES.find((piece) => piece.TokenId === id)!;
      expect(exhibitWork(entry)?.outcome).toEqual({ kind, step });
      expect(viewQuery(entry, 'gravity')).toBe('?gravity=' + camera);
      expect(zoomSources(entry, 'gravity')[0]).toEqual(
        expect.stringContaining(
          '/0x' + entry.Seed + '/images/web/gravity_' + camera + '_full.webp',
        ),
      );
      expect(viewQuery(entry, 'ink')).toBe('?ink=image');
      expect(viewQuery(entry, 'light')).toBe('');
      expect(viewSources(entry, 'ink').flat()[0]).toEqual({
        src: '/images/landing/signature-' + id + '-ink.webp',
        width: 640,
      });
      const other = { ...entry, Seed: work.Seed };
      expect(exhibitWork(other)).toBeUndefined();
      expect(viewQuery(other, 'gravity')).toBe('?gravity=cover');
      expect(viewSources(other, 'gravity').flat()[0]).toMatchObject({
        src: expect.stringContaining('/0x' + work.Seed + '/images/web/gravity_card.webp'),
      });
    }
  });

  it('reports only the observed horizon or the recorded escape, bound to both identifiers', () => {
    expect(parseOutcome(work, record(together))).toEqual({ kind: 'together', step: 8_000_000 });
    expect(parseOutcome(work, record(escape))).toEqual({ kind: 'escape', step: 1_530_000 });
    expect(parseOutcome({ ...work, TokenId: 90 }, record(escape))).toBeUndefined();
    expect(parseOutcome({ ...work, Seed: 'bb'.repeat(32) }, record(escape))).toBeUndefined();
    expect(parseOutcome(work, null)).toBeUndefined();
  });

  it.each([
    null,
    {},
    { ...together, outcome: 'unknown' },
    { ...together, ejection_step: 12 },
    { ...together, horizon_steps: Number.MAX_SAFE_INTEGER + 1 },
    { ...together, horizon_steps: 0 },
    { ...escape, ejection_step: '100' },
    { ...escape, ejection_step: -1 },
    { ...escape, ejection_step: 0.5 },
    { ...escape, ejection_step: escape.horizon_steps + 1 },
  ])('rejects malformed or contradictory observations (%j)', (fate) => {
    expect(parseOutcome(work, record(fate))).toBeUndefined();
  });

  const savedFetch = global.fetch;
  afterEach(() => {
    global.fetch = savedFetch;
  });
  it('retries an incorrect result on the configured mirror without forwarding page details', async () => {
    const controller = new AbortController();
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ properties: { ...record(together).properties, token_id: 8 } }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => record(escape) });
    global.fetch = fetcher;
    await expect(loadOutcome(work, controller.signal)).resolves.toEqual({
      kind: 'escape',
      step: 1_530_000,
    });
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      'https://primary.test/metadata/91',
      'https://mirror.test/metadata/91',
    ]);
    expect(fetcher.mock.calls[1][1]).toMatchObject({
      signal: controller.signal,
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
  });

  it('gives up after the configured origins and abandons a cancelled request', async () => {
    const controller = new AbortController();
    const fetcher = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ ok: false });
    global.fetch = fetcher;
    await expect(loadOutcome(work, controller.signal)).resolves.toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
    controller.abort();
    await expect(loadOutcome(work, controller.signal)).resolves.toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
