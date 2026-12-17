import type { ExhaustiveDataCollection } from '@sentry/nextjs';

// Sentry 11 collects more by default. Keep the previous privacy boundary and
// require a decision at type-check time for every new data category.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/migration/v10-to-v11/#data-collection
const identifyingKeys = ['forwarded', '-ip', 'remote-', 'via', '-user', 'address', 'wallet'];
const dataCollection = {
  userInfo: false,
  cookies: false,
  // Referrer and redirect headers can carry the entire wallet lookup URL.
  httpHeaders: {
    request: { deny: [...identifyingKeys, 'referer', 'referrer'] },
    response: { deny: [...identifyingKeys, 'location'] },
  },
  httpBodies: [],
  urlQueryParams: { deny: identifyingKeys },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  graphQL: { document: false, variables: false },
  databaseQueryData: false,
  queues: false,
  // Local variable capture was never enabled in this application.
  stackFrameVariables: false,
  frameContextLines: 7,
} satisfies ExhaustiveDataCollection;

/** Preserve v10 environment names, message grouping and transaction sampling. */
export function sentryOptions(vercelEnv: string | undefined) {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  return {
    dsn,
    enabled: Boolean(dsn),
    environment:
      process.env.SENTRY_ENVIRONMENT || (vercelEnv ? `vercel-${vercelEnv}` : process.env.NODE_ENV),
    dataCollection,
    attachStacktrace: false,
    traceLifecycle: 'static' as const,
  };
}
