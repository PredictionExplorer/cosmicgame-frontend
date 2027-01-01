import { render, screen } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { archivedReport } from '@/lib/landing/readRecipients';
import { Hero } from '@/components/landing-v2/Hero';

jest.mock('../useLandingShowcaseTokens', () => ({
  ...jest.requireActual('../useLandingShowcaseTokens'),
  useLandingShowcaseTokens: () => ({ tokens: [], status: 'loading' }),
}));

const hero = landingContentEn.hero;
const props = { hero, report: archivedReport, hallTitle: landingContentEn.hall.heading };

describe('<Hero />', () => {
  it('renders the lexicon-safe headline', () => {
    render(<Hero {...props} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(hero.headlineLead);
    expect(heading).toHaveTextContent(hero.headlineAccent);
  });

  it('explains the gesture, who can finalize first, and the assets involved', () => {
    render(<Hero {...props} />);
    expect(screen.getByText(hero.subhead)).toBeInTheDocument();
    expect(hero.subhead).toMatch(/ETH or CST gesture adds time/);
    expect(hero.subhead).toMatch(/Last Signer can finalize the cycle first/);
    expect(hero.subhead).toMatch(/ETH, CST and unique art NFTs/);
  });

  it('opens the app home as its primary action in the same tab', () => {
    render(<Hero {...props} />);
    const primaryCta = screen.getByRole('link', { name: 'nav.cta.openApp' });
    expect(primaryCta).toHaveAttribute('href', 'https://app.cosmicsignature.com');
    expect(primaryCta).not.toHaveAttribute('target');
    expect(primaryCta.className).toMatch(/bg-signature-gradient/);
    expect(primaryCta).toHaveClass('h-14');
  });

  it('offers a quiet second action to the cycle explainer', () => {
    render(<Hero {...props} />);
    const secondaryCta = screen.getByRole('link', { name: 'How a cycle works' });
    expect(secondaryCta).toHaveAttribute('href', '#cycle');
    expect(secondaryCta.className).not.toMatch(/bg-signature-gradient/);
  });

  it('reads headline, lede and actions before the exhibit and its controls', () => {
    const { container } = render(<Hero {...props} />);
    const inOrder = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByText(hero.subhead),
      screen.getByRole('link', { name: 'nav.cta.openApp' }),
      screen.getByRole('link', { name: hero.secondaryCta.label }),
      screen.getByTestId('hero-art-showcase'),
    ];
    for (let index = 1; index < inOrder.length; index += 1) {
      expect(
        inOrder[index - 1]!.compareDocumentPosition(inOrder[index]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy');
    expect(container.querySelector('img')).not.toHaveAttribute('fetchpriority', 'high');
  });

  it('sets its type from the tokens alone', () => {
    render(<Hero {...props} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('type-display-xl');
    expect(screen.getByText(hero.subhead)).toHaveClass('type-body-md', 'sm:type-lede');
  });

  it('leaves the site header to the landing shell, outside <main>', () => {
    render(<Hero {...props} />);
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('connects the art to a recipient, their total allocations and the Hall of Fame', () => {
    render(<Hero {...props} />);
    const feature = screen.getByTestId('featured-recipient');
    expect(feature).toHaveTextContent('30.9378 ETH');
    expect(feature).toHaveTextContent('10,000 CST');
    expect(feature.querySelector('a[href*="/user/"]')).toHaveAttribute(
      'href',
      expect.stringContaining('0xA169'),
    );
    expect(screen.getByRole('link', { name: 'Hall of Fame' })).toHaveAttribute('href', '#hall');
  });

  it('keeps trust claims and tertiary links off the hero', () => {
    // Verification and audit status belong on /security and /audits with
    // their sources (the Verifiability section links them); the hero asks
    // for one decision.
    render(<Hero {...props} />);
    for (const claim of ['Verified Contracts', 'Audited Contracts', 'Formally Verified']) {
      expect(screen.queryByText(claim)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('link', { name: /protocol statistics/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /scroll to/i })).not.toBeInTheDocument();
  });

  it('draws its atmosphere without a canvas or WebGL', () => {
    // The 16%-opacity three.js scene cost ~314 KB gzip on desktop and threw
    // without WebGL; the hero is static CSS now, in every browser.
    const { container } = render(<Hero {...props} />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('.starfield')).toHaveAttribute('aria-hidden', 'true');
  });

  it('contains no banned lexicon terms in the rendered DOM', () => {
    const { container } = render(<Hero {...props} />);
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/\bbid(?:ding|der|s)?\b/i);
    expect(text).not.toMatch(/\bprize(?:s|d)?\b/i);
    expect(text).not.toMatch(/\braffle(?:s)?\b/i);
    expect(text).not.toMatch(/\bwinner(?:s)?\b/i);
  });

  it('keeps hero content visible without JavaScript', () => {
    const { container } = render(<Hero {...props} />);
    const candidates = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByText(hero.subhead),
      screen.getByRole('link', { name: 'nav.cta.openApp' }),
      container.querySelector('img')!,
    ];
    for (const element of candidates) {
      let node: HTMLElement | null = element;
      while (node && node !== container) {
        expect(node.style.opacity === '' || Number(node.style.opacity) > 0).toBe(true);
        expect(node.className.toString()).not.toMatch(/(?:^|\s)opacity-0(?:\s|$)/);
        node = node.parentElement;
      }
    }
  });
});
