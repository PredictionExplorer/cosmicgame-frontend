import { allowsMeasurement } from '@/lib/analyticsPrivacy';
import { milestone } from '@/lib/landing/engagement';

export type StudyResource = 'guide' | 'art-guide' | 'white-paper';
export const STUDY_MS = 60_000;
const ACTIVE_MS = 30_000;

/** One article, one reading clock. Count intervals with a visible article in
 * a foreground tab and recent activity. Do not add time from a sleeping device,
 * tab switches, the header, the footer or a different guide. */
export function observeStudy(article: HTMLElement, resource: StudyResource) {
  if (!allowsMeasurement()) return;
  let elapsed = 0;
  let halfway = false;
  let lastInput = 0;
  let previous: number | undefined;
  let timer: number | undefined;
  let opened = false;
  let done = false;

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    previous = undefined;
  }

  function sample() {
    const now = performance.now();
    if (
      document.visibilityState !== 'visible' ||
      !document.hasFocus() ||
      !article.isConnected ||
      now - lastInput > ACTIVE_MS
    ) {
      stop();
      return;
    }
    const { top, bottom, height } = article.getBoundingClientRect();
    if (height <= 0 || top >= innerHeight * 0.75 || bottom <= innerHeight * 0.25) {
      previous = undefined;
      return;
    }
    if (innerHeight / 2 >= top + height / 2) halfway = true;
    if (previous !== undefined) elapsed += Math.min(now - previous, 1000);
    previous = now;
    if (halfway && elapsed >= STUDY_MS) {
      milestone('deep', resource);
      done = true;
      stop();
    }
  }

  function active() {
    if (done || document.visibilityState !== 'visible' || !document.hasFocus()) return;
    if (!opened) {
      opened = milestone('open', resource);
      if (!opened) {
        done = true;
        return;
      }
    }
    lastInput = performance.now();
    if (timer === undefined) {
      timer = window.setInterval(sample, 1000);
      sample();
    }
  }
  function visibility() {
    if (document.visibilityState === 'visible') active();
    else stop();
  }
  const inputs = ['scroll', 'keydown', 'pointerdown', 'focus', 'pageshow'];
  for (const type of inputs) window.addEventListener(type, active, { passive: true });
  window.addEventListener('blur', stop);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', visibility);
  active();
  return () => {
    stop();
    for (const type of inputs) window.removeEventListener(type, active);
    window.removeEventListener('blur', stop);
    window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', visibility);
  };
}
