import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { getWalletResults } from '@/services/api/results';
import { get_round_list } from '@/services/api/rounds';

import { useWalletResults } from '../useWalletResults';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/services/api/results', () => ({ getWalletResults: jest.fn() }));
jest.mock('@/services/api/rounds', () => ({ get_round_list: jest.fn() }));

const wallet = '0x1111111111111111111111111111111111111111';
const other = '0x2222222222222222222222222222222222222222';

it('shares concurrent strips and reads afresh for new cycles, changed wallets, and returning visitors', async () => {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cache}>{children}</QueryClientProvider>
  );
  const read = jest.mocked(getWalletResults).mockResolvedValue(
    new Map([
      [0, { cycle: 0 }],
      [1, { cycle: 1 }],
    ]) as Awaited<ReturnType<typeof getWalletResults>>,
  );
  const open = { RoundNum: 1, TimeStamp: 0 };
  const first = { RoundNum: 0, TimeStamp: 1 };
  cache.setQueryData(['roundList'], [first, open]);
  const { result, rerender, unmount } = renderHook(
    (address: string | null) => [useWalletResults(address), useWalletResults(address)],
    { initialProps: null as string | null, wrapper },
  );
  expect(read).not.toHaveBeenCalled();
  rerender(wallet);
  await waitFor(() => expect(result.current.every((q) => q.isSuccess)).toBe(true));
  expect(read).toHaveBeenCalledTimes(1);
  expect(get_round_list).not.toHaveBeenCalled();
  expect(cache.getQueryData(['walletResults', wallet, 0])).toBeDefined();
  act(() => {
    cache.setQueryData(['roundList'], [first, { RoundNum: 1, TimeStamp: 3 }]);
  });
  await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  rerender(other);
  await waitFor(() => expect(read).toHaveBeenCalledWith(other, expect.anything()));
  expect(read).toHaveBeenCalledTimes(3);
  unmount();
  await waitFor(() => expect(cache.getQueryData(['walletResults', other, 1])).toBeUndefined());
  const again = renderHook(() => useWalletResults(other), { wrapper });
  await waitFor(() => expect(again.result.current.isSuccess).toBe(true));
  expect(read).toHaveBeenCalledTimes(4);
  again.unmount();
  cache.clear();
});
