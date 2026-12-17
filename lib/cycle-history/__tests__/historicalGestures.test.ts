import { QueryClient } from '@tanstack/react-query';

import { historicalGestureOptions } from '@/hooks/useHistoricalGestures';
import { getChatContext, getChatLegacyGestures } from '@/services/api/chat';
import type { GestureInfo, RoundInfo } from '@/services/api/types';

jest.unmock('@tanstack/react-query');

jest.mock('@/services/api/chat', () => ({
  getChatApiBase: () => '/api/cosmicgame',
  getChatContext: jest.fn(),
  getChatLegacyGestures: jest.fn(),
}));

const first = {
  RoundNum: 0,
  BidPosition: 1,
  TimeStamp: 1000,
  EvtLogId: 100,
  BidderAddr: '0x' + '1'.repeat(40),
} as GestureInfo;
const second = { ...first, BidPosition: 2, EvtLogId: 101 };
const cycle = { RoundNum: 0, TimeStamp: 1500, RoundStats: { TotalBids: 2 } } as RoundInfo;
const compact = jest.mocked(getChatContext),
  legacy = jest.mocked(getChatLegacyGestures);
const client = new QueryClient();
beforeEach(() => {
  client.clear();
  jest.resetAllMocks();
});

it('uses compact metadata once across consumers', async () => {
  compact.mockResolvedValue({ gestures: [first, second], revision: '1' });
  const load = () => client.fetchQuery(historicalGestureOptions(cycle));
  expect(await load()).toEqual([first, second]);
  await load();
  expect(compact).toHaveBeenCalledTimes(1);
  expect(legacy).not.toHaveBeenCalled();
  expect(historicalGestureOptions(undefined).enabled).toBe(false);
});

it('recovers a partial snapshot only through a complete checked legacy history', async () => {
  compact.mockResolvedValue({ gestures: [second], revision: '1' });
  legacy.mockResolvedValue([second, first]);
  const rows = await client.fetchQuery(historicalGestureOptions(cycle));
  expect(rows).toEqual([first, second]);
});

it('surfaces failures rather than rendering a partial cycle', async () => {
  compact.mockRejectedValue(new Error('unavailable'));
  legacy.mockResolvedValue([second]);
  await expect(client.fetchQuery(historicalGestureOptions(cycle))).rejects.toThrow('Incomplete');
});

it('does not start a fallback request after cancellation', async () => {
  compact.mockImplementation(
    (_id, { signal }) =>
      new Promise((_resolve, reject) => {
        signal!.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const pending = client.fetchQuery(historicalGestureOptions(cycle));
  await client.cancelQueries();
  await expect(pending).rejects.toThrow();
  expect(legacy).not.toHaveBeenCalled();
});
