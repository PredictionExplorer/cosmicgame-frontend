import { readFileSync } from 'node:fs';

import { expect, test, type Page, type Route } from '@playwright/test';

import { gravityManifest } from '../test-utils/gravity';

import { mockZhQualityApi, qualityRecords } from './zh-quality-mocks';

const root = '/images/new/cosmicsignature/';
const seed = (id: number) => '0x' + id.toString(16).padStart(64, 'a');
const work = (id: number, film: boolean) => ({ id, seed: seed(id), cover: 'horizon', film });

// Use an existing local H.264 clip for real decode and seek. Keep the vendor's
// path and byte-range semantics without depending on the live collection.
const clip = readFileSync('public/images/landing/genesis-portrait.mp4');
async function serveFilm(route: Route) {
  const range = route.request().headers().range;
  const headers = { 'accept-ranges': 'bytes', 'access-control-allow-origin': '*' };
  if (!range) return route.fulfill({ body: clip, contentType: 'video/mp4', headers });
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  const start = Number(match?.[1]);
  const end = match?.[2] ? Math.min(Number(match[2]), clip.length - 1) : clip.length - 1;
  if (!match || start > end)
    return route.fulfill({
      status: 416,
      headers: { ...headers, 'content-range': 'bytes */' + clip.length },
    });
  await route.fulfill({
    status: 206,
    contentType: 'video/mp4',
    body: clip.subarray(start, end + 1),
    headers: { ...headers, 'content-range': 'bytes ' + start + '-' + end + '/' + clip.length },
  });
}

async function gallery(page: Page) {
  await mockZhQualityApi(page);
  const tokens = [0, 47, 98].map((id) => ({
    ...qualityRecords.tokenInfo,
    TokenId: id,
    TokenName: 'Test ' + id,
    Seed: seed(id).slice(2),
  }));
  const state = {
    available: true,
    offline: false,
    documents: 0,
    manifests: [] as string[],
    videos: [] as string[],
  };
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) state.documents++;
  });
  await page.route('**/api/cosmicgame/cst/list/all/**', (route) =>
    route.fulfill({ json: { CosmicSignatureTokenList: tokens } }),
  );
  await page.route('**/api/cosmicgame/cst/info/*', (route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    return route.fulfill({ json: { TokenInfo: tokens.find((row) => row.TokenId === id) } });
  });
  await page.route('**/api/gallery/traits', (route) =>
    route.fulfill({
      json: {
        version: 1,
        total: tokens.length,
        indexed: 0,
        missing: tokens.length,
        partial: false,
        generatedAt: new Date().toISOString(),
        entries: [],
      },
    }),
  );
  await page.route('**/metadata/*', (route) => route.fulfill({ status: 404, json: {} }));
  await page.route('**/_next/image?*', (route) =>
    route.fulfill({ path: 'public/images/landing/signature-24.webp' }),
  );
  await page.route('**/images/new/cosmicsignature/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === root + 'gravity-index.json') {
      // The last work has a valid-looking film under a different identity.
      // A running time alone must never put a play button on a still.
      return route.fulfill({
        json: {
          version: 1,
          algorithm: 'gravity-v1',
          ink: [],
          works: [work(0, state.available), work(47, false), { ...work(98, true), seed: seed(99) }],
          films: {
            [seed(0)]: { gravity: 59 },
            [seed(47)]: { gravity: 58 },
            [seed(98)]: { gravity: 57 },
          },
        },
      });
    }
    if (pathname.endsWith('/metadata/assets.json')) {
      state.manifests.push(pathname);
      if (pathname !== root + seed(0) + '/metadata/assets.json')
        return route.fulfill({ status: 404, json: {} });
      const packet = gravityManifest(0, seed(0));
      if (!state.available)
        return route.fulfill({
          json: {
            ...packet,
            gravity: { ...packet.gravity, film: undefined },
            assets: packet.assets.filter((file) => file.kind === 'image'),
          },
        });
      return route.fulfill({ json: packet });
    }
    if (pathname.endsWith('.mp4')) {
      state.videos.push(pathname);
      if (state.offline) return route.fulfill({ status: 503, body: '' });
      return serveFilm(route);
    }
    if (pathname.endsWith('.webp'))
      return route.fulfill({ path: 'public/images/landing/signature-24.webp' });
    return route.fulfill({ status: 404, json: {} });
  });
  return state;
}

test('Gravity publishes a film in place, matches the seed and keeps pending images available', async ({
  page,
}) => {
  await page.clock.install();
  const state = await gallery(page);
  state.available = false;
  await page.goto('/gallery?edition=gravity', { waitUntil: 'domcontentloaded' });
  const grid = page.getByTestId('gallery-grid');
  await expect(grid.getByTestId('signature-card')).toHaveCount(2);
  await expect(grid.locator('[data-token-id="98"]')).toHaveCount(0);
  await expect(grid.getByTestId('gallery-play-film')).toHaveCount(0);
  await expect(page.getByTestId('gallery-films-only')).toHaveCount(0);
  state.available = true;
  await page.clock.fastForward(300_001);
  const control = page.getByTestId('gallery-films-only');
  await expect(control).toBeVisible();
  await expect(control).toHaveAccessibleName(/Films/);
  await expect(grid.locator('[data-token-id="0"]').getByTestId('gallery-play-film')).toContainText(
    '0:59',
  );
  await expect(grid.locator('[data-token-id="47"]').getByTestId('quick-view-button')).toBeVisible();
  await expect(grid.getByTestId('gallery-play-film')).toHaveCount(1);
  await control.click();
  await expect(page).toHaveURL(/[?&]media=films(?:&|$)/);
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  await expect(grid.getByTestId('signature-card')).toHaveCount(1);
  await expect(grid.locator('[data-token-id="0"]')).toBeVisible();
  await control.click();
  await expect(grid.getByTestId('signature-card')).toHaveCount(2);
  expect(state.documents).toBe(1);
  expect(state.manifests).toEqual([]);
  expect(state.videos).toEqual([]);
});

test('the film link opens the right cut, seeks to the eclipse and releases the decoder on exit', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const state = await gallery(page);
  const path = '/gallery?edition=gravity&media=films';
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  const play = page.getByTestId('gallery-play-film');
  await expect(play).toHaveAccessibleName(/Film.*0:59/);
  if (isMobile) await play.tap();
  else await play.press('Enter');
  const dialog = page.getByTestId('nft-quick-view');
  const player = dialog.getByTestId('gravity-film-video');
  const movie = root + seed(0) + '/videos/web/' + (isMobile ? 'gravity_mobile.mp4' : 'gravity.mp4');
  await expect(player).toBeVisible();
  expect(new URL((await player.getAttribute('src'))!).pathname).toBe(movie);
  await expect(player).toHaveAttribute('preload', 'none');
  await expect(player).toHaveJSProperty('paused', true);
  await expect(dialog.locator('a[href="/detail/0?gravity=film"]')).toBeVisible();
  await expect(dialog.locator('a[href$="/videos/hq/gravity.mp4"]')).toHaveCount(1);
  expect(state.manifests).toEqual([root + seed(0) + '/metadata/assets.json']);
  expect(state.videos).toEqual([]);
  await dialog.getByRole('button', { name: 'Pause at eclipse' }).click();
  await expect
    .poll(() =>
      player.evaluate(
        (v: HTMLVideoElement) =>
          v.paused && !v.seeking && v.readyState >= 2 && Math.floor(v.currentTime * 60),
      ),
    )
    .toBe(158);
  expect(new Set(state.videos)).toEqual(new Set([movie]));
  const old = await player.elementHandle();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect
    .poll(() => old!.evaluate((v: HTMLVideoElement) => v.paused && !v.hasAttribute('src')))
    .toBe(true);
  await old!.dispose();
  if (!isMobile) await expect(play).toBeFocused();
  await expect(page).toHaveURL(path);
});

test('a failed film can be retried in list view without losing the stills', async ({ page }) => {
  const state = await gallery(page);
  state.offline = true;
  await page.goto('/gallery?edition=gravity&view=list', { waitUntil: 'domcontentloaded' });
  const list = page.getByTestId('gallery-list');
  await expect(list.getByTestId('gallery-play-film')).toHaveCount(1);
  await list.getByTestId('gallery-play-film').click();
  const dialog = page.getByTestId('nft-quick-view');
  await expect(dialog.getByText('This view is unavailable.')).toBeVisible();
  const failed = state.videos.length;
  expect(failed).toBeGreaterThan(0);
  state.offline = false;
  await dialog.getByRole('button', { name: 'Try again' }).click();
  const player = dialog.getByTestId('gravity-film-video');
  await expect
    .poll(() => player.evaluate((v: HTMLVideoElement) => v.readyState >= 2 && !v.error))
    .toBe(true);
  expect(state.videos.length).toBeGreaterThan(failed);
  await dialog.getByRole('button', { name: 'Double eclipse', exact: true }).click();
  await expect(player).toHaveCount(0);
  await expect(dialog.locator('a[href="/detail/0?gravity=syzygy"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list.getByTestId('quick-view-button')).toHaveCount(2);
});

test('a shared film link can wait for publication, but never starts playing by itself later', async ({
  page,
}) => {
  await page.clock.install();
  const state = await gallery(page);
  state.available = false;
  const address = '/detail/0?gravity=film';
  await page.goto(address, { waitUntil: 'domcontentloaded' });
  const viewer = page.getByTestId('signature-viewer');
  const rail = viewer.getByTestId('gravity-rail');
  await expect(rail.getByText('The film is still being prepared.')).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Horizon', exact: true })).toBeVisible();
  await expect(viewer.locator('video')).toHaveCount(0);
  const calls = state.manifests.length;
  state.available = true;
  await page.clock.fastForward(60_001);
  const player = viewer.getByTestId('gravity-film-video');
  await expect(player).toBeVisible();
  await expect(player).toHaveJSProperty('autoplay', false);
  await expect(player).toHaveAttribute('preload', 'none');
  await expect(player).toHaveJSProperty('paused', true);
  expect(state.manifests.length).toBeGreaterThan(calls);
  expect(state.videos).toEqual([]);
  expect(state.documents).toBe(1);
  await expect(page).toHaveURL(address);
});
