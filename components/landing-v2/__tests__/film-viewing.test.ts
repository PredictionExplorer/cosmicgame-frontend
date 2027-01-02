import { track } from '@vercel/analytics';

import { MILESTONES } from '@/lib/landing/milestones';

import { filmCoverage, observeFilm } from '../film-viewing';

const sent = jest.mocked(track);
const names = () => sent.mock.calls.map(([name]) => name);
function observe() {
  const media = document.createElement('video');
  let top = 0;
  let paused = false;
  let time = 0;
  media.dataset.playback = 'auto';
  jest
    .spyOn(media, 'getBoundingClientRect')
    .mockImplementation(() => ({ top, bottom: top + 400, height: 400 }) as DOMRect);
  Object.defineProperties(media, {
    currentTime: { get: () => time },
    paused: { get: () => paused },
  });
  const stop = observeFilm(media, 12.5);
  const tick = (next: number, delta: number, kind = 'timeupdate') => {
    time = next;
    jest.advanceTimersByTime(delta);
    media.dispatchEvent(new Event(kind));
  };
  return {
    tick,
    stop,
    media,
    offset: (v: number) => {
      top = v;
    },
    pause: () => {
      paused = true;
    },
  };
}

describe('opening film measurement', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    sessionStorage.clear();
    sent.mockClear();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('counts unique time covered by partial and overlapping plays', () => {
    const cover = filmCoverage();
    expect(cover(2, 4)).toBe(2);
    expect(cover(6, 8)).toBe(4);
    expect(cover(3, 7)).toBe(6);
    expect(cover(2, 8)).toBe(6);
    expect(cover(1, 2)).toBe(7);
    expect(cover(0, 10)).toBe(10);
  });
  it('distinguishes real playback from mounting, and records the 50% and 90% boundaries once', () => {
    const { tick, stop, media } = observe();
    tick(0, 0, 'playing');
    expect(sent).not.toHaveBeenCalled();
    tick(6.24, 6240);
    expect(names()).toEqual([MILESTONES.visit, MILESTONES.start]);
    expect(sent).toHaveBeenCalledWith(MILESTONES.start, { locale: 'en', source: 'auto' });
    media.dataset.playback = 'manual';
    tick(6.25, 10);
    expect(sent).toHaveBeenCalledWith(MILESTONES.watched, { locale: 'en', source: 'auto' });
    expect(names().at(-1)).toBe(MILESTONES.watched);
    tick(11.25, 5000);
    tick(12.5, 1250, 'ended');
    expect(names()).toEqual([
      MILESTONES.visit,
      MILESTONES.start,
      MILESTONES.watched,
      MILESTONES.almost,
    ]);
    stop?.();
  });
  it('does not count a seek to the last scene, repeated plays of that scene, or paused time', () => {
    const { media, tick, pause, stop } = observe();
    media.dataset.playback = 'manual';
    tick(0, 0, 'playing');
    tick(8.5, 50);
    for (let i = 0; i < 3; i++) {
      tick(8.5, 100, 'seeking');
      tick(8.5, 0, 'playing');
      tick(12.5, 4000);
    }
    pause();
    tick(12.5, 0, 'pause');
    tick(12.5, 10000);
    expect(names()).toEqual([MILESTONES.visit, MILESTONES.start]);
    expect(sent).toHaveBeenCalledWith(MILESTONES.start, { locale: 'en', source: 'manual' });
    stop?.();
  });
  it('drops background, offscreen and buffering intervals and detaches the listeners', () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get');
    const { tick, offset, stop } = observe();
    tick(0, 0, 'playing');
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    tick(7, 7000);
    visibility.mockReturnValue('visible');
    offset(-210);
    tick(9, 2000);
    offset(0);
    tick(9, 10, 'playing');
    tick(9, 100, 'waiting');
    tick(10, 5000);
    expect(sent).not.toHaveBeenCalled();
    stop?.();
    tick(12, 2000);
    expect(sent).not.toHaveBeenCalled();
  });
});
