import { expect, test, type Page } from '@playwright/test';

import { MILESTONES, VISIT_STORAGE_KEY } from '../lib/landing/milestones';
import { introFilm } from '../messages/en/landing.json';

import { LANDING_HEADERS } from './mobile-audit-helpers';

type EventRecord = { name: string; data: Record<string, string> };

async function events(page: Page) {
  // Exercise the real @vercel/analytics SDK, holding the external script so
  // its own client-side queue is inspectable and CI sends no measurements.
  return page.evaluate(() =>
    (window.vaq ?? [])
      .filter(([type]) => type === 'event')
      .map(([, record]) => record as EventRecord),
  );
}

async function names(page: Page) {
  return (await events(page)).map((event) => event.name);
}

/** Wait for the real player to buffer through the end. In headless Linux
 * WebKit the first playing event can precede the media range requests. */
async function startPlayback(page: Page, fromLastChapter = false) {
  const film = page.getByTestId('intro-film');
  const button = fromLastChapter ? introFilm.signatureTitle : introFilm.play;
  await film.getByRole('button', { name: button, exact: true }).click();
  const video = film.locator('video');
  await expect
    .poll(() =>
      video.evaluate((v: HTMLVideoElement) => {
        const buf = v.buffered;
        return (
          buf.length > 0 &&
          buf.end(buf.length - 1) >= v.duration - 0.05 &&
          v.currentTime > 0 &&
          !v.seeking
        );
      }),
    )
    .toBe(true);
}

async function openGuide(page: Page) {
  await page.locator('#landing-actions a[href="#art"]').click();
  await page.locator('#art a[href$="/learn/three-body-nft-art"]').click();
  await expect(page.locator('#guide-body')).toBeAttached();
  await expect(page).toHaveURL(/\/learn\/three-body-nft-art$/);
}

test.describe('Landing engagement', () => {
  test.use({ extraHTTPHeaders: LANDING_HEADERS, contextOptions: { reducedMotion: 'reduce' } });
  test.beforeEach(async ({ page }) => {
    await page.route('**/_vercel/**', (r) =>
      r.fulfill({ body: '', contentType: 'application/javascript' }),
    );
    await page.route('**/images/new/cosmicsignature/**', (r) =>
      r.fulfill({ path: 'public/images/landing/signature-23.webp', contentType: 'image/webp' }),
    );
    await page.route('**/api/cosmicgame/cst/list/all/**', (r) =>
      r.fulfill({ json: { CosmicSignatureTokenList: [] } }),
    );
  });
  test('records one actual film, deliberate NFT exploration and active study in sequence', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/?address=never-report&wallet=never-report');
    await expect.poll(() => names(page)).toEqual([MILESTONES.visit]);
    const film = page.getByTestId('intro-film');
    await startPlayback(page);
    await expect.poll(() => names(page), { timeout: 22000 }).toContain(MILESTONES.almost);
    await expect(film.getByRole('button', { name: introFilm.replay, exact: true })).toBeVisible();
    await film.getByRole('link', { name: introFilm.continue }).click();
    const hero = page.getByTestId('hero-art-showcase');
    await hero.getByRole('button', { name: 'Ink', exact: true }).click();
    await hero.getByRole('button', { name: 'Light', exact: true }).click();
    await hero.getByRole('button', { name: 'Next artwork' }).click();
    await openGuide(page);
    await expect.poll(() => names(page)).toContain(MILESTONES.filmArtOpen);
    const first = await events(page);
    expect(first.map((e) => e.name)).toEqual([
      MILESTONES.visit,
      MILESTONES.start,
      MILESTONES.watched,
      MILESTONES.almost,
      MILESTONES.art,
      MILESTONES.filmArt,
      MILESTONES.process,
      MILESTONES.open,
      MILESTONES.artOpen,
      MILESTONES.filmArtOpen,
    ]);
    expect(first.find((e) => e.name === MILESTONES.art)?.data).toEqual({
      locale: 'en',
      source: 'ink',
    });
    expect(first.find((e) => e.name === MILESTONES.start)?.data.source).toBe('manual');
    expect(JSON.stringify(first)).not.toContain('never-report');
    for (const fraction of [0.18, 0.4, 0.62]) {
      await page.locator('#guide-body').evaluate((el, progress) => {
        const r = el.getBoundingClientRect();
        window.scrollBy({
          top: r.top + progress * r.height - window.innerHeight / 2,
          behavior: 'instant',
        });
        window.dispatchEvent(new Event('scroll'));
      }, fraction);
      await page.clock.runFor(21500);
      if (fraction < 0.5) expect(await names(page)).not.toContain(MILESTONES.deep);
    }
    await expect.poll(() => names(page)).toContain(MILESTONES.filmArtDeep);
    const all = await names(page);
    expect(new Set(all).size).toBe(all.length);
    expect(all.slice(-3)).toEqual([MILESTONES.deep, MILESTONES.artDeep, MILESTONES.filmArtDeep]);
  });

  test('excludes the automatic carousel, a reload and direct reading traffic', async ({ page }) => {
    await page.goto('/learn/three-body-nft-art');
    await page.waitForFunction(() => typeof window.va === 'function');
    expect(await names(page)).toEqual([]);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), VISIT_STORAGE_KEY)).toBeNull();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', {
        value: { saveData: false, effectiveType: '4g' },
      }),
    );
    await page.goto('/#main');
    await expect.poll(() => names(page)).toEqual([MILESTONES.visit]);
    const hero = page.getByTestId('hero-art-showcase');
    await expect(hero).toHaveAttribute('data-rotating', 'true');
    await expect(page.getByTestId('hero-art-link')).toHaveAttribute('href', /\/57\?gravity=/, {
      timeout: 22000,
    });
    expect(await names(page)).toEqual([MILESTONES.visit]);
    await page.reload();
    await expect(hero.getByRole('button', { name: 'Enlarge artwork' })).toBeVisible();
    await hero.getByRole('button', { name: 'Enlarge artwork' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await names(page)).toEqual([MILESTONES.art]);
  });

  test('treats a chapter jump as partial viewing and lets a reader skip the sequence', async ({
    page,
  }) => {
    await page.goto('/');
    const film = page.getByTestId('intro-film');
    // Start at 8.5 seconds without playing any earlier frames. Only the final
    // four seconds can count, independent of network and runner speed.
    await startPlayback(page, true);
    await expect.poll(() => names(page)).toContain(MILESTONES.start);
    await expect(film.getByRole('button', { name: introFilm.replay })).toBeVisible();
    await film.locator('a').click();
    await page
      .getByTestId('hero-art-showcase')
      .getByRole('button', { name: 'Next artwork' })
      .click();
    await openGuide(page);
    await expect.poll(() => names(page)).toContain(MILESTONES.artOpen);
    const all = await names(page);
    for (const key of ['watched', 'almost', 'deep', 'filmArt', 'filmArtOpen'] as const)
      expect(all).not.toContain(MILESTONES[key]);
  });

  test('keeps a localized verification session out of the audience report', async ({ page }) => {
    await page.goto('/zh-TW?cs_check=1#main');
    await page.getByTestId('hero-art-showcase').locator('[role="group"] button').last().click();
    await openGuide(page);
    await expect
      .poll(async () => (await events(page)).map((e) => e.data.step))
      .toContain('artOpen');
    const sent = await events(page);
    expect(sent.every((e) => e.name === 'QA Landing' && e.data.locale === 'zh-TW')).toBe(true);
  });

  test('keeps controls working without tab data or custom events when privacy signals are set', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
    );
    await page.goto('/#main');
    await page
      .getByTestId('hero-art-showcase')
      .getByRole('button', { name: 'Next artwork' })
      .click();
    await openGuide(page);
    expect(await names(page)).toEqual([]);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), VISIT_STORAGE_KEY)).toBeNull();
  });
});
