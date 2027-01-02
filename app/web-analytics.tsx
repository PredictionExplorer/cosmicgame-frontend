'use client';

import { Analytics } from '@vercel/analytics/next';

import { beforeAnalytics } from '@/lib/analyticsPrivacy';

/** beforeSend is a function and must be passed within a client boundary. */
export function VercelAnalytics() {
  return <Analytics beforeSend={beforeAnalytics} />;
}
