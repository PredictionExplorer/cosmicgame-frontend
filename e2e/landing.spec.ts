import { expect, test, type Locator, type Page } from '@playwright/test';

import { getAboutContent } from '../content/about';
import { getLandingContent } from '../content/landing';
import { introFilm } from '../messages/en/landing.json';

import { LOCALE_CHROME, LOCALE_SEO, TRANSLATED_LOCALES, routing } from './locale-fixtures';

/**
 * End-to-end tests for the landing site at cosmicsignature.com.
 *
 * Browsers forbid setting the `Host` header directly (CORS security), so
 * we use `X-Forwarded-Host` instead. The proxy middleware reads this
 * header first (`req.headers.get('x-forwarded-host') ?? req.headers.get('host')`),
 * so the effect is identical: the server treats the request as coming from
 * the landing host and rewrites `/` to `/landing-site`.
 */

const LANDING_HEADERS = { 'X-Forwarded-Host': 'cosmicsignature.com' };
const APP_ORIGIN_PATTERN =
  /^https:\/\/app\.cosmicsignature\.com$|^http:\/\/app\.cosmicsignature\.local:3000$/;
const APP_ZH_ORIGIN_PATTERN =
  /^https:\/\/app\.cosmicsignature\.com\/zh$|^http:\/\/app\.cosmicsignature\.local:3000\/zh$/;
const CURRENT_CYCLE_PATTERN =
  /^https:\/\/app\.cosmicsignature\.com(\/zh)?\/current-cycle$|^http:\/\/app\.cosmicsignature\.local:3000(\/zh)?\/current-cycle$/;
const MOCK_NOW_SECONDS = 1_700_000_000;
const MOCK_CYCLE_FINALIZATION_SECONDS = MOCK_NOW_SECONDS + 7_265;
const CURRENT_TIME_ROUTE = '**/api/cosmicgame/time/current';
const CYCLE_FINALIZATION_TIME_ROUTE = '**/api/cosmicgame/rounds/current/time';
const DASHBOARD_ROUTE = '**/api/cosmicgame/statistics/dashboard';

/** Chromium can revise its own estimate during a run. Choose the actual motion policy under test. */
async function setArtConnection(page: Page, effectiveType: '3g' | '4g', saveData = false) {
  await page.addInitScript(
    (connection) => {
      Object.defineProperty(navigator, 'connection', { value: connection });
    },
    { effectiveType, saveData },
  );
}

/** Sample the decoded frame, so changing captions alone cannot pass a chapter transition. */
async function sampleFilmFrame(film: Locator, seconds: number) {
  return film.evaluate(async (video: HTMLVideoElement, time) => {
    const ready = new Promise<void>((resolve) =>
      video.addEventListener('seeked', () => resolve(), { once: true }),
    );
    video.currentTime = time;
    await ready;
    const thumb = document.createElement('canvas');
    thumb.width = 48;
    thumb.height = 48;
    const context = thumb.getContext('2d')!;
    context.drawImage(video, 0, 0, thumb.width, thumb.height);
    return Array.from(context.getImageData(0, 0, thumb.width, thumb.height).data);
  }, seconds);
}

async function mockLandingCycleApi(
  page: Page,
  overrides: {
    currentTimeSeconds?: number;
    finalizationSeconds?: number;
    dashboard?: Record<string, unknown>;
  } = {},
) {
  const currentTimeSeconds = overrides.currentTimeSeconds ?? MOCK_NOW_SECONDS;
  const finalizationSeconds = overrides.finalizationSeconds ?? MOCK_CYCLE_FINALIZATION_SECONDS;

  await page.unroute(CURRENT_TIME_ROUTE).catch(() => undefined);
  await page.unroute(CYCLE_FINALIZATION_TIME_ROUTE).catch(() => undefined);
  await page.unroute(DASHBOARD_ROUTE).catch(() => undefined);

  await page.route(CURRENT_TIME_ROUTE, (route) =>
    route.fulfill({ json: { CurrentTimeStamp: currentTimeSeconds } }),
  );
  await page.route(CYCLE_FINALIZATION_TIME_ROUTE, (route) =>
    route.fulfill({ json: { CurRoundPrizeTime: finalizationSeconds } }),
  );
  await page.route(DASHBOARD_ROUTE, (route) =>
    route.fulfill({
      json: {
        CurRoundNum: 42,
        CurNumBids: 128,
        PrizeAmountEth: 2.5,
        PrizeClaimTs: 0,
        TsRoundStart: currentTimeSeconds - 3600,
        LastBidderAddr: '0x1111111111111111111111111111111111111111',
        GestureCostEth: 0.01,
        StakingAmountEth: 0,
        MainStats: {
          NumCSTokenMints: 100,
          TotalRaffleEthDeposits: 0,
          TotalCSTConsumedEth: 0,
          TotalMktRewardsEth: 0,
          NumMktRewards: 0,
          TotalRaffleEthWithdrawn: 0,
          NumBidsCST: 0,
          NumUniqueBidders: 12,
          NumUniqueWinners: 0,
          NumUniqueDonors: 0,
          TotalNamedTokens: 0,
          NumUniqueStakersCST: 0,
          NumUniqueStakersRWalk: 0,
          StakeStatisticsCST: { NumActiveStakers: 0, TotalTokensStaked: 0 },
          StakeStatisticsRWalk: { NumActiveStakers: 0, TotalTokensStaked: 0 },
        },
        NumRaffleNFTWinnersBidding: 0,
        NumRaffleNFTWinnersStakingRWalk: 0,
        ...overrides.dashboard,
      },
    }),
  );
}

test.describe('Landing page @ cosmicsignature.com', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.setExtraHTTPHeaders(LANDING_HEADERS);
    await mockLandingCycleApi(page);
  });

  test('renders the hero headline with lexicon-safe copy', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const h1 = page.getByRole('heading', { level: 1 });
    const hero = getLandingContent('en').hero;
    await expect(h1).toContainText(hero.headlineLead);
    await expect(h1).toContainText(hero.headlineAccent);
  });

  test('hero keeps a direct route to the app home', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const cta = page
      .locator('[aria-labelledby="landing-headline"]')
      .getByRole('link', { name: 'Open the app', exact: true });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute('href', APP_ORIGIN_PATTERN);
    await expect(cta).not.toHaveAttribute('target');
  });

  test('renders the live Event Horizon timer with the cycle explanation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const timer = page.getByLabel('Live Performance Cycle countdown');
    await expect(timer).toBeVisible({ timeout: 10_000 });
    await expect(timer.getByText('Live cycle clock')).toBeVisible();
    await expect(timer.getByRole('heading', { name: /Cycle 42 finalizes in/i })).toBeVisible();
    await expect(timer.getByText('128 gestures')).toBeVisible();
    // One freshness stamp replaces the three "same clock as the app" lines.
    await expect(timer.getByText(/^Updated /)).toBeVisible();
    // The one Cycle clock: HH:MM:SS with about two hours left (DD:HH:MM:SS
    // only while days remain), as on the app home and /current-cycle.
    await expect(timer.getByTestId('countdown-value')).toHaveCount(3);

    const liveCycleLink = timer.getByRole('link', { name: /open the current cycle/i });
    await expect(liveCycleLink).toHaveAttribute('href', CURRENT_CYCLE_PATTERN);
  });

  test('keeps counting from the last reading when a poll fails', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const timer = page.getByLabel('Live Performance Cycle countdown');
    await expect(timer.getByTestId('countdown-value')).toHaveCount(3, { timeout: 10_000 });

    await page.route('**/api/cosmicgame/**', (route) => route.abort());
    await expect(timer.getByRole('status')).toHaveText('Reconnecting…', { timeout: 20_000 });
    await expect(timer.getByRole('heading', { name: /Cycle 42 finalizes in/i })).toBeVisible();
    await expect(timer.getByTestId('countdown-value')).toHaveCount(3);
    await expect(timer.getByText(/unavailable/i)).toHaveCount(0);
  });

  test('renders opening-soon state in the cycle timer', async ({ page }) => {
    await mockLandingCycleApi(page, {
      dashboard: {
        TsRoundStart: 0,
        LastBidderAddr: '0x0000000000000000000000000000000000000000',
        CurRoundStats: {
          TotalBids: 0,
          ActivationTime: Math.floor(Date.now() / 1000) + 3600,
        },
      },
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const timer = page.getByLabel('Live Performance Cycle countdown');
    await expect(timer.getByRole('heading', { name: /Cycle 42 opens soon/i })).toBeVisible();
    await expect(timer.getByTestId('countdown-value')).toHaveCount(4);
  });

  test('renders waiting-for-first-Gesture state in the cycle timer', async ({ page }) => {
    await mockLandingCycleApi(page, {
      dashboard: {
        TsRoundStart: 0,
        LastBidderAddr: '0x0000000000000000000000000000000000000000',
      },
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const timer = page.getByLabel('Live Performance Cycle countdown');
    await expect(
      timer.getByRole('heading', { name: /Cycle 42 is waiting for its first Gesture/i }),
    ).toBeVisible();
    await expect(timer.getByText(/The first gesture ignites/i)).toBeVisible();
    await expect(timer.getByRole('link', { name: /open the app/i })).toHaveAttribute(
      'href',
      APP_ORIGIN_PATTERN,
    );
  });

  test('the project, recipients and participation guide follow the opening film', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const sectionTitles = [
      getLandingContent('en').hall.heading,
      getLandingContent('en').cycle.heading,
      getLandingContent('en').tracks.heading,
      getLandingContent('en').art.heading,
      'Anchor Cosmic Signature',
      'Every cycle funds Ethereum',
      'Protocol Coordination',
      'Open, verified, reproducible',
      'Questions worth answering plainly',
      'Every cycle adds to the collection',
    ];

    for (const title of sectionTitles) {
      const heading = page.getByRole('heading', { name: new RegExp(title, 'i') }).first();
      await expect(heading).toBeVisible({ timeout: 10_000 });
    }
  });

  test('matches each work to its recipient and shows sortable, traceable allocations', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const spot = page.getByTestId('featured-recipient');
    const art = page.getByTestId('hero-art-showcase');
    const first = await spot.locator('a[href*="/user/"]').getAttribute('href');
    await expect(spot.locator('data')).toHaveCount(3);
    await art.getByRole('button', { name: 'Next artwork' }).click();
    await expect(spot.locator('a[href*="/user/"]')).not.toHaveAttribute('href', first!);
    await expect(art.getByTestId('hero-art-link')).toHaveAttribute(
      'href',
      /\/detail\/57\?gravity=slingshot$/,
    );
    await art.getByRole('button', { name: 'Previous artwork' }).click();
    await expect(spot.locator('a[href*="/user/"]')).toHaveAttribute('href', first!);

    const hall = page.locator('#hall');
    const profiles = hall.locator('ol > li');
    await expect(profiles).toHaveCount(3);
    for (const metric of ['ETH', 'CST', 'NFTs']) {
      await hall.locator('label').filter({ hasText: metric }).click();
      await expect(hall.getByRole('radio', { name: metric })).toBeChecked();
      const amounts = await profiles.evaluateAll((items) =>
        items.map((item) => Number(item.querySelector('data')!.value)),
      );
      expect(amounts.every((n) => n > 0)).toBeTruthy();
      expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
      const profile = profiles.first();
      const address = (await profile.locator('h3 a').getAttribute('href'))!.split('/').at(-1)!;
      await profile.locator('summary').click();
      await expect(profile.locator('details a[href*="/allocation/"]').first()).toHaveAttribute(
        'href',
        new RegExp('wallet=' + address + '$'),
      );
      await expect(profile.locator('details a[href*="/detail/"]').first()).toBeVisible();
    }
  });

  test('keyboard and touch change the featured record without opening a different page', async ({
    page,
    hasTouch,
    browserName,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const art = page.getByTestId('hero-art-link');
    // The link already works in the server HTML. Its key and swipe
    // handlers are ready when the shortcut is advertised.
    await expect(art).toHaveAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight');
    await art.scrollIntoViewIfNeeded();
    await expect(art).toBeInViewport({ ratio: 0.5 });
    const spot = page.getByTestId('featured-recipient');
    const before = await spot.innerText();
    if (!hasTouch || browserName !== 'chromium') {
      await art.focus();
      await page.keyboard.press('ArrowRight');
      await expect(art).toBeFocused();
    } else {
      const bounds = (await art.boundingBox())!;
      const session = await page.context().newCDPSession(page);
      const y = bounds.y + bounds.height / 2;
      const point = (position: number) => [{ x: bounds.x + position * bounds.width, y }];
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: point(0.8),
      });
      for (const position of [0.65, 0.5, 0.35, 0.2]) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: point(position),
        });
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
    }
    await expect(art).toHaveAttribute('href', /\/detail\/57\?gravity=slingshot$/);
    await expect(spot).not.toHaveText(before);
    await expect(page).toHaveURL(/\/$/);
  });

  test('renders the FAQPage JSON-LD script', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const scripts = page.locator('script[type="application/ld+json"]');
    const count = await scripts.count();
    expect(count).toBeGreaterThanOrEqual(1);

    const contents = await scripts.allInnerTexts();
    const hasFAQ = contents.some((c) => c.includes('"@type":"FAQPage"'));
    expect(hasFAQ).toBe(true);
  });

  test('renders the complete Chinese landing page and localized FAQ JSON-LD', async ({ page }) => {
    await page.goto('/zh', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      getLandingContent('zh').hero.headlineLead,
    );
    await expect(page.getByRole('link', { name: '打开应用' }).first()).toHaveAttribute(
      'href',
      APP_ZH_ORIGIN_PATTERN,
    );

    const timer = page.getByLabel('实时演绎周期倒计时');
    await expect(timer.getByText('实时周期时钟')).toBeVisible({ timeout: 10_000 });
    await expect(timer.getByRole('heading', { name: /第 42 个周期距收官还有/ })).toBeVisible();
    await expect(timer.getByText('128 次落笔')).toBeVisible();
    await expect(timer.getByRole('link', { name: '查看当前周期' })).toHaveAttribute(
      'href',
      CURRENT_CYCLE_PATTERN,
    );

    await expect(page.getByText('参与者实际要做什么？')).toBeVisible();
    const scripts = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    const faq = scripts.find((content) => content.includes('"@type":"FAQPage"'));
    expect(faq).toContain('"inLanguage":"zh-Hans"');
    expect(faq).toContain('参与者实际要做什么？');
  });

  test('keeps Chinese landing copy within the viewport at release breakpoints', async ({
    page,
  }, testInfo) => {
    for (const viewport of [
      { name: 'mobile-320', width: 320, height: 800 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'desktop-1440', width: 1440, height: 1000 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/zh', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        getLandingContent('zh').hero.headlineLead,
      );
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
        )
        .toBe(true);
      await testInfo.attach(`zh-landing-${viewport.name}`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });

      for (const route of [
        { path: '/zh/about', heading: getAboutContent('zh').heading },
        { path: '/zh/learn', heading: '了解 Cosmic Signature' },
        {
          path: '/zh/learn/what-is-cosmic-signature',
          heading: '什么是 Cosmic Signature？',
        },
      ]) {
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible();
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
            ),
          )
          .toBe(true);
      }
    }
  });

  // Every translated locale runs the same landing check, with its chrome
  // strings and SEO values read from the fixtures, so a new locale is covered
  // the moment it is registered (the Simplified Chinese sprint case above
  // stays as the historical acceptance record).
  for (const locale of TRANSLATED_LOCALES) {
    test(`keeps ${locale} landing copy within the viewport at release breakpoints`, async ({
      page,
    }, testInfo) => {
      const chrome = LOCALE_CHROME[locale];
      const seo = LOCALE_SEO[locale];
      const home = `/${locale}`;
      for (const viewport of [
        { name: 'mobile-320', width: 320, height: 800 },
        { name: 'tablet-768', width: 768, height: 1024 },
        { name: 'desktop-1440', width: 1440, height: 1000 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto(home, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(chrome.landingText);
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
            ),
          )
          .toBe(true);
        await testInfo.attach(`${locale}-landing-${viewport.name}`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });

        for (const route of seo.landingPages.filter((entry) => entry.path !== home)) {
          await page.goto(route.path, { waitUntil: 'domcontentloaded' });
          await expect(page.getByRole('heading', { level: 1, name: route.h1 })).toBeVisible();
          await expect
            .poll(() =>
              page.evaluate(
                () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
              ),
            )
            .toBe(true);
        }
      }

      // The landing FAQ JSON-LD must be in the locale too.
      await page.goto(home, { waitUntil: 'domcontentloaded' });
      const scripts = await page.locator('script[type="application/ld+json"]').allInnerTexts();
      const faq = scripts.find((content) => content.includes('"@type":"FAQPage"'));
      expect(faq).toContain(`"inLanguage":"${seo.inLanguage}"`);
      expect(faq).toMatch(chrome.script);
    });
  }

  test('contains no banned lexicon terms in rendered HTML', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const bodyText = (await page.locator('body').innerText()).toLowerCase();

    // "lottery" / "gambling" / "investment" appear only in FAQ denial
    // copy; confirm outside-FAQ text has no OTHER banned terms. We test
    // the most load-bearing ones here.
    const bannedOutsideFAQ = [
      /\bplace\s+a\s+bid\b/,
      /\braffle\b/,
      /\bprize\s+recipient/,
      /\byield\b/,
    ];
    for (const pattern of bannedOutsideFAQ) {
      expect(bodyText).not.toMatch(pattern);
    }
  });

  test('loads the scene poster before the film and pauses the film off screen', async ({
    page,
  }) => {
    await setArtConnection(page, '4g');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    let posterRequested = false;
    let releasePoster!: () => void;
    const posterGate = new Promise<void>((resolve) => {
      releasePoster = resolve;
    });
    await page.route('**/genesis-*.webp', async (route) => {
      posterRequested = true;
      await posterGate;
      await route.continue();
    });
    const intro = page.getByTestId('intro-film');
    const poster = intro.locator('picture img');
    const film = intro.locator('video');
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      // Playback must start at the top without scrolling or waiting for the gallery.
      await expect(page.getByTestId('hero-art-link')).not.toBeInViewport();
      await expect(intro).toBeInViewport({ ratio: 0.95 });
      await expect(intro.getByRole('button', { name: introFilm.play })).toBeVisible();
      await expect(poster).toBeInViewport();
      await expect.poll(() => posterRequested).toBe(true);
      await expect(poster).toHaveJSProperty('complete', false);
      await expect(film).toHaveCount(0);
    } finally {
      releasePoster();
    }
    await expect(poster).toHaveJSProperty('complete', true);
    await poster.evaluate((image: HTMLImageElement) => image.decode());
    await expect(film).toHaveCount(1);
    await expect
      .poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
    const portrait = await page.evaluate(() => matchMedia('(orientation: portrait)').matches);
    await expect(film).toHaveJSProperty(
      'currentSrc',
      new URL(`/images/landing/genesis-${portrait ? 'portrait' : 'wide'}.mp4`, page.url()).href,
    );
    const skip = intro.getByRole('link', { name: introFilm.skip });
    await expect(skip).toHaveAttribute('href', '#main');
    await skip.click();
    await expect(page.locator('#landing-headline')).toBeFocused();
    await expect(page.locator('#landing-headline')).toBeInViewport();
    await expect(film).toHaveJSProperty('paused', true);
    await page.locator('#hall').scrollIntoViewIfNeeded();
    await expect(intro).not.toBeInViewport();
    await expect(film).toHaveJSProperty('paused', true);
    await intro.scrollIntoViewIfNeeded();
    await expect(film).toHaveJSProperty('paused', false);

    // Turn the device in the middle of the second shot. The other cut must
    // pick up at the same point, including while the film is playing.
    await intro.getByRole('button', { name: introFilm.motionTitle }).click();
    const time = () => film.evaluate((video: HTMLVideoElement) => video.currentTime);
    await expect.poll(time).toBeGreaterThan(4.6);
    const beforeTurn = await time();
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await expect(film).toHaveJSProperty(
      'currentSrc',
      new URL(`/images/landing/genesis-${portrait ? 'wide' : 'portrait'}.mp4`, page.url()).href,
    );
    await expect.poll(time, { timeout: 2500 }).toBeGreaterThanOrEqual(beforeTurn - 0.15);
    expect(await time()).toBeLessThan(beforeTurn + 3);
    await expect(film).toHaveJSProperty('paused', false);
  });

  test('a direct Hall of Fame link skips the film download and leaves playback available', async ({
    page,
  }) => {
    await setArtConnection(page, '4g');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const requested: string[] = [];
    page.on('request', (request) => {
      if (/\/genesis-(wide|portrait)\.mp4$/.test(request.url())) requested.push(request.url());
    });
    await page.goto('/#hall');
    const intro = page.getByTestId('intro-film');
    await expect(page.locator('#landing-hall-heading')).toBeInViewport();
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Open the app' }),
    ).toBeInViewport();
    await expect(intro).not.toBeInViewport();
    await expect(intro.locator('video')).toHaveCount(0);
    expect(requested).toEqual([]);

    await intro.scrollIntoViewIfNeeded();
    const play = intro.getByRole('button', { name: introFilm.play });
    await expect(play).toBeInViewport();
    await play.click();
    await expect
      .poll(() => intro.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
    expect(requested.length).toBeGreaterThan(0);
  });

  test('holds the art still under reduced motion and allows explicit scene playback', async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const media: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('.mp4')) media.push(request.url());
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.getByTestId('intro-film');
    const play = intro.getByRole('button', { name: introFilm.play });
    await expect(play).toBeVisible();
    await expect(intro.locator('video')).toHaveCount(0);
    await expect(page.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'false');
    await expect(page.getByRole('button', { name: /pause the artwork rotation/i })).toHaveCount(0);
    await expect(page.locator('#art video')).toHaveCount(0);
    expect(media).toEqual([]);

    if (hasTouch) await play.tap();
    else await play.click();
    const film = intro.locator('video');
    await expect
      .poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
    const pause = intro.getByRole('button', { name: introFilm.pause });
    if (hasTouch) await pause.tap();
    else await pause.click();
    await expect(film).toHaveJSProperty('paused', true);
    const chapters = [
      { time: 1, title: introFilm.seedTitle },
      { time: 6, title: introFilm.motionTitle },
      { time: 10, title: introFilm.signatureTitle },
    ];
    let previous: number[] | undefined;
    for (const chapter of chapters) {
      const pixels = await sampleFilmFrame(film, chapter.time);
      await expect(intro.getByText(chapter.title, { exact: true })).toBeInViewport();
      if (previous) {
        let changed = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const distance =
            Math.abs(pixels[i]! - previous[i]!) +
            Math.abs(pixels[i + 1]! - previous[i + 1]!) +
            Math.abs(pixels[i + 2]! - previous[i + 2]!);
          if (distance > 15) changed++;
        }
        expect(changed / (pixels.length / 4)).toBeGreaterThan(0.05);
      }
      previous = pixels;
    }
    await intro.getByRole('button', { name: introFilm.resume }).click();
    await expect(film).toHaveJSProperty('paused', false);
    await film.evaluate((video: HTMLVideoElement) => {
      video.currentTime = video.duration - 0.1;
    });
    const replay = intro.getByRole('button', { name: introFilm.replay });
    await expect(replay).toBeVisible();
    await expect(film).toHaveJSProperty('ended', true);
    await expect(film).toBeVisible();
    await expect(intro.getByRole('link', { name: introFilm.continue })).toHaveAttribute(
      'href',
      '#main',
    );
    await replay.click();
    await expect
      .poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
    await expect(intro.getByText(introFilm.seedTitle, { exact: true })).toBeInViewport();
    const finalChapter = intro.getByRole('button', { name: introFilm.signatureTitle });
    if (hasTouch) await finalChapter.tap();
    else await finalChapter.click();
    await expect(finalChapter).toHaveAttribute('aria-current', 'step');
    await expect(intro.getByText(introFilm.signatureTitle, { exact: true })).toBeInViewport();
  });

  test('a slow connection keeps the poster until the visitor plays the film', async ({ page }) => {
    await setArtConnection(page, '3g');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('.mp4')) requests.push(request.url());
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.getByTestId('intro-film');
    const play = intro.getByRole('button', { name: introFilm.play });
    await expect(play).toBeVisible();
    await expect(page.getByTestId('hero-art-showcase')).toHaveAttribute('data-rotating', 'false');
    await expect(intro).toBeInViewport({ ratio: 0.95 });
    const poster = intro.locator('picture img');
    await expect(poster).toBeInViewport();
    await expect(poster).toHaveJSProperty('complete', true);
    await poster.evaluate((image: HTMLImageElement) => image.decode());
    await expect(intro.getByRole('link', { name: introFilm.continue })).toBeVisible();
    const film = intro.locator('video');
    await expect(film).toHaveCount(0);
    expect(requests).toEqual([]);
    await Promise.all([page.waitForRequest('**/genesis-*.mp4'), play.click()]);
    await expect(film).toHaveJSProperty('paused', false);
    await expect
      .poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
  });

  test('serves a static scene when data saving is enabled or the film is unavailable', async ({
    page,
  }) => {
    await setArtConnection(page, '4g', true);
    await page.route('**/genesis-*.mp4', (route) => route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.getByTestId('intro-film');
    const play = intro.getByRole('button', { name: introFilm.play });
    await expect(play).toBeVisible();
    await expect(intro.locator('video')).toHaveCount(0);
    await Promise.all([page.waitForRequest('**/genesis-*.mp4'), play.click()]);
    await expect(intro.locator('video')).toHaveCount(0);
    await expect(intro.locator('picture img')).toBeVisible();
    await expect(intro.getByRole('link', { name: introFilm.continue })).toHaveAttribute(
      'href',
      '#main',
    );
  });

  test('keeps the finished Signature on The Art until the visitor asks to play it', async ({
    page,
  }) => {
    // Regression: the 3 MB mp4 downloaded on every desktop load, and then
    // autoplayed its nearly empty opening frames over the finished still
    // (V165). The still is the resting state; the animation plays on request.
    await page.setViewportSize({ width: 1440, height: 900 });
    const videoRequests: string[] = [];
    await page.route('**/cosmicsignature/*.mp4', (route) => {
      videoRequests.push(route.request().url());
      return route.abort();
    });
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    await page.locator('#art figure').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(videoRequests).toEqual([]);
    await expect(page.locator('#art video')).toHaveCount(0);

    await page.locator('#art').getByRole('button', { name: 'Play the animation' }).click();
    await expect.poll(() => videoRequests.length).toBeGreaterThan(0);
  });

  test('cross-domain links to Protocol Guild and social open in a new tab with rel="noopener"', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const links = await page.locator('footer a[href^="http"]').evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        href: anchor.getAttribute('href') ?? '',
        target: anchor.getAttribute('target'),
        rel: anchor.getAttribute('rel') ?? '',
      })),
    );
    // The footer carries the app's directory too: those links cross to our own
    // app host in the same tab (it is still Cosmic Signature). Every link that
    // leaves Cosmic Signature opens a new tab without an opener.
    const ownHost = (href: string) =>
      /(^|\.)cosmicsignature\.(com|local)$/.test(new URL(href).hostname);
    const thirdParty = links.filter((link) => !ownHost(link.href));
    const appLinks = links.filter((link) => ownHost(link.href));
    expect(thirdParty.map((link) => new URL(link.href).hostname)).toEqual(
      expect.arrayContaining(['protocol-guild.readthedocs.io', 'x.com', 'discord.gg']),
    );
    for (const link of thirdParty) {
      expect(link.target, link.href).toBe('_blank');
      expect(link.rel, link.href).toContain('noopener');
    }
    expect(appLinks.length).toBeGreaterThan(0);
    for (const link of appLinks) expect(link.target, link.href).toBeNull();
  });

  test('reaches the closing band with every plate loaded, none repeated from Anchoring', async ({
    page,
  }) => {
    // Nine Signatures, the three newest anchored; every published image is
    // served from the bundled preview so the check never leaves the machine.
    const tokens = Array.from({ length: 9 }, (_, index) => ({
      TokenId: 60 - index,
      Seed: (60 - index).toString(16).padStart(2, '0').repeat(32),
      RoundNum: 3,
      Staked: index < 3,
      Tx: { TimeStamp: 1_790_000_000 },
    }));
    await page.route('**/api/cosmicgame/cst/list/all/**', (route) =>
      route.fulfill({ json: { CosmicSignatureTokenList: tokens } }),
    );
    await page.route('**/images/new/cosmicsignature/**', (route) =>
      route.fulfill({ path: 'public/images/landing/signature-24.webp', contentType: 'image/webp' }),
    );
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('#landing-closing-heading').scrollIntoViewIfNeeded();

    const band = page.getByTestId('collection-recent');
    const frames = band.getByTestId('art-frame');
    await expect(frames).toHaveCount(6);
    for (const frame of await frames.all()) {
      await expect(frame).toHaveAttribute('data-status', 'loaded', { timeout: 3_000 });
    }
    const hrefs = async (testId: string) =>
      page
        .getByTestId(testId)
        .locator('a[href*="/detail/"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    const anchored = await hrefs('collection-anchored');
    const newest = await hrefs('collection-recent');
    expect(anchored).toHaveLength(3);
    expect(newest.filter((href) => anchored.includes(href))).toEqual([]);
  });

  test('footer language directory links every edition of the home at its public URL', async ({
    page,
  }) => {
    // The home renders under the internal `/landing-site` route (rewritten
    // from `/`), and that is what the prerender sees as its pathname — the
    // directory must still link `/`, `/zh`, … and never leak the internal route.
    for (const path of ['/', '/vi']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const directory = page.locator('footer').getByTestId('language-directory');
      // Every link, folded or not: phones fold the directory behind its heading.
      const hrefs = await directory
        .locator('a[href]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      expect(hrefs).toEqual(
        routing.locales.map((locale) => (locale === routing.defaultLocale ? '/' : `/${locale}`)),
      );
    }
  });

  test('the Hall of Fame links to the cycle explanation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const secondary = page.getByRole('link', { name: /how a cycle works/i });
    await expect(secondary).toHaveAttribute('href', '#cycle');

    await secondary.click();

    const cycleSection = page.locator('#cycle');
    await expect(cycleSection).toBeInViewport({ ratio: 0.01 });
  });

  test('keeps trust claims off the hero and links them to their evidence', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const hero = page.locator('[aria-labelledby="landing-headline"]');
    for (const claim of ['Verified Contracts', 'Audited Contracts', 'Formally Verified']) {
      await expect(hero.getByText(claim)).toHaveCount(0);
    }
    const evidence = page.getByRole('list', { name: 'Check it yourself' });
    for (const [name, path] of [
      ['Contracts', '/contracts'],
      ['Source code', '/code'],
      ['Audits', '/audits'],
      ['Security', '/security'],
    ] as const) {
      await expect(evidence.getByRole('link', { name })).toHaveAttribute(
        'href',
        new RegExp(`${path}$`),
      );
    }
  });

  test('opens on the full-screen seed film and moves focus to the project', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.getByTestId('intro-film');
    await expect(intro).toHaveAccessibleName(introFilm.title);
    await expect(intro.getByText(introFilm.seedTitle, { exact: true })).toBeInViewport();
    await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport();
    await expect(page.getByTestId('hero-art-link')).not.toBeInViewport();
    const poster = intro.locator('picture img');
    await expect(poster).toBeInViewport();
    const rect = await intro.boundingBox();
    expect(rect!.x).toBeCloseTo(0, 0);
    expect(rect!.y).toBeCloseTo(0, 0);
    expect(rect!.width).toBeCloseTo(page.viewportSize()!.width, 0);
    expect(rect!.height).toBeCloseTo(page.viewportSize()!.height, 0);
    expect(await poster.boundingBox()).toEqual(rect);
    expect((await page.getByRole('banner').boundingBox())!.y).toBeCloseTo(rect!.height, 0);
    const enter = intro.getByRole('link', { name: introFilm.continue });
    await enter.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('#landing-headline')).toBeFocused();
    expect(
      await page.locator('#landing-headline').evaluate((el) => el.matches(':focus-visible')),
    ).toBe(true);
    await expect(page.locator('#landing-headline')).toBeInViewport();
    await expect(page.getByRole('banner')).toBeInViewport();
    await expect(page.getByTestId('hero-art-link')).toBeInViewport({ ratio: 0.1 });
    await expect(page.getByTestId('featured-recipient').locator('data')).toHaveCount(3);
    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await expect(intro).toHaveCount(0);
  });

  test('reaches the guide by keyboard immediately after comparing the three views', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#main');
    const hero = page.locator('[aria-labelledby="landing-headline"]');
    const lastView = hero.getByRole('group', { name: 'Choose a view' }).getByRole('button').last();
    await lastView.focus();
    await page.keyboard.press('Space');
    await expect(lastView).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Tab');
    const action = hero.getByRole('link', { name: getLandingContent('en').hero.artCta.label });
    await expect(action).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#landing-art-heading')).toBeFocused();
    await expect(
      page.getByRole('slider', { name: 'Explore the animation timeline' }),
    ).toBeVisible();
  });

  test('opens the FAQ with what a participant does, not with a denial', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const questions = page.locator('#faq summary');
    await expect(questions.first()).toHaveText('What do I actually do as a participant?');
    await expect(questions.nth(1)).toHaveText('What is the art, technically?');
  });

  test('renders every section visibly without JavaScript', async ({ browser }) => {
    // Regression (F056): scroll reveals rendered sections at opacity 0 until
    // hydration; without JavaScript they stayed blank.
    const context = await browser.newContext({
      javaScriptEnabled: false,
      extraHTTPHeaders: LANDING_HEADERS,
    });
    const page = await context.newPage();
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const intro = page.getByTestId('intro-film');
      await expect(intro).toBeInViewport({ ratio: 0.95 });
      await expect(page.getByTestId('hero-art-link')).not.toBeInViewport();
      await expect(page.getByTestId('hero-art-link')).not.toHaveAttribute('aria-keyshortcuts');
      const views = page
        .getByTestId('hero-art-showcase')
        .getByRole('group', { name: 'Choose a view' });
      await expect(views.getByRole('link')).toHaveCount(3);
      await expect(views.getByRole('link', { name: 'Light' })).toHaveAttribute(
        'href',
        /\/detail\/23$/,
      );
      await expect(views.getByRole('link', { name: 'Ink' })).toHaveAttribute(
        'href',
        /\/detail\/23\?ink=image$/,
      );
      await expect(views.getByRole('link', { name: 'Gravity' })).toHaveAttribute(
        'href',
        /\/detail\/23\?gravity=syzygy$/,
      );
      const chapter = getLandingContent('en').art;
      await expect(page.locator('#art input[type="range"]')).toBeHidden();
      const summary = page.locator('#art noscript');
      await expect(summary).toBeVisible();
      // The default text matcher skips noscript nodes even when scripting is off.
      await expect(summary).toHaveText(chapter.description, { useInnerText: true });
      await expect(page.getByText(chapter.playbackHint, { exact: true })).toBeHidden();
      await expect(page.locator('#art a[href="/learn/three-body-nft-art"]')).toBeVisible();
      await expect(page.getByTestId('featured-recipient').locator('data')).toHaveCount(3);
      await expect(page.locator('#hall h3')).toHaveCount(3);
      await expect(page.locator('#hall [role="radiogroup"]')).toBeHidden();
      await expect(intro.locator('picture img')).toBeVisible();
      await expect(intro.locator('video')).toHaveCount(0);
      await expect(intro.getByRole('button')).toHaveCount(0);
      const entry = intro.locator('a[href="#main"]');
      await expect(entry).toHaveAccessibleName(introFilm.skip);
      await entry.click();
      await expect(page).toHaveURL(/#main$/);
      // Native fragment navigation can still be moving when the heading first appears.
      await expect
        .poll(() => intro.evaluate((node) => node.getBoundingClientRect().bottom))
        .toBeLessThanOrEqual(1);
      await expect(page.locator('#landing-headline')).toBeInViewport();
      await expect(page.getByTestId('hero-art-link')).toBeInViewport({ ratio: 0.1 });
      for (const selector of ['#art ol', '#tracks ul', '#faq details', '#cycle ol']) {
        const element = page.locator(selector).first();
        await element.scrollIntoViewIfNeeded();
        await expect(element).toBeVisible();
        expect(await element.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
      }
      // The clock's noscript line stands in for the figures.
      await expect(page.locator('main noscript p')).toContainText(
        'The live clock needs JavaScript.',
      );
      // Controls that need JavaScript are not offered; the links still work.
      for (const name of [/next artwork/i, /previous artwork/i, /play the animation/i]) {
        await expect(page.getByRole('button', { name })).toBeHidden();
      }
      await expect(page.getByTestId('hero-art-link')).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
