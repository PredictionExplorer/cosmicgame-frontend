import { publicationSeed } from '../art-frame';
import { availability, parseSnapshot, readStage, watchPublication } from '../artwork-publication';

jest.mock('@/lib/serverRotation', () => ({
  ...jest.requireActual('@/lib/serverRotation'),
  apiBaseUrls: ['https://a1.example/api/cosmicgame', 'https://a2.example/api/cosmicgame'],
}));

const a = '0x' + 'a'.repeat(64);
const b = '0x' + 'b'.repeat(64);
const root = '/images/new/cosmicsignature/';
const report = (age = 0) => ({
  version: 1,
  updatedAt: Math.floor(Date.now() / 1000) - age,
  items: { [a]: 'rendering', [b]: 'queued' },
});
const ok = (json: unknown) => ({ ok: true, json: async () => json });

test('only originals served by the configured media hosts enter the queue', () => {
  const path = root + a + '/thumb_card.webp';
  expect(publicationSeed(['https://a2.example' + path])).toBe(a);
  expect(publicationSeed([[{ src: 'https://a1.example' + root + b + '.png', width: 3456 }]])).toBe(
    b,
  );
  for (const origin of ['https://remote.example', 'https://a1.example.fake', '']) {
    expect(publicationSeed([origin + path])).toBeUndefined();
  }
  expect(publicationSeed(['https://a1.example' + root + '0x123.png'])).toBeUndefined();
  expect(
    publicationSeed(['https://a1.example' + root + a + '/images/web/ink.webp']),
  ).toBeUndefined();
});

test('rejects stale, invalid, future and unsupported snapshots and unexpected stages', () => {
  for (const value of [
    null,
    {},
    report(122),
    report(-90),
    { ...report(), version: 2 },
    { ...report(), updatedAt: NaN },
    { ...report(), items: [] },
  ]) {
    expect(parseSnapshot(value, Date.now())).toBeUndefined();
  }
  const snapshot = parseSnapshot(
    { ...report(), items: { [a]: 'publishing', [b]: 'other' } },
    Date.now(),
  );
  expect(readStage(snapshot, a)).toBe('publishing');
  expect(readStage(snapshot, b)).toBeUndefined();
});

describe('publication checks', () => {
  const original = global.fetch;
  const observer = global.IntersectionObserver;
  const fetcher = jest.fn();
  let now = Date.now();
  beforeEach(() => {
    now += 300_000;
    jest.useFakeTimers({ now });
    global.fetch = fetcher.mockReset();
  });
  afterEach(() => {
    global.fetch = original;
    global.IntersectionObserver = observer;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('shares the same public request across plates and refreshes after the interval', async () => {
    fetcher.mockImplementation(() => ok(report()));
    await expect(Promise.all([availability(a), availability(b), availability(a)])).resolves.toEqual(
      ['rendering', 'queued', 'rendering'],
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining('generation-status.json?t='),
      expect.objectContaining({ credentials: 'omit', cache: 'no-store' }),
    );
    jest.advanceTimersByTime(30_000);
    await availability(a);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('tries the mirror on a stale response and avoids probing known jobs', async () => {
    fetcher.mockResolvedValueOnce(ok(report(900))).mockResolvedValueOnce(ok(report()));
    await expect(availability(b)).resolves.toBe('queued');
    expect(fetcher.mock.calls[1]?.[0]).toMatch(/^https:\/\/a2\.example\//);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('probes each unknown seed once per interval and distinguishes absence from failure', async () => {
    fetcher
      .mockRejectedValueOnce(new Error())
      .mockResolvedValueOnce(ok(report(900)))
      .mockResolvedValue({ ok: false, status: 404 });
    await expect(Promise.all([availability(a), availability(a)])).resolves.toEqual([
      'pending',
      'pending',
    ]);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(fetcher.mock.calls[2]?.[1]).toMatchObject({ method: 'HEAD' });
    jest.advanceTimersByTime(30_000);
    fetcher.mockResolvedValue({ ok: false, status: 500 });
    await expect(availability(a)).resolves.toBe('unavailable');
    jest.advanceTimersByTime(30_000);
    fetcher
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce({ ok: true, headers: { get: () => 'image/webp' } });
    await expect(availability(a)).resolves.toBe('ready');
  });

  it('pauses offscreen and hidden, resumes, and detaches on cleanup', async () => {
    const disconnect = jest.fn();
    let intersect!: (inView: boolean) => void;
    global.IntersectionObserver = jest.fn((callback) => {
      intersect = (isIntersecting) => callback([{ isIntersecting }]);
      return { observe: jest.fn(), disconnect };
    }) as unknown as typeof IntersectionObserver;
    const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const change = jest.fn();
    fetcher.mockImplementation(() => ok(report()));
    const stop = watchPublication(document.createElement('div'), a, change);
    expect(fetcher).not.toHaveBeenCalled();
    intersect(true);
    await jest.advanceTimersByTimeAsync(1);
    expect(change).toHaveBeenCalledWith('rendering');
    intersect(false);
    await jest.advanceTimersByTimeAsync(60_000);
    hidden.mockReturnValue(true);
    intersect(true);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(fetcher).toHaveBeenCalledTimes(1);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await jest.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    stop();
    window.dispatchEvent(new Event('online'));
    await jest.advanceTimersByTimeAsync(60_000);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledTimes(2);
  });
});
