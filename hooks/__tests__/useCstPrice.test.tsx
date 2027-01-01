import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCstPrice } from '@/hooks/useCstPrice';

jest.unmock('@tanstack/react-query');

const originalFetch = global.fetch;
const fetchMock = jest.fn();
const price = { cstUsd: 0.2533, ethUsd: 1593.71, sampledAtMs: Date.now() };

function renderPrice() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  return renderHook(useCstPrice, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  global.fetch = fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => price });
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.useRealTimers();
});

describe('useCstPrice', () => {
  it('reads the same-origin endpoint and hides the previous price when a refresh fails', async () => {
    const { result } = renderPrice();
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(price));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cst-price',
      expect.objectContaining({
        signal: expect.any(AbortSignal),
      }),
    );

    fetchMock.mockResolvedValueOnce({ ok: false });
    await act(async () => {
      await result.current.refetch();
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it.each([
    { cstUsd: 0 },
    { ethUsd: 'invalid' },
    { sampledAtMs: Date.now() - 180_000 },
    { sampledAtMs: Date.now() + 180_000 },
  ])('rejects bad responses including %j', async (badField) => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ ...price, ...badField }) });
    const { result } = renderPrice();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it('expires a cached sample even if a background request never completes', async () => {
    jest.useFakeTimers({ now: price.sampledAtMs });
    const { result } = renderPrice();
    await waitFor(() => expect(result.current.data).toEqual(price));
    fetchMock.mockImplementation(() => new Promise(() => {}));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100_000);
    });
    expect(result.current.isError).toBe(true);
    expect(result.current.data).toBeUndefined();
  });
});
