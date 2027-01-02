import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { archivedReport } from '@/lib/landing/readRecipients';
import { FEATURED_LANDING_ART, RECIPIENT_SERIES } from '@/components/landing-v2/featured-art';
import { HeroArtShowcase, ROTATION_INTERVAL_MS } from '@/components/landing-v2/HeroArtShowcase';
import { ExhibitSelection } from '@/components/landing-v2/ExhibitSelection';
import { OrbitOutcome } from '@/components/landing-v2/OrbitOutcome';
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

function expectArtwork(tokenId: number, src: string, query = '') {
  const tokenLabel = `#${String(tokenId).padStart(6, '0')}`;
  const link = screen.getByTestId('hero-art-link');
  expect(link).toHaveAttribute('href', `https://app.cosmicsignature.com/detail/${tokenId}${query}`);
  expect(link).toHaveAccessibleName(expect.stringContaining(tokenLabel));
  expect(currentImage()).toHaveAttribute('alt', expect.stringContaining(tokenLabel));
  expect(currentImage().getAttribute('src')).toContain(src);
  expect(screen.getByText(tokenLabel)).toBeInTheDocument();
}

function expectGravity(id: number) {
  expectArtwork(
    id,
    `/images/landing/signature-${id}-gravity.webp`,
    id === 23 ? '?gravity=syzygy' : '?gravity=slingshot',
  );
}

function chooseLight() {
  fireEvent.click(screen.getByRole('button', { name: 'landing.expressions.light' }));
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
    expectGravity(23);
    expect(currentImage()).toHaveAttribute('loading', 'lazy');
    expect(currentImage()).not.toHaveAttribute('fetchpriority', 'high');
    expect(currentImage().srcset).toContain('signature-23-gravity-1728.webp 1728w');
    fireEvent.error(currentImage());
    expectGravity(23);
    expect(currentImage().srcset).toBe('/images/landing/signature-23-gravity.webp 864w');
  });

  it('captions the plate with a wall label: the title, then the cycle and the month', () => {
    render(<HeroArtShowcase {...props} />);
    const caption = screen.getByTestId('hero-art-showcase').querySelector('figcaption')!;
    // An unnamed token takes the unnamed form, "Signature #000023", with the
    // number in the identifier face; the meta line does not repeat it.
    expect(caption).toHaveTextContent('common.signature.untitled(id=#000023)');
    expect(caption.textContent?.match(/#000023/g)).toHaveLength(1);
    expect(within(caption).getByText('#000023')).toHaveClass('type-mono-inline');
    expect(caption).toHaveTextContent('common.signature.cycle(n=0)');
    expect(within(caption).getByText('Jun 2026')).toHaveAttribute(
      'dateTime',
      '2026-06-15T07:00:02.000Z',
    );
    // The title opens the plate's page for the pointer; the plate is the tab stop.
    const title = caption.querySelector('a[href$="/detail/23?gravity=syzygy"]')!;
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
    chooseLight();
    expectArtwork(23, RECIPIENT_SERIES[0].imageSrc);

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
    expectArtwork(23, RECIPIENT_SERIES[0].imageSrc);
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
    expectGravity(23);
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
    expectGravity(57);

    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.pauseRotation' }));
    expect(screen.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'false');
    await act(async () => {
      jest.advanceTimersByTime(ROTATION_INTERVAL_MS * 3);
    });
    expectGravity(57);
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
    chooseLight();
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

  it('replaces a slow unpainted transition with the matching bundled preview', () => {
    jest.useFakeTimers();
    installMatchMedia(false);
    global.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver;
    render(<HeroArtShowcase {...props} />);
    next();
    act(() => jest.advanceTimersByTime(400));
    const plate = screen.getByTestId('hero-art-link');
    expect(plate.querySelector('img[src*="signature-23"]')).toBeNull();
    const preview = plate.querySelector('img[alt=""]')!;
    expect(preview).toHaveAttribute('srcset', '/images/landing/signature-57-gravity.webp 864w');
    expect(currentImage().srcset).toContain('gravity_slingshot_preview.webp 1728w');
    fireEvent.load(currentImage());
    expect(preview).not.toBeInTheDocument();
    expectGravity(57);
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
    expectGravity(57);
    expect(screen.getByTestId('featured-recipient')).toHaveTextContent('0x1Ec1');
    fireEvent.keyDown(link, { key: 'ArrowLeft', altKey: true });
    expectGravity(57);
    fireEvent.keyDown(link, { key: 'ArrowLeft' });
    expectGravity(23);
  });

  it('retains the token, seed and original recipient through view changes and stops rotating', () => {
    jest.useFakeTimers();
    installMatchMedia(false);
    global.IntersectionObserver = VisibleObserver as unknown as typeof IntersectionObserver;
    render(<HeroArtShowcase {...props} />);
    const spot = screen.getByTestId('featured-recipient');
    const record = spot.innerHTML;
    expectGravity(23);
    fireEvent.click(screen.getByRole('button', { name: 'landing.expressions.ink' }));
    expectArtwork(23, 'signature-23-ink.webp', '?ink=image');
    expect(currentImage().srcset).toContain('signature-23-ink-3456.webp 3456w');
    expect(spot.innerHTML).toBe(record);
    expect(screen.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'false');
    expect(screen.getByRole('button', { name: 'landing.artwork.resumeRotation' })).toBeVisible();
    chooseLight();
    expectArtwork(23, RECIPIENT_SERIES[0].imageSrc);
    expect(spot.innerHTML).toBe(record);
    next();
    expectArtwork(57, RECIPIENT_SERIES[1].imageSrc);
    expect(spot).toHaveTextContent('0x1Ec1');
  });

  it('lets a visitor jump to a curated work on a preview network and keep the selected view', async () => {
    process.env.NEXT_PUBLIC_NETWORK = 'local';
    mockShowcase.mockReturnValue(LIVE);
    render(<HeroArtShowcase {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'landing.artwork.enlarge' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'landing.expressions.ink' }));
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'landing.artwork.showPiece(id=#000024)' }),
    );
    expect(within(dialog).getByRole('link')).toHaveAttribute(
      'href',
      'https://app.cosmicsignature.com/detail/24?ink=image',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'common.actions.close' }));
    expectArtwork(24, 'signature-24-ink.webp', '?ink=image');
    expect(screen.getByTestId('featured-recipient')).toHaveTextContent('30.9378 ETH');
    previous();
    expectArtwork(57, 'signature-57-ink.webp', '?ink=image');
  });

  it('reads a live outcome only on request and discards a late response after switching art', async () => {
    const originalFetch = global.fetch;
    let finish!: (value: Response) => void;
    const request = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    const fetcher = jest.fn((_url: RequestInfo | URL, _options?: RequestInit) => request);
    global.fetch = fetcher;
    try {
      mockShowcase.mockReturnValue(LIVE);
      const { container } = render(
        <ExhibitSelection>
          <HeroArtShowcase {...props} />
          <OrbitOutcome />
        </ExhibitSelection>,
      );
      const question = () => container.querySelector('summary')!;
      const answer = () => container.querySelector('details [aria-live]')!;
      expect(answer()).toHaveTextContent('8,000,000');
      previous();
      expect(fetcher).not.toHaveBeenCalled();
      fireEvent.click(question());
      await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
      expect(answer()).toHaveTextContent('landing.artwork.checking');
      const [url, options] = fetcher.mock.calls[0]!;
      expect(url).toMatch(/\/metadata\/42$/);
      next();
      expect(options?.signal?.aborted).toBe(true);
      expect(container.querySelector('details')).not.toHaveAttribute('open');
      await act(async () => {
        finish({
          ok: true,
          json: async () => ({
            properties: {
              token_id: 42,
              seed: '0xfeedbeef',
              simulation: {
                fate: { outcome: 'ejection', horizon_steps: 8_000_000, ejection_step: 1_500_000 },
              },
            },
          }),
        } as Response);
        await request;
      });
      expect(answer()).toHaveTextContent('8,000,000');
      next();
      expect(answer()).toHaveTextContent('1,760,000');
      expect(container.querySelector('details a')).toHaveAttribute(
        'href',
        'https://app.cosmicsignature.com/detail/57',
      );
      expect(fetcher).toHaveBeenCalledTimes(1);
    } finally {
      global.fetch = originalFetch;
    }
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
