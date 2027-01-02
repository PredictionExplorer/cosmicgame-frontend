import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { mediaFailoverUrl } from '@/utils/urls';
import { jumpToSection } from '@/lib/jumpToSection';
import { Expressions } from '@/components/landing-v2/Expressions';
import { TheArt } from '@/components/landing-v2/TheArt';
import { FEATURED_LANDING_ART } from '@/components/landing-v2/featured-art';
import {
  useLandingShowcaseTokens,
  type LandingShowcase,
} from '@/components/landing-v2/useLandingShowcaseTokens';

// CSS module class names as written, so a test can see which class an element carries.
jest.mock(
  '@/components/landing-v2/Landing.module.css',
  () => new Proxy({}, { get: (_target, key) => (key === '__esModule' ? false : key) }),
);

jest.mock('@/components/landing-v2/useLandingShowcaseTokens', () => ({
  ...jest.requireActual('@/components/landing-v2/useLandingShowcaseTokens'),
  useLandingShowcaseTokens: jest.fn(),
}));

jest.mock('@/utils/urls', () => ({
  ...jest.requireActual('@/utils/urls'),
  mediaFailoverUrl: jest.fn(() => null),
}));

const mockShowcase = jest.mocked(useLandingShowcaseTokens);
const art = landingContentEn.art;
const UNAVAILABLE = 'landing.artwork.unavailable';

function installMatchMedia({ reducedMotion, wide }: { reducedMotion: boolean; wide: boolean }) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : wide,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      onchange: null,
      dispatchEvent: jest.fn(),
    })),
  });
}

/** Observers the test moves on and off screen; they start off screen. */
const observers = new Set<ScrollObserver>();

class ScrollObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe() {
    observers.add(this);
  }
  unobserve() {}
  disconnect() {
    observers.delete(this);
  }
  takeRecords() {
    return [];
  }
  report(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

/** Scrolls the plate into (or out of) the observers' view. */
function scrollPlate(isIntersecting: boolean) {
  act(() => {
    for (const observer of observers) observer.report(isIntersecting);
  });
}

describe('<TheArt />', () => {
  const originalMatchMedia = window.matchMedia;
  const originalObserver = global.IntersectionObserver;
  const play = jest.fn(() => Promise.resolve());
  const pause = jest.fn();

  beforeAll(() => {
    Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, value: play });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
      configurable: true,
      value: pause,
    });
  });

  beforeEach(() => {
    mockShowcase.mockReturnValue({ tokens: [], status: 'loading' });
    global.IntersectionObserver = ScrollObserver as unknown as typeof IntersectionObserver;
  });

  afterEach(() => {
    jest.clearAllMocks();
    observers.clear();
    global.IntersectionObserver = originalObserver;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('shows a verified Signature on its plate, captioned with its number, cycle and seed', () => {
    render(<TheArt art={art} />);

    expect(
      screen.getByAltText(art.showcase.artworkAlt.replace('{tokenLabel}', '#000023')),
    ).toHaveAttribute('src', expect.stringContaining(FEATURED_LANDING_ART[0].imageSrc));
    expect(screen.getByRole('link', { name: 'View Cosmic Signature #000023' })).toHaveAttribute(
      'href',
      'https://app.cosmicsignature.com/detail/23',
    );
    const caption = screen.getByRole('figure').querySelector('figcaption')!;
    // The unnamed form, "Signature #000023", titles the label.
    expect(caption).toHaveTextContent('common.signature.untitled(id=#000023)');
    expect(caption.textContent?.match(/#000023/g)).toHaveLength(1);
    expect(caption).toHaveTextContent('common.signature.cycle(n=0)');
    expect(caption).toHaveTextContent('Jun 2026');
    expect(caption).toHaveTextContent('Seed17d61f…⁠ffcc');
  });

  it('never waits on the collection for its artwork', () => {
    // Regression: the section used to prefer a live token and sat on
    // "Loading the collection" when that token's image was missing.
    mockShowcase.mockReturnValue({ tokens: [], status: 'failed' });
    render(<TheArt art={art} />);
    expect(screen.queryByText(UNAVAILABLE)).not.toBeInTheDocument();
    expect(screen.getByTestId('art-frame')).toBeInTheDocument();
  });

  it('says the artwork is unavailable when every file fails, never that it is coming', () => {
    render(<TheArt art={art} />);
    fireEvent.error(screen.getByRole('figure').querySelector('img')!);
    fireEvent.error(screen.getByRole('figure').querySelector('img')!);
    expect(screen.getByText(UNAVAILABLE)).toBeInTheDocument();
  });

  it('lists the seven pipeline stages as numbered steps', () => {
    render(<TheArt art={art} />);
    const stages = screen.getAllByRole('heading', { level: 3 });
    expect(stages.map((stage) => stage.textContent)).toEqual(art.stages.map((s) => s.title));
    expect(screen.getAllByText(`${art.stageLabel}`, { exact: false })).toHaveLength(7);
  });

  it('shows the collection figures without repeating the stages', () => {
    mockShowcase.mockReturnValue({
      status: 'ready',
      tokens: [
        { TokenId: 47, Seed: 'aa' },
        { TokenId: 46, Seed: 'bb' },
      ],
    } satisfies LandingShowcase);
    render(<TheArt art={art} />);

    const figures = within(screen.getByText('Imprinted so far').closest('dl')!);
    expect(figures.getByText('Imprinted so far').nextSibling).toHaveTextContent('48');
    expect(figures.getByText('Native resolution').nextSibling).toHaveTextContent('3456 × 2234');
    expect(figures.getByText('License').nextSibling).toHaveTextContent('CC0 1.0');
    // Wavelength bins, physics steps and candidate orbits are in the stage copy already.
    expect(figures.queryByText(/Wavelength bins/)).not.toBeInTheDocument();
  });

  it('shows an unknown count, never zero, when the collection cannot be read', () => {
    mockShowcase.mockReturnValue({ tokens: [], status: 'failed' });
    render(<TheArt art={art} />);
    const value = screen.getByText('Imprinted so far').nextSibling as HTMLElement;
    expect(value).toHaveTextContent('—');
    expect(value).toHaveTextContent('common.status.unavailable');
    expect(value).not.toHaveTextContent('0');
  });

  it('names the loading count with text a screen reader announces', () => {
    render(<TheArt art={art} />);
    const value = screen.getByText('Imprinted so far').nextSibling as HTMLElement;
    // A role-less span cannot carry an aria-label; the name is a text node.
    expect(within(value).getByText('common.status.loading')).toHaveClass('sr-only');
    expect(value.querySelector('[aria-label]')).toBeNull();
  });

  it('keeps the finished still at rest and never requests the animation by itself', () => {
    // V165: the animation opens on a nearly empty black frame, so it never
    // replaces the still unasked, on any screen, with motion allowed or not.
    installMatchMedia({ reducedMotion: false, wide: true });
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[src$=".mp4"]')).toBeNull();
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByText(art.playbackHint)).toHaveClass('scriptedControl');
    expect(screen.getByRole('button', { name: 'landing.artwork.playAnimation' })).toBeVisible();
  });

  it('plays the animation once on request, with its progress, then returns to the still', () => {
    installMatchMedia({ reducedMotion: true, wide: false });
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);

    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.playAnimation' }));
    const video = container.querySelector('video')!;
    expect(video).toHaveAttribute(
      'src',
      expect.stringContaining(`0x${FEATURED_LANDING_ART[0].Seed}.mp4`),
    );
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute('playsinline');
    expect(video).not.toHaveAttribute('loop');
    expect(video).toHaveAttribute('aria-hidden', 'true');
    expect(play).toHaveBeenCalledTimes(1);
    // Until the first frame plays, the still shows and the control is busy.
    expect(video).not.toHaveClass('animationVisible');
    expect(screen.getByRole('button', { name: 'landing.artwork.pauseAnimation' })).toHaveAttribute(
      'aria-busy',
      'true',
    );

    fireEvent.playing(video);
    expect(video).toHaveClass('animationVisible');
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 8.4 });
    fireEvent.timeUpdate(video);
    expect(container.querySelector('figcaption')).toHaveTextContent('0:08 / 0:30');
    expect(screen.getByRole('slider')).toHaveValue('8.4');

    fireEvent.ended(video);
    expect(video).not.toHaveClass('animationVisible');
    expect(screen.getByRole('slider')).toHaveValue('30');
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.replayAnimation' }));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('lets a visitor seek before playback and holds the selected frame', () => {
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    const slider = screen.getByRole('slider', { name: 'landing.artwork.seek' });
    expect(container.querySelector('video')).toBeNull();
    fireEvent.change(slider, { target: { value: '12.5' } });
    const video = container.querySelector('video')!;
    Object.defineProperty(video, 'duration', { configurable: true, value: 30 });
    fireEvent.loadedMetadata(video);
    fireEvent.seeked(video);
    expect(video.currentTime).toBe(12.5);
    expect(play).not.toHaveBeenCalled();
    expect(video).toHaveClass('animationVisible');
    expect(slider).toHaveAttribute('aria-valuetext', '0:12 / 0:30');
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.resumeAnimation' }));
    expect(play).toHaveBeenCalledTimes(1);
    expect(video.currentTime).toBe(12.5);
  });

  it('holds the frame on pause and resumes where it stopped', () => {
    installMatchMedia({ reducedMotion: false, wide: true });
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.playAnimation' }));
    const video = container.querySelector('video')!;
    fireEvent.playing(video);

    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.pauseAnimation' }));
    expect(pause).toHaveBeenCalled();
    expect(video).toHaveClass('animationVisible');
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.resumeAnimation' }));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('pauses while the plate is off screen and picks up again on the way back', () => {
    installMatchMedia({ reducedMotion: false, wide: true });
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.playAnimation' }));
    fireEvent.playing(container.querySelector('video')!);

    scrollPlate(false);
    expect(pause).toHaveBeenCalled();
    scrollPlate(true);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('tries the other media server for the same work and preserves the requested time', () => {
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '6.5' } });
    const video = container.querySelector('video')!;
    const mirror = 'https://mirror.test' + new URL(video.src).pathname;
    jest.mocked(mediaFailoverUrl).mockReturnValueOnce(mirror);
    fireEvent.error(video);
    const next = container.querySelector('video')!;
    expect(next.src).toBe(mirror);
    fireEvent.loadedMetadata(next);
    fireEvent.seeked(next);
    expect(next.currentTime).toBe(6.5);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.resumeAnimation' }));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('falls back to the still with an accessible retry when the animation cannot load', () => {
    installMatchMedia({ reducedMotion: false, wide: true });
    const { container } = render(<TheArt art={art} />);
    scrollPlate(true);
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.playAnimation' }));
    fireEvent.error(container.querySelector('video')!);
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('landing.artwork.animationUnavailable');
    expect(screen.getByTestId('art-frame')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.playAnimation' }));
    expect(play).toHaveBeenCalledTimes(2);
    expect(container.querySelector('video')).toBeInTheDocument();
    expect(screen.getByRole('slider')).toHaveValue('0');
  });

  it('offers the play control only where JavaScript runs', () => {
    render(<TheArt art={art} />);
    // Landing.module.css hides this class under @media (scripting: none).
    expect(
      screen.getByRole('button', { name: 'landing.artwork.playAnimation' }).parentElement,
    ).toHaveClass('scriptedControl');
  });

  it('takes the art link to the process and keeps a side-by-side comparison below it', () => {
    const { container } = render(
      <TheArt art={art}>
        <Expressions />
      </TheArt>,
    );
    const chapter = container.querySelector<HTMLElement>('#art')!;
    const firstHeading = within(chapter).getByRole('heading', {
      name: art.heading,
    });
    chapter.scrollIntoView = jest.fn();
    const originalUrl = location.href;
    try {
      expect(jumpToSection('art')).toBe(true);
      expect(firstHeading).toHaveFocus();
      expect(location.hash).toBe('#art');
      expect(chapter.querySelector('#expressions')).toContainElement(
        within(chapter).getByRole('heading', { name: 'landing.expressions.artTitle' }),
      );
      expect(within(chapter).getByRole('link', { name: 'landing.artwork.guide' })).toHaveAttribute(
        'href',
        '/learn/three-body-nft-art',
      );
      expect(within(chapter).getByRole('figure')).toBeInTheDocument();
    } finally {
      history.replaceState(history.state, '', originalUrl);
    }
  });

  it('has an id="art" anchor and names the section by its heading', () => {
    const { container } = render(<TheArt art={art} />);
    const section = container.querySelector('#art')!;
    expect(section).toHaveAttribute('aria-labelledby', 'landing-art-heading');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(art.heading);
  });
});
