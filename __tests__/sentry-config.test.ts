const mockInit = jest.fn();
const mockLoad = jest.fn();
const mockReplay = jest.fn();

jest.mock('@sentry/nextjs', () => ({
  init: mockInit,
  browserSessionIntegration: (options: unknown) => options,
  lazyLoadIntegration: mockLoad,
  addIntegration: jest.fn(),
}));

describe('Sentry runtime policy', () => {
  beforeEach(() => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      SENTRY_ENVIRONMENT: '',
      NEXT_PUBLIC_SENTRY_DSN: '',
      VERCEL_ENV: 'preview',
      NEXT_PUBLIC_VERCEL_ENV: 'preview',
    });
    jest.useFakeTimers();
    mockLoad.mockResolvedValue(mockReplay);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  async function loadConfigs() {
    await jest.isolateModulesAsync(async () => {
      await import('../sentry.client.config');
      await import('../sentry.server.config');
      await import('../sentry.edge.config');
    });
  }

  it('keeps all three SDKs disabled and skips lazy replay without a DSN', async () => {
    await loadConfigs();
    await jest.advanceTimersByTimeAsync(5_000);
    expect(mockInit).toHaveBeenCalledTimes(3);
    for (const [options] of mockInit.mock.calls) expect(options.enabled).toBe(false);
    expect(mockLoad).not.toHaveBeenCalled();
  });

  it('keeps collection restricted, tracing server-side and replay masked and error-only', async () => {
    process.env.NEXT_PUBLIC_SENTRY_DSN = 'https://test@ingest.example/1';
    await loadConfigs();
    expect(mockInit).toHaveBeenCalledTimes(3);
    for (const [options] of mockInit.mock.calls) {
      expect(options).toMatchObject({
        enabled: true,
        environment: 'vercel-preview',
        attachStacktrace: false,
        traceLifecycle: 'static',
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpBodies: [],
          httpHeaders: {
            request: { deny: expect.arrayContaining(['forwarded', '-ip', '-user', 'referer']) },
            response: { deny: expect.arrayContaining(['forwarded', '-ip', '-user', 'location']) },
          },
          urlQueryParams: { deny: expect.arrayContaining(['address', 'wallet']) },
          genAI: { inputs: false, outputs: false },
          graphQL: { document: false, variables: false },
          mcp: { inputs: false, outputs: false },
          databaseQueryData: false,
          queues: false,
          stackFrameVariables: false,
        },
      });
    }
    const [client, server, edge] = mockInit.mock.calls.map(([options]) => options);
    expect(client).not.toHaveProperty('tracesSampleRate');
    expect(client).toMatchObject({
      integrations: [{ lifecycle: 'route' }],
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 1,
    });
    expect(server.tracesSampleRate).toBe(0.1);
    expect(edge.tracesSampleRate).toBe(0.1);
    expect(mockLoad).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(5_000);
    expect(mockLoad).toHaveBeenCalledWith('replayIntegration');
    expect(mockReplay).toHaveBeenCalledWith({
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
      networkCaptureBodies: false,
    });
  });
});
