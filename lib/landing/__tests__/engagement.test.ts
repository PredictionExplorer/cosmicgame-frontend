import { track } from '@vercel/analytics';

import { APP_ORIGIN } from '@/lib/hostRouting';
import { beforeAnalytics } from '@/lib/analyticsPrivacy';

import { milestone, observeLanding } from '../engagement';
import {
  advance,
  MILESTONES,
  VISIT_STORAGE_KEY,
  VISIT_TTL_MS,
  type Milestone,
  type Signal,
} from '../milestones';

const send = jest.mocked(track);
const names = () => send.mock.calls.map(([name]) => name);
const run = (...signals: Signal[]) => {
  const seen = new Set<Milestone>();
  return signals.flatMap((action) => advance(seen, action));
};

describe('landing milestones', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    send.mockReset();
    window.history.replaceState(null, '', '/');
    window.sessionStorage.clear();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    Reflect.deleteProperty(navigator, 'doNotTrack');
    Reflect.deleteProperty(navigator, 'globalPrivacyControl');
  });
  it('requires the ordered steps even when the same visit tried the artwork or read earlier', () => {
    expect(run('open', 'deep')).toEqual([]);
    expect(run('visit', 'art', 'open', 'deep', 'start', 'watched', 'open', 'deep')).toEqual([
      'visit',
      'art',
      'open',
      'artOpen',
      'deep',
      'artDeep',
      'start',
      'watched',
    ]);
    expect(run('visit', 'open', 'deep', 'art', 'watched', 'art', 'deep', 'open', 'deep')).toEqual([
      'visit',
      'open',
      'deep',
      'art',
      'watched',
      'filmArt',
      'artOpen',
      'filmArtOpen',
      'artDeep',
      'filmArtDeep',
    ]);
    expect(run('visit', 'start', 'skip', 'art', 'open', 'deep')).not.toContain('filmArtDeep');
    expect(run('watched', 'art', 'deep')).not.toContain('filmArtDeep');
  });
  it('emits each milestone at most once and encodes no user-derived values', () => {
    window.history.replaceState(null, '', '/zh-TW?address=SECRET&ref=USER#anything');
    for (let n = 0; n < 3; n++) {
      for (const key of [
        'visit',
        'start',
        'watched',
        'almost',
        'art',
        'process',
        'open',
        'deep',
      ] as const)
        milestone(key, key === 'art' ? 'ink' : undefined);
    }
    expect(names()).toEqual([
      'CS Landing visit',
      'CS Film started',
      'CS Film watched',
      'CS Film 90 percent',
      'CS NFT interaction',
      'CS Film to NFT',
      'CS How it is made',
      'CS Study opened',
      'CS NFT to study',
      'CS Film to NFT to study',
      'CS Deep study',
      'CS NFT to deep study',
      'CS Film to NFT to deep study',
    ]);
    expect(send).toHaveBeenCalledWith(MILESTONES.art, { locale: 'zh-TW', source: 'ink' });
    const saved = sessionStorage.getItem(VISIT_STORAGE_KEY)!;
    expect(Object.keys(JSON.parse(saved)).sort()).toEqual(['at', 'seen']);
    expect(JSON.stringify([send.mock.calls, saved])).not.toMatch(
      /SECRET|USER|address|anything|wallet/,
    );
    expect(new Set(names()).size).toBe(names().length);
  });
  it('only attributes a guide to a visit that began on the homepage, within the inactivity window', () => {
    expect(milestone('open', 'guide')).toBe(false);
    expect(sessionStorage.getItem(VISIT_STORAGE_KEY)).toBeNull();
    milestone('visit');
    milestone('watched');
    jest.advanceTimersByTime(VISIT_TTL_MS - 1);
    milestone('art', 'work');
    expect(names()).toContain(MILESTONES.filmArt);
    jest.advanceTimersByTime(VISIT_TTL_MS);
    expect(milestone('open', 'art-guide')).toBe(false);
    milestone('visit');
    milestone('art', 'detail');
    expect(names().filter((x) => x === MILESTONES.visit)).toHaveLength(2);
    expect(names().filter((x) => x === MILESTONES.filmArt)).toHaveLength(1);
  });
  it('ignores a hidden or prerendered document and uses only genuine NFT record links', () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const stop = observeLanding();
    jest.advanceTimersByTime(40);
    expect(send).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    document.body.innerHTML = '<a><span>Record</span></a>';
    const a = document.querySelector('a')!;
    const press = () => {
      const e = new MouseEvent('click', { bubbles: true, cancelable: true });
      a.firstElementChild!.dispatchEvent(e);
    };
    const noNav = (ev: Event) => ev.preventDefault();
    window.addEventListener('click', noNav);
    try {
      for (const url of [
        'https://invalid.example/detail/57',
        APP_ORIGIN + '/user/123',
        APP_ORIGIN + '/gallery',
      ]) {
        a.href = url;
        press();
      }
      expect(names()).toEqual([MILESTONES.visit]);
      a.href = APP_ORIGIN + '/ja/detail/57?ink=image&address=SECRET';
      a.addEventListener('click', noNav, { once: true });
      press();
      expect(names()).toEqual([MILESTONES.visit]);
      press();
      press();
      expect(names()).toEqual([MILESTONES.visit, MILESTONES.art]);
      expect(JSON.stringify(send.mock.calls)).not.toMatch(/SECRET|57/);
    } finally {
      stop?.();
      window.removeEventListener('click', noNav);
      document.body.replaceChildren();
    }
  });
  it.each([
    ['doNotTrack', '1'],
    ['globalPrivacyControl', true],
  ] as const)('does not measure or write to the tab with %s', (key, value) => {
    Object.defineProperty(navigator, key, { configurable: true, value });
    expect(observeLanding()).toBeUndefined();
    expect(milestone('art', 'work')).toBe(false);
    expect(beforeAnalytics({ type: 'event', url: location.href })).toBeNull();
    expect(sessionStorage.getItem(VISIT_STORAGE_KEY)).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });
  it('strips identity and fragment fields before the provider sees the event URL', () => {
    const url =
      'https://cosmicsignature.com/zh/learn/a?utm_source=test&add%72ess=SECRET&wallet=a&WALLET=b#tag';
    expect(beforeAnalytics({ type: 'event', url })?.url).toBe(
      'https://cosmicsignature.com/zh/learn/a',
    );
    expect(beforeAnalytics({ type: 'pageview', url })?.url).toBe(
      'https://cosmicsignature.com/zh/learn/a?utm_source=test',
    );
    expect(beforeAnalytics({ type: 'event', url: 'https://[' })).toBeNull();
  });
  it('does not trust invalid or stale tab data or interrupt the UI when the provider throws', () => {
    for (const value of [
      '{',
      'null',
      JSON.stringify({ at: Date.now(), seen: ['unknown'] }),
      JSON.stringify({ at: Date.now() + 1, seen: ['visit'] }),
    ]) {
      sessionStorage.setItem(VISIT_STORAGE_KEY, value);
      expect(milestone('open', 'guide')).toBe(false);
    }
    send.mockImplementation(() => {
      throw Error('blocked');
    });
    expect(() => milestone('art', 'detail')).not.toThrow();
  });
  it('separates a verification visit from the audience, even after following a clean reading link', () => {
    milestone('visit');
    send.mockClear();
    history.replaceState(null, '', '/?cs_check=1');
    milestone('visit');
    milestone('watched');
    milestone('art', 'work');
    history.replaceState(null, '', '/learn/three-body-nft-art');
    milestone('open', 'art-guide');
    milestone('deep', 'art-guide');
    expect(names().every((name) => name === 'QA Landing')).toBe(true);
    expect(send).toHaveBeenCalledWith('QA Landing', {
      locale: 'en',
      source: 'art-guide',
      step: 'filmArtDeep',
    });
    jest.advanceTimersByTime(VISIT_TTL_MS);
    history.replaceState(null, '', '/');
    milestone('visit');
    expect(names().at(-1)).toBe(MILESTONES.visit);
  });

  it('continues in memory when storage is blocked', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error('quota');
    });
    milestone('visit');
    milestone('watched');
    milestone('art', 'work');
    milestone('open', 'white-paper');
    milestone('deep', 'white-paper');
    expect(names()).toContain(MILESTONES.filmArtDeep);
    expect(names().filter((x) => x === MILESTONES.visit)).toHaveLength(1);
  });
});
