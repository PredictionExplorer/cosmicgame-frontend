import { track } from '@vercel/analytics';

import { routing } from '@/i18n/routing';
import { allowsMeasurement } from '@/lib/analyticsPrivacy';
import { APP_ORIGIN, splitLocalePrefix } from '@/lib/hostRouting';

import {
  advance,
  MILESTONES,
  VISIT_STORAGE_KEY,
  VISIT_TTL_MS,
  type Milestone,
  type Signal,
  type Source,
} from './milestones';

type Visit = { at: number; seen: Milestone[]; check?: true };
let memory: Visit | undefined;

function currentVisit(now: number): Visit | undefined {
  let prior = memory;
  try {
    if (!memory) {
      const stored = window.sessionStorage.getItem(VISIT_STORAGE_KEY);
      prior = stored ? JSON.parse(stored) : undefined;
    }
  } catch {
    // Sandboxed tabs can prohibit storage. In that case only the current
    // document can retain progress through client-side navigation.
  }
  if (
    !prior ||
    !Number.isSafeInteger(prior.at) ||
    prior.at > now ||
    now - prior.at >= VISIT_TTL_MS ||
    !Array.isArray(prior.seen) ||
    !prior.seen.every((key) => typeof key === 'string' && Object.hasOwn(MILESTONES, key))
  ) {
    return undefined;
  }
  return prior;
}

/** Only low-cardinality labels go into the event. No timestamp, progress
 * flags, URL parameters, wallet, token, quiz answer or generated identifier. */
export function milestone(signal: Signal, source?: Source): boolean {
  if (!allowsMeasurement() || document.visibilityState !== 'visible') return false;
  const at = Date.now();
  const prior = currentVisit(at);
  // Keep release verification out of audience counts, including after the
  // reading link removes the query string. Close the test tab to end it.
  const check =
    prior?.check === true ||
    (signal !== 'open' &&
      signal !== 'deep' &&
      new URLSearchParams(window.location.search).get('cs_check') === '1');
  const seen = new Set<Milestone>(check && !prior?.check ? [] : prior?.seen);
  const added = advance(seen, signal);
  if (!seen.has('visit')) return false;
  const visit: Visit = { at, seen: [...seen] };
  if (check) visit.check = true;
  try {
    window.sessionStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(visit));
    memory = undefined;
  } catch {
    // Private browsing or a full storage quota must not break the exhibition.
    memory = visit;
  }
  const locale = splitLocalePrefix(window.location.pathname).locale ?? routing.defaultLocale;
  for (const key of added) {
    const data = source && key !== 'visit' ? { locale, source } : { locale };
    try {
      if (check) track('QA Landing', { ...data, step: key });
      else track(MILESTONES[key], data);
    } catch {
      // Analytics is always optional, including when an extension blocks it.
    }
  }
  return true;
}

/** Run only while the public home is mounted. The provider registers its
 * queue in a React effect, so count the first visible frame after hydration. */
export function observeLanding() {
  if (!allowsMeasurement()) return;
  const visit = () => milestone('visit');
  const frame = window.requestAnimationFrame(visit);
  const click = (event: MouseEvent) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const link = event.target.closest('a');
    if (
      link?.origin === APP_ORIGIN &&
      /^\/detail\/\d+$/.test(splitLocalePrefix(link.pathname).publicPath)
    ) {
      milestone('art', 'detail');
    }
  };
  document.addEventListener('visibilitychange', visit);
  document.addEventListener('click', click);
  return () => {
    window.cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', visit);
    document.removeEventListener('click', click);
  };
}
