import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { archivedReport } from '@/lib/landing/readRecipients';
import { FEATURED_LANDING_ART, RECIPIENT_SERIES } from '@/components/landing-v2/featured-art';
import { HeroArtShowcase, ROTATION_INTERVAL_MS } from '@/components/landing-v2/HeroArtShowcase';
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

const mockShowcase = jest.mocked(useLandingShowcaseTokens);
const art = landingContentEn.hero.art;
const props = { art, report: archivedReport, hallTitle: landingContentEn.hall.heading };
const LIVE: LandingShowcase = {
  status: 'ready',
  tokens: [
    { TokenId: 23, Seed: FEATURED_LANDING_ART[0].Seed, RoundNum: 0 },
    { TokenId: 42, Seed: 'feedbeef', RoundNum: 1 },
  ],
};

const next = () => fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.next' }));
const previous = () =>
  fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.previous' }));

/** The layer that currently owns the plate: the last image inside the link. */
function currentImage(): HTMLImageElement {
  const images = screen.getByTestId('hero-art-link').querySelectorAll('img');
  return images[images.length - 1] as HTMLImageElement;
}

function expectArtwork(tokenId: number, src: string) {
  const tokenLabel = `#${String(tokenId).padStart(6, '0')}`;
  const link = screen.getByTestId('hero-art-link');
  expect(link).toHaveAttribute('href', `https://app.cosmicsignature.com/detail/${tokenId}`);
  expect(link).toHaveAccessibleName(expect.stringContaining(tokenLabel));
  expect(currentImage()).toHaveAttribute('alt', expect.stringContaining(tokenLabel));
  expect(currentImage().getAttribute('src')).toContain(src);
  expect(screen.getByText(tokenLabel)).toBeInTheDocument();
}

function installMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: jest.fn((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : true,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      onchange: null,
      dispatchEvent: jest.fn(),
    })),
  });
}

/** An IntersectionObserver that reports the plate on screen. */
class VisibleObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe() {
    this.callback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

/** Preloads settle at once: jsdom never loads images. */
class LoadingImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  sizes = '';
  srcset = '';
  set src(_value: string) {
    queueMicrotask(() => this.onload?.());
  }
}

describe('<HeroArtShowcase />', () => {
  const originalNetwork = process.env.NEXT_PUBLIC_NETWORK;
  const originalObserver = global.IntersectionObserver;
  const originalImage = global.Image;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_NETWORK = 'mainnet';
    mockShowcase.mockReturnValue({ tokens: [], status: 'loading' });
  });

  afterEach(() => {
    if (originalNetwork) process.env.NEXT_PUBLIC_NETWORK = originalNetwork;
    else delete process.env.NEXT_PUBLIC_NETWORK;
    jest.useRealTimers();
    global.IntersectionObserver = originalObserver;
    global.Image = originalImage;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('loads the bundled first work lazily and reserves high priority for the film poster', () => {
    render(<HeroArtShowcase {...props} />);

    expect(screen.getByTestId('hero-art-showcase')).toBeInTheDocument();
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);
    expect(currentImage()).toHaveAttribute('loading', 'lazy');
    expect(currentImage()).not.toHaveAttribute('fetchpriority', 'high');
    expect(currentImage().srcset).toContain('signature-24-1920.webp 1920w');
    fireEvent.error(currentImage());
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);
    expect(currentImage().srcset).toBe('/images/landing/signature-24.webp 960w');
  });

  it('captions the plate with a wall label: the title, then the cycle and the month', () => {
    render(<HeroArtShowcase {...props} />);
    const caption = screen.getByTestId('hero-art-showcase').querySelector('figcaption')!;
    // An unnamed token takes the unnamed form, "Signature #000024", with the
    // number in the identifier face; the meta line does not repeat it.
    expect(caption).toHaveTextContent('common.signature.untitled(id=#000024)');
    expect(caption.textContent?.match(/#000024/g)).toHaveLength(1);
    expect(within(caption).getByText('#000024')).toHaveClass('type-mono-inline');
    expect(caption).toHaveTextContent('common.signature.cycle(n=1)');
    expect(within(caption).getByText('Aug 2026')).toHaveAttribute(
      'dateTime',
      '2026-08-11T23:38:26.000Z',
    );
    // The title opens the plate's page for the pointer; the plate is the tab stop.
    const title = caption.querySelector('a[href$="/detail/24"]')!;
    expect(title).toHaveAttribute('tabindex', '-1');
    expect(title).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: /Browse the full gallery/ })).toHaveAttribute(
      'href',
      'https://app.cosmicsignature.com/gallery',
    );
  });

  it('steps through the featured pieces and the collection without repeating a piece', () => {
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);

    next();
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
    for (const piece of RECIPIENT_SERIES.slice(2)) {
      next();
      expectArtwork(piece.TokenId, piece.imageSrc);
    }
    next();
    expectArtwork(42, '/0xfeedbeef/thumb_card.webp');
    expect(currentImage().getAttribute('srcset')).toContain('/0xfeedbeef/images/web/full.webp');
    // The featured #23 from the API is not a second slide.
    next();
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);
    previous();
    expectArtwork(42, '/0xfeedbeef/thumb_card.webp');
  });

  it('never moves by itself under reduced motion and offers no pause control there', () => {
    jest.useFakeTimers();
    installMatchMedia(true);
    global.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver;
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);

    act(() => jest.advanceTimersByTime(ROTATION_INTERVAL_MS * 4));
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);
    expect(screen.queryByRole('button', { name: /rotation/ })).not.toBeInTheDocument();
  });

  it('rotates while on screen when motion is allowed, and the pause control stops it', async () => {
    jest.useFakeTimers();
    installMatchMedia(false);
    global.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver;
    global.Image = LoadingImage as unknown as typeof Image;
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    expect(screen.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'true');

    await act(async () => {
      jest.advanceTimersByTime(ROTATION_INTERVAL_MS);
    });
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);

    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.pauseRotation' }));
    expect(screen.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'false');
    await act(async () => {
      jest.advanceTimersByTime(ROTATION_INTERVAL_MS * 3);
    });
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
    expect(
      screen.getByRole('button', { name: 'landing.artwork.resumeRotation' }),
    ).toBeInTheDocument();
  });

  it('holds still while the visitor points at or focuses the exhibit', () => {
    installMatchMedia(false);
    global.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver;
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    const showcase = screen.getByTestId('hero-art-showcase');

    fireEvent.mouseEnter(showcase);
    expect(showcase).toHaveAttribute('data-rotating', 'false');
    fireEvent.mouseLeave(showcase);
    expect(showcase).toHaveAttribute('data-rotating', 'true');
    fireEvent.focus(screen.getByTestId('hero-art-link'));
    expect(showcase).toHaveAttribute('data-rotating', 'false');
  });

  it('falls back through the published files and ends in the designed unavailable plate', () => {
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    previous();

    fireEvent.error(currentImage());
    expectArtwork(42, '/0xfeedbeef/images/web/full.webp');
    fireEvent.error(currentImage());
    expectArtwork(42, '/cosmicsignature/0xfeedbeef.png');
    fireEvent.error(currentImage());
    // The terminal state says the art is unavailable, never that it is still coming.
    expect(screen.getByText('landing.artwork.unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('hero-art-link')).toHaveAttribute(
      'href',
      'https://app.cosmicsignature.com/detail/42',
    );
    previous();
    expectArtwork(67, RECIPIENT_SERIES[4].imageSrc);
  });

  it('announces a piece only when the visitor moves to it', () => {
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    const region = screen
      .getByTestId('hero-art-showcase')
      .querySelector('[aria-live="polite"]') as HTMLElement;
    expect(region).toBeEmptyDOMElement();
    next();
    expect(region).toHaveTextContent('common.signature.untitled(id=#000057)');
    expect(region).toHaveTextContent('14.5297 ETH');
  });

  it('steps through art and recipients by keyboard without interfering with browser shortcuts', () => {
    render(<HeroArtShowcase {...props} />);
    const link = screen.getByTestId('hero-art-link');
    fireEvent.keyDown(link, { key: 'ArrowRight' });
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
    expect(screen.getByTestId('featured-recipient')).toHaveTextContent('0x1Ec1');
    fireEvent.keyDown(link, { key: 'ArrowLeft', altKey: true });
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
    fireEvent.keyDown(link, { key: 'ArrowLeft' });
    expectArtwork(24, RECIPIENT_SERIES[0].imageSrc);
  });

  it('lets a visitor jump to a specific work and see the original recipient, even on a preview network', () => {
    process.env.NEXT_PUBLIC_NETWORK = 'local';
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.showPiece(id=#000023)' }));
    expectArtwork(23, FEATURED_LANDING_ART[0].imageSrc);
    expect(screen.getByTestId('featured-recipient')).toHaveTextContent('25,000 CST');
    expect(screen.getByTestId('featured-recipient')).toHaveTextContent('0x7406');
    previous();
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
  });

  it('titles a named Signature by its name', () => {
    mockShowcase.mockReturnValue({
      status: 'ready',
      tokens: [{ TokenId: 42, Seed: 'feedbeef', RoundNum: 1, TokenName: ' Orbit Song ' }],
    });
    render(<HeroArtShowcase {...props} />);
    const region = screen
      .getByTestId('hero-art-showcase')
      .querySelector('[aria-live="polite"]') as HTMLElement;
    previous();
    const caption = screen.getByTestId('hero-art-showcase').querySelector('figcaption')!;
    expect(caption.querySelector('a')).toHaveTextContent(/^Orbit Song$/);
    // A name takes the title, so the number moves to the meta line.
    expect(within(caption).getByText('#000042')).toHaveClass('type-mono');
    expect(region).toHaveTextContent('Orbit Song #000042');
  });

  it('offers the rotation controls only where JavaScript runs', () => {
    render(<HeroArtShowcase {...props} />);
    const controls = screen.getByRole('button', { name: 'landing.artwork.next' }).parentElement!;
    // Landing.module.css hides this class under @media (scripting: none).
    expect(controls).toHaveClass('scriptedControl');
    expect(screen.getByRole('link', { name: /Browse the full gallery/ })).not.toHaveClass(
      'scriptedControl',
    );
  });

  it('contains no banned lexicon terms in the rendered DOM', () => {
    const { container } = render(<HeroArtShowcase {...props} />);
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/\bbid(?:ding|der|s)?\b/i);
    expect(text).not.toMatch(/\bmint(?:ing|ed|s)?\b/i);
    expect(text).not.toMatch(/\bprize(?:s|d)?\b/i);
  });
});
