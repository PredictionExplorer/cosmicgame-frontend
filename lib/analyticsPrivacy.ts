import type { BeforeSendEvent } from '@vercel/analytics';

export function allowsMeasurement() {
  return (
    typeof window !== 'undefined' &&
    navigator.doNotTrack !== '1' &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  );
}

/** Keep the provider's existing page-view attribution. A milestone needs
 * only the current pathname, never a fragment or query-string identity. */
export function beforeAnalytics(event: BeforeSendEvent): BeforeSendEvent | null {
  if (!allowsMeasurement()) return null;
  try {
    const url = new URL(event.url, window.location.origin);
    url.hash = '';
    if (event.type === 'event') url.search = '';
    else
      for (const key of [...url.searchParams.keys()]) {
        if (/^(address|wallet)$/i.test(key)) url.searchParams.delete(key);
      }
    return { ...event, url: url.href };
  } catch {
    return null;
  }
}
