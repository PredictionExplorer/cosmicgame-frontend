import { allowsMeasurement } from '@/lib/analyticsPrivacy';
import { milestone } from '@/lib/landing/engagement';

/** Union of played intervals, so a loop or a jump to the ending cannot
 * stand in for watching distinct parts of the opening film. */
export function filmCoverage() {
  const spans: [number, number][] = [];
  return (from: number, to: number) => {
    let total = 0;
    for (let i = spans.length - 1; i >= 0; i--) {
      const [start, end] = spans[i]!;
      if (end < from || start > to) {
        total += end - start;
      } else {
        from = Math.min(from, start);
        to = Math.max(to, end);
        spans.splice(i, 1);
      }
    }
    spans.push([from, to]);
    return total + (to - from);
  };
}

export function observeFilm(video: HTMLVideoElement, duration: number) {
  if (!allowsMeasurement()) return;
  const cover = filmCoverage();
  let previous: { time: number; wall: number } | undefined;
  let startMode: 'auto' | 'manual' | undefined;
  let watched = false;
  let almost = false;
  const reset = () => {
    previous = undefined;
  };
  function sample() {
    if (almost) return;
    if (document.visibilityState !== 'visible' || video.seeking) return reset();
    const { top, bottom, height } = video.getBoundingClientRect();
    if (!height || Math.min(innerHeight, bottom) - Math.max(0, top) < height / 2) return reset();
    const time = Math.min(video.currentTime, duration);
    const wall = performance.now();
    const last = previous;
    previous = video.paused || video.ended ? undefined : { time, wall };
    if (!last || time <= last.time) return;
    // A seek can deliver timeupdate before the seeking notification.
    if (time - last.time > ((wall - last.wall) * video.playbackRate) / 1000 + 0.15) return;
    const fraction = cover(last.time, time) / duration;
    if (!startMode) {
      startMode = video.dataset.playback === 'auto' ? 'auto' : 'manual';
      milestone('start', startMode);
    }
    if (!watched && fraction >= 0.5) {
      milestone('watched', startMode);
      watched = true;
    }
    if (fraction >= 0.9) {
      milestone('almost', startMode);
      almost = true;
    }
  }
  const sampleEvents = ['playing', 'timeupdate', 'pause', 'ended'];
  const breaks = ['seeking', 'emptied', 'waiting'];
  for (const type of sampleEvents) video.addEventListener(type, sample);
  for (const type of breaks) video.addEventListener(type, reset);
  document.addEventListener('visibilitychange', reset);
  return () => {
    for (const type of sampleEvents) video.removeEventListener(type, sample);
    for (const type of breaks) video.removeEventListener(type, reset);
    document.removeEventListener('visibilitychange', reset);
  };
}
