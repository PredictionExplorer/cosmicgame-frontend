import { track } from '@vercel/analytics';

import { milestone } from '@/lib/landing/engagement';
import { MILESTONES } from '@/lib/landing/milestones';

import { observeStudy } from '../study';

const sent = jest.mocked(track);
const names = () => sent.mock.calls.map(([name]) => name);
const activity = () => window.dispatchEvent(new Event('scroll'));
const pass = (ms: number) => jest.advanceTimersByTime(ms);

describe('active study', () => {
  let article: HTMLElement;
  let top: number;
  beforeEach(() => {
    sessionStorage.clear();
    jest.useFakeTimers();
    sent.mockClear();
    jest.spyOn(document, 'hasFocus').mockReturnValue(true);
    article = document.createElement('article');
    document.body.append(article);
    top = 0;
    jest
      .spyOn(article, 'getBoundingClientRect')
      .mockImplementation(() => ({ top, bottom: top + 3000, height: 3000 }) as DOMRect);
  });
  afterEach(() => {
    article.remove();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('needs both 60 active seconds and the article midpoint', () => {
    milestone('visit');
    milestone('watched');
    milestone('art', 'light');
    const stop = observeStudy(article, 'art-guide');
    expect(names().at(-1)).toBe(MILESTONES.filmArtOpen);
    pass(25000);
    activity();
    pass(25000);
    activity();
    pass(11000);
    expect(names()).not.toContain(MILESTONES.deep);
    top = -1400;
    activity();
    pass(1000);
    expect(names().slice(-3)).toEqual([
      MILESTONES.deep,
      MILESTONES.artDeep,
      MILESTONES.filmArtDeep,
    ]);
    expect(sent).toHaveBeenCalledWith(MILESTONES.filmArtDeep, {
      locale: 'en',
      source: 'art-guide',
    });
    activity();
    pass(65000);
    stop?.();
    expect(names().filter((x) => x === MILESTONES.deep)).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  });
  it('counts no time in a background tab, at the footer or while idle', () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    milestone('visit');
    top = -1500;
    const stop = observeStudy(article, 'white-paper');
    pass(90000);
    expect(names()).toEqual([MILESTONES.visit, MILESTONES.open]);
    expect(jest.getTimerCount()).toBe(0);
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    activity();
    pass(90000);
    visibility.mockReturnValue('visible');
    top = -3300;
    document.dispatchEvent(new Event('visibilitychange'));
    pass(20000);
    top = -1500;
    activity();
    pass(21000);
    activity();
    pass(8000);
    expect(names()).not.toContain(MILESTONES.deep);
    pass(3000);
    expect(names().at(-1)).toBe(MILESTONES.deep);
    expect(names()).not.toContain(MILESTONES.filmArtDeep);
    stop?.();
  });
  it('does not transfer elapsed time across articles or count a direct visit as landing traffic', () => {
    let stop = observeStudy(article, 'guide');
    pass(20000);
    activity();
    pass(20000);
    stop?.();
    expect(sent).not.toHaveBeenCalled();
    milestone('visit');
    top = -1300;
    for (const name of ['guide', 'art-guide'] as const) {
      stop = observeStudy(article, name);
      pass(21000);
      activity();
      pass(17000);
      stop?.();
    }
    expect(names()).toEqual([MILESTONES.visit, MILESTONES.open]);
    expect(jest.getTimerCount()).toBe(0);
  });
  it('waits for a foreground document and excludes unfocused time', () => {
    milestone('visit');
    const focus = jest.mocked(document.hasFocus).mockReturnValue(false);
    const stop = observeStudy(article, 'guide');
    pass(63000);
    expect(names()).toEqual([MILESTONES.visit]);
    focus.mockReturnValue(true);
    window.dispatchEvent(new Event('focus'));
    top = -1200;
    pass(3000);
    window.dispatchEvent(new Event('blur'));
    pass(90000);
    expect(names()).toEqual([MILESTONES.visit, MILESTONES.open]);
    stop?.();
  });
});
