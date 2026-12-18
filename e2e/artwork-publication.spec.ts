import { expect, test, type Locator, type Page } from '@playwright/test';

import { getPageOverflow } from './mobile-audit-helpers';
import { mockZhQualityApi, qualityRecords } from './zh-quality-mocks';

type Stage = 'queued' | 'rendering' | 'publishing' | 'ready';
const statusPath = '/images/new/cosmicsignature/generation-status.json';
const mediaPath = '/images/new/cosmicsignature/';
const seedOf = (id: number) => id.toString(16).padStart(64, 'a');

/** Keep the clock and the snapshot aligned, even when a test advances several
 * polling intervals. Imprint times are deliberately outside the old one-hour
 * estimate so the progress labels have to come from the actual renderer. */
async function publication(page: Page, initial: Record<number, Stage>, age = 86400) {
  await mockZhQualityApi(page);
  let now = Date.now();
  await page.clock.install({ time: new Date(now) });
  const items = { ...initial };
  const ids = Object.keys(initial).map(Number);
  const tokens = ids.map((id) => ({
    ...qualityRecords.tokenInfo,
    TokenId: id,
    TokenName: 'Studio ' + id,
    Seed: seedOf(id),
    TimeStamp: Math.floor(now / 1000) - age,
    MintTimeStamp: Math.floor(now / 1000) - age,
  }));
  const state = {
    snapshot: 'fresh' as 'fresh' | 'stale' | 'missing',
    unavailable: false,
    documents: 0,
    snapshots: 0,
    missingFiles: new Set<string>(),
    refreshed: new Set<number>(),
  };
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) state.documents++;
  });
  await page.route('**/api/cosmicgame/cst/list/all/**', (route) =>
    route.fulfill({ json: { CosmicSignatureTokenList: tokens } }),
  );
  await page.route('**/api/cosmicgame/cst/info/*', (route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    return route.fulfill({ json: { TokenInfo: tokens.find((token) => token.TokenId === id) } });
  });
  await page.route('**/api/gallery/traits', (route) =>
    route.fulfill({
      json: {
        version: 1,
        total: tokens.length,
        indexed: 0,
        missing: tokens.length,
        partial: false,
        generatedAt: new Date(now).toISOString(),
        entries: [],
      },
    }),
  );
  await page.route('**/metadata/42*', (route) => route.fulfill({ status: 404, json: {} }));

  // Match direct image URLs and the upstream URL inside the Next optimizer.
  // A newly published image stays missing at the original URL to simulate
  // a cached negative response. Only a revalidation URL can recover it.
  await page.route(
    (url) => url.pathname.startsWith(mediaPath) || url.pathname === '/_next/image',
    (route) => {
      const url = new URL(route.request().url());
      const asset = new URL(url.searchParams.get('url') ?? url.href, url);
      if (asset.pathname === statusPath) {
        state.snapshots++;
        if (state.snapshot === 'missing') return route.fulfill({ status: 404, json: {} });
        return route.fulfill({
          headers: { 'cache-control': 'no-store' },
          json: {
            version: 1,
            updatedAt: Math.floor(now / 1000) - (state.snapshot === 'stale' ? 86400 : 0),
            items: Object.fromEntries(ids.map((id) => ['0x' + seedOf(id), items[id]])),
          },
        });
      }
      if (!asset.pathname.startsWith(mediaPath)) return route.fallback();
      const id = ids.find((id) => asset.pathname.startsWith(mediaPath + '0x' + seedOf(id)));
      if (id === undefined || !/\.(webp|png)$/.test(asset.pathname)) {
        return route.fulfill({ status: 404, body: '' });
      }
      if (state.unavailable) return route.fulfill({ status: 500, body: '' });
      const refreshed =
        asset.search.length > 0 ||
        [...url.searchParams.keys()].some((key) => !['url', 'w', 'q'].includes(key));
      if (items[id] !== 'ready' || (initial[id] !== 'ready' && !refreshed)) {
        state.missingFiles.add(asset.pathname);
        return route.fulfill({ status: 404, body: '' });
      }
      if (refreshed) state.refreshed.add(id);
      return route.fulfill({
        path: 'public/images/landing/signature-24.webp',
        contentType: 'image/webp',
      });
    },
  );
  return {
    state,
    async advance(id: number, stage: Stage) {
      items[id] = stage;
      now += 31_000;
      await page.clock.fastForward(31_000);
    },
  };
}

async function expectPlate(container: Locator, status: Stage | 'pending', label: string) {
  const plate = container.getByTestId('generation-plate');
  await expect(plate).toHaveAttribute('data-status', status);
  await expect(plate).toBeVisible();
  await expect(plate).toContainText(label);
  return plate;
}

async function expectPublished(container: Locator) {
  const frame = container.getByTestId('art-frame');
  await expect(frame).toHaveAttribute('data-status', 'loaded');
  const image = frame.locator('img');
  await expect(image).toBeVisible();
  expect(
    await image.evaluate(
      (element: HTMLImageElement) => element.complete && element.naturalWidth > 0,
    ),
  ).toBe(true);
  await expect(container.getByTestId('generation-plate')).toHaveCount(0);
}

async function expectFits(page: Page) {
  const { scrollWidth, viewportWidth } = await getPageOverflow(page);
  expect(scrollWidth).toBeLessThanOrEqual(viewportWidth + 1);
}

test('gallery distinguishes jobs by seed and replaces a pending plate without a reload', async ({
  page,
}) => {
  const { state, advance } = await publication(page, {
    420: 'queued',
    421: 'rendering',
    422: 'publishing',
    423: 'ready',
  });
  await page.goto('/gallery', { waitUntil: 'domcontentloaded' });
  const card = (id: number) =>
    page.locator('[data-testid="signature-card"][data-token-id="' + id + '"]');
  await expectPublished(card(423));
  for (const [id, status, label] of [
    [422, 'publishing', 'Publishing'],
    [421, 'rendering', 'Generating'],
    [420, 'queued', 'In queue'],
  ] as const) {
    await card(id).scrollIntoViewIfNeeded();
    await expectPlate(card(id), status, label);
  }
  await expectFits(page);
  await advance(420, 'ready');
  await expectPublished(card(420));
  expect(state.refreshed.has(420)).toBe(true);
  expect(state.documents).toBe(1);
  await expect(card(420).locator('a[href="/detail/420"]')).toBeVisible();
  await expectFits(page);
});

test('detail follows queued, rendering and publishing to a decoded original in place', async ({
  page,
  isMobile,
}) => {
  const { state, advance } = await publication(page, { 420: 'queued' });
  if (isMobile) await page.setViewportSize({ width: 320, height: 690 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/detail/420', { waitUntil: 'domcontentloaded' });
  const stage = page.getByTestId('artwork-stage');
  await stage.scrollIntoViewIfNeeded();
  const plate = await expectPlate(stage, 'queued', 'In queue');
  expect(state.missingFiles.size).toBe(1);
  const viewer = page.getByTestId('signature-viewer');
  const fullscreen = viewer.getByRole('button', { name: 'Full screen', exact: true });
  const motion = viewer.getByRole('radio', { name: 'In motion', exact: true });
  await expect(fullscreen).toHaveCount(0);
  await expect(motion).toHaveCount(0);
  await expect(plate.locator('svg').first()).toBeVisible();
  await expectFits(page);
  const initial = await stage.boundingBox();
  await advance(420, 'rendering');
  await expectPlate(stage, 'rendering', 'Generating');
  await expect
    .poll(() => plate.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBe(0);
  await advance(420, 'publishing');
  await expectPlate(stage, 'publishing', 'Publishing');
  await advance(420, 'ready');
  await expectPublished(stage);
  expect(state.snapshots).toBeGreaterThanOrEqual(4);
  expect(state.refreshed.has(420)).toBe(true);
  expect(state.documents).toBe(1);
  const current = await stage.boundingBox();
  expect(current!.height).toBeCloseTo(initial!.height, 0);
  expect(current!.width).toBeCloseTo(initial!.width, 0);
  await expect(fullscreen).toBeVisible();
  await expect(fullscreen).toBeEnabled();
  await expect(motion).toBeEnabled();
  await expect(viewer.getByRole('radio', { name: 'Still', exact: true })).toBeChecked();
  await expect(stage.locator('video')).toHaveCount(0);
  await expectFits(page);
});

for (const snapshot of ['missing', 'stale'] as const) {
  test(
    'a ' + snapshot + ' report with missing images does not invent a queue position',
    async ({ page }) => {
      const { state } = await publication(page, { 420: 'rendering' });
      state.snapshot = snapshot;
      await page.goto('/detail/420', { waitUntil: 'domcontentloaded' });
      const stage = page.getByTestId('artwork-stage');
      await stage.scrollIntoViewIfNeeded();
      await expect.poll(() => state.snapshots).toBeGreaterThan(0);
      await expectPlate(stage, 'pending', 'Awaiting artwork');
    },
  );
}

test('a published seed with a genuine server error reports unavailable artwork', async ({
  page,
}) => {
  const { state } = await publication(page, { 420: 'ready' }, 300);
  state.unavailable = true;
  await page.goto('/detail/420', { waitUntil: 'domcontentloaded' });
  const stage = page.getByTestId('artwork-stage');
  await stage.scrollIntoViewIfNeeded();
  await expect.poll(() => state.snapshots).toBeGreaterThan(0);
  await expect(stage.getByTestId('pending-plate')).toContainText('Artwork unavailable');
  await expect(stage.getByTestId('generation-plate')).toHaveCount(0);
});
