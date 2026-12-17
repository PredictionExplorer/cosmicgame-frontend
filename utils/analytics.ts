/** Google Analytics 4 measurement ID from environment. */
export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;

/** Drop public lookup parameters, including duplicate and URL-encoded keys.
 * Apply the same rule to the referrer when navigating away from a lookup. */
function analyticsUrl(raw: string): URL {
  const url = new URL(raw, window.location.origin);
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(address|wallet)$/i.test(key)) url.searchParams.delete(key);
  }
  return url;
}

/** Initialize the lazy tag with the first sanitized view. A separate inline
 * config would send the browser's full page_location before this hook runs. */
export const pageview = (url: string): void => {
  if (typeof window === 'undefined') return;
  if (!window.gtag && GA_TRACKING_ID) {
    const target = window as Window & { dataLayer?: IArguments[] };
    const queue = (target.dataLayer ??= []);
    window.gtag = function () {
      // gtag.js consumes the Arguments object for each queued command.
      queue.push(arguments);
    };
    window.gtag('js', new Date());
  }
  if (!window.gtag) return;
  const location = analyticsUrl(url);
  window.gtag('config', GA_TRACKING_ID, {
    page_path: location.pathname + location.search,
    page_location: location.href,
    page_referrer: document.referrer ? analyticsUrl(document.referrer).href : '',
  });
};

interface GtagEvent {
  action: string;
  category: string;
  label: string;
  value?: number;
}

/** Sends a custom event to Google Analytics. */
export const event = ({ action, category, label, value }: GtagEvent): void => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value,
    });
  }
};
