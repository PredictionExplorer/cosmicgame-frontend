import { render } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { Hero } from '@/components/landing-v2/Hero';
import { HallOfFame } from '@/components/landing-v2/HallOfFame';
import { IntroFilm } from '@/components/landing-v2/IntroFilm';
import { routing } from '@/i18n/routing';
import { archivedReport } from '@/lib/landing/readRecipients';

import { APP_HOST, LANDING_HOST, checkHomeDocument } from '../home-check-core';

jest.mock('@/components/landing-v2/useLandingShowcaseTokens', () => ({
  useLandingShowcaseTokens: () => ({ tokens: [], status: 'failed' }),
}));

function documentFor(host: string) {
  const doc = document.implementation.createHTMLDocument();
  doc.documentElement.lang = routing.defaultLocale;
  doc.documentElement.dataset.dplId = 'dpl_example';
  const canonical = doc.createElement('link');
  canonical.rel = 'canonical';
  canonical.href = host;
  doc.head.append(canonical);
  return doc;
}

describe('public home release checks', () => {
  function landing() {
    const doc = documentFor(LANDING_HOST);
    const { container } = render(
      <>
        <IntroFilm />
        <main id="main">
          <Hero
            hero={landingContentEn.hero}
            report={archivedReport}
            hallTitle={landingContentEn.hall.heading}
          />
          <HallOfFame hall={landingContentEn.hall} report={archivedReport} />
        </main>
      </>,
    );
    doc.body.append(container.cloneNode(true));
    return doc;
  }

  const verify = (doc: Document) =>
    checkHomeDocument(doc, routing.defaultLocale, '', LANDING_HOST, 'dpl_example');

  it('reconciles the actual components with no collection response', () => {
    expect(() => verify(landing())).not.toThrow();
  });

  it('rejects a misplaced opening film, missing poster or a jump past the project', () => {
    const doc = landing();
    const film = doc.querySelector('#film')!;
    const link = film.querySelector('a')!;
    link.setAttribute('href', '#art');
    expect(() => verify(doc)).toThrow(/direct link/);
    link.setAttribute('href', '#main');
    film.querySelector('picture source')!.remove();
    expect(() => verify(doc)).toThrow(/poster/);
    doc.body.append(film);
    expect(() => verify(doc)).toThrow(/opening film/);
  });

  it('detects an old deployment behind an alias even with healthy HTML', () => {
    const doc = landing();
    doc.documentElement.dataset.dplId = 'dpl_earlier';
    expect(() => verify(doc)).toThrow(/Wrong Vercel deployment/);
  });

  it('rejects a misrouted domain and an app configuration error screen', () => {
    const doc = landing();
    expect(() => checkHomeDocument(doc, routing.defaultLocale, '', APP_HOST)).toThrow(/canonical/);
    doc.querySelector('link')!.href = APP_HOST;
    doc.querySelector('#hall')!.remove();
    doc.querySelector('#film')!.remove();
    expect(() => checkHomeDocument(doc, routing.defaultLocale, '', APP_HOST)).toThrow(
      /Observatory/,
    );
    const panel = doc.createElement('section');
    panel.id = 'make-gesture';
    doc.querySelector('main')!.append(panel);
    expect(() => checkHomeDocument(doc, routing.defaultLocale, '', APP_HOST)).not.toThrow();
  });

  it('detects a one-wei error even if the rounded label is unchanged', () => {
    const doc = landing();
    const amount = doc.querySelector<HTMLDataElement>('#hall details data')!;
    expect(amount.value).toBe('0');
    amount.value = '0.000000000000000001';
    expect(() => verify(doc)).toThrow(/reconcile/);
  });

  it('detects repeating one NFT in place of another and a link to the wrong wallet', () => {
    const doc = landing();
    const [a, b] = doc.querySelectorAll<HTMLAnchorElement>('#hall details a[href*="/detail/"]');
    const original = b!.href;
    b!.href = a!.href;
    expect(() => verify(doc)).toThrow(/repeated NFT/);
    b!.href = original;
    doc.querySelector<HTMLAnchorElement>('#hall details a')!.search = '?wallet=wrong';
    expect(() => verify(doc)).toThrow(/wallet link/);
  });
});
