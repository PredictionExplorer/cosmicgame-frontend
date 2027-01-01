/** @jest-environment node */

import { archivedReport, readRecipients } from '../readRecipients';

jest.mock('@/lib/serverRotation', () => ({
  apiBaseUrls: ['https://a.test', 'https://b.test'],
  getApiBase: () => 'https://b.test',
}));

const account = '0x' + 'ab'.repeat(20);
const dashboard = { status: 1, CurRoundNum: 5, MainStats: { NumCSTokenMints: 100 } };
function payload(data: unknown) {
  return { ok: true, json: async () => data } as Response;
}

const records = Array.from({ length: 5 }, (_, cycle) => [
  { RoundNum: cycle, RecordType: 0, WinnerIndex: 0, WinnerAddr: account, Amount: '1' },
  { RoundNum: cycle, RecordType: 1, WinnerIndex: 0, WinnerAddr: account, Amount: '1000' },
  ...Array.from({ length: 20 }, (_, i) => ({
    RoundNum: cycle,
    RecordType: 2,
    WinnerIndex: i,
    WinnerAddr: account,
    TokenId: cycle * 20 + i,
  })),
])
  .reverse()
  .flat();

describe('public record refresh', () => {
  const previousNetwork = process.env.NEXT_PUBLIC_NETWORK;
  const previousFetch = global.fetch;
  const request = jest.fn();

  beforeEach(() => {
    process.env.NEXT_PUBLIC_NETWORK = 'mainnet';
    global.fetch = request;
    request.mockReset();
  });
  afterEach(() => {
    global.fetch = previousFetch;
    if (previousNetwork == null) delete process.env.NEXT_PUBLIC_NETWORK;
    else process.env.NEXT_PUBLIC_NETWORK = previousNetwork;
  });

  it('keeps all pages on a single indexer, including a final short page', async () => {
    const rows = [
      ...records,
      ...Array.from({ length: 391 }, (_, i) => ({
        RoundNum: 0,
        RecordType: 10,
        WinnerIndex: i,
        WinnerAddr: account,
        Amount: '100',
      })),
    ];
    request
      .mockResolvedValueOnce(payload(dashboard))
      .mockResolvedValueOnce(payload({ GlobalPrizeHistory: rows.slice(0, 500) }))
      .mockResolvedValueOnce(payload({ GlobalPrizeHistory: rows.slice(500) }));
    const result = await readRecipients();
    expect(result.through).toBe(4);
    expect(result.recipients[0]).toMatchObject({ eth: 39105n, cst: 5000n, nfts: 100 });
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      'https://b.test/statistics/dashboard',
      'https://b.test/prizes/history/global/0/500', // lexicon-allow-backend-type
      'https://b.test/prizes/history/global/500/500', // lexicon-allow-backend-type
    ]);
  });

  it('restarts at the mirror after a failed read and only uses complete history', async () => {
    request
      .mockResolvedValueOnce(payload(dashboard))
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce(payload(dashboard))
      .mockResolvedValueOnce(payload({ GlobalPrizeHistory: records }));
    expect((await readRecipients()).through).toBe(4);
    expect(request.mock.calls[2]?.[0]).toBe('https://a.test/statistics/dashboard');
  });

  it('stops a server that ignores pagination instead of replaying the first page', async () => {
    const page = { GlobalPrizeHistory: Array(500).fill(records[0]) };
    request.mockImplementation(async (url: string) =>
      payload(url.endsWith('dashboard') ? dashboard : page),
    );
    expect(await readRecipients()).toBe(archivedReport);
    // Each mirror was consulted once for counters and twice for the repeated page.
    expect(request).toHaveBeenCalledTimes(6);
  });

  it.each([
    { status: 0, GlobalPrizeHistory: records },
    { GlobalPrizeHistory: records.slice(1) },
    { GlobalPrizeHistory: records.slice(0, -1) },
    { GlobalPrizeHistory: [...records, records[0]] },
    { GlobalPrizeHistory: [] },
    {},
  ])('falls back to the labeled archive if the ledger is damaged (%#)', async (body) => {
    request.mockImplementation(async (url: string) =>
      payload(url.endsWith('dashboard') ? dashboard : body),
    );
    expect(await readRecipients()).toBe(archivedReport);
  });

  it('does not mix Arbitrum records with preview-network balances', async () => {
    process.env.NEXT_PUBLIC_NETWORK = 'local';
    expect(await readRecipients()).toBe(archivedReport);
    expect(request).not.toHaveBeenCalled();
  });
});
