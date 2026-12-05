import { expect, test, type Request } from '@playwright/test';

import { switchLanguage } from './locale-smoke';
import { dismissOpenTooltips, openTooltip } from './tooltip-helpers';
import { mockZhQualityApi } from './zh-quality-mocks';
import { ZH_ROUTE_FIXTURES } from './zh-route-inventory';

/** A single JSON-RPC call a request carries, or null. */
function jsonRpcCall(request: Request): { id?: number; method?: string } | null {
  if (request.method() !== 'POST') return null;
  try {
    return request.postDataJSON() as { id?: number; method?: string } | null;
  } catch {
    return null;
  }
}

const LANDING_HEADERS = { 'X-Forwarded-Host': 'cosmicsignature.com' };
const { cycle, gestureId, learnSlug } = ZH_ROUTE_FIXTURES;

test.describe('Sprint 8 deterministic Chinese journeys', () => {
  test.beforeEach(async ({ page }) => {
    await mockZhQualityApi(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('moves from the gesture console through cycle and gesture details', async ({ page }) => {
    await page.goto('/zh', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
    await expect(
      page
        .locator(
          '[data-testid="gesture-price-strip"]:visible, [data-testid="gesture-panel"]:visible',
        )
        .getByText('落笔方式')
        .first(),
    ).toBeVisible();

    const timer = page.getByRole('timer').first();
    await expect(timer).toHaveAccessibleName(/周期|收官|倒计时/);
    await expect(timer.getByText('小时', { exact: true })).toBeVisible();
    await expect(timer.getByText('分', { exact: true })).toBeVisible();
    await expect(timer.getByText('秒', { exact: true })).toBeVisible();

    const tooltipTrigger = page
      .locator(
        ':is(button, [role="button"])[aria-label^="更多信息"]:visible, :is(button, [role="button"])[aria-label^="查看“"]:visible, button[aria-label^="说明“"]:visible',
      )
      .first();
    // The server-rendered control can receive focus before its event handler is attached.
    await expect(async () => {
      await openTooltip(tooltipTrigger);
      await expect(page.getByRole('tooltip').first()).toContainText(/[\u3400-\u9fff]/, {
        timeout: 2_000,
      });
    }).toPass({ timeout: 15_000 });
    await dismissOpenTooltips(page);

    await page.locator('a[href="/zh/current-cycle"]:visible').first().click();
    await expect(page).toHaveURL(/\/zh\/current-cycle$/);
    await expect(page.getByText('落笔总次数', { exact: true }).first()).toBeVisible();

    await page.goto(`/zh/gesture/${gestureId}`, { waitUntil: 'domcontentloaded' });
    // The quality mock carries no cycle position, so the H1 names the record by its id.
    await expect(
      page.getByRole('heading', { level: 1, name: `落笔记录 ${gestureId}`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('heading', { level: 2, name: '记录', exact: true }),
    ).toBeVisible();
  });

  test('keeps the anchoring journey localized without a wallet write', async ({ page }) => {
    await page.goto('/zh/anchoring', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '锚定运作原理' })).toBeVisible();
    await expect(page.getByText('开始锚定', { exact: true })).toBeVisible();

    const trigger = page
      .locator(
        ':is(button, [role="button"])[aria-label^="更多信息"]:visible, :is(button, [role="button"])[aria-label^="查看“"]:visible, button[aria-label^="说明“"]:visible',
      )
      .first();
    // The first explained label is a header figure's, which opens on a tap or a
    // click; one that lands before hydration is dropped, so open until it shows.
    await expect(async () => {
      await openTooltip(trigger);
      await expect(page.getByRole('tooltip').first()).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByRole('tooltip').first()).toContainText(/锚定|派发|NFT/);
    await dismissOpenTooltips(page);

    await page.locator('a[href="/zh/my-anchors"]:visible').first().click();
    await expect(page).toHaveURL(/\/zh\/my-anchors$/);
    await expect(page.getByText('连接钱包，管理你的锚定', { exact: true })).toBeVisible();
  });

  test('supports Chinese FAQ search and hash deep links', async ({ page }) => {
    await page.goto('/zh/faq', { waitUntil: 'domcontentloaded' });
    const search = page.getByRole('searchbox', { name: '搜索常见问题' });
    // A query typed before hydration is not seen by the page: type until it counts.
    await expect(async () => {
      await search.fill('');
      await search.fill('锚定');
      await expect(page.getByText(/共 67 个问题，当前显示 \d+ 个/)).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: '锚定如何运作？', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '清除搜索' })).toBeVisible();

    await page.goto('/zh/faq#main-allocation', { waitUntil: 'domcontentloaded' });
    const question = page.getByRole('button', { name: '什么是签名分配？', exact: true });
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#main-allocation')).toBeAttached();
  });

  test('round-trips a dynamic Learn route and preserves cross-host Chinese links', async ({
    context,
    page,
  }) => {
    await context.setExtraHTTPHeaders(LANDING_HEADERS);
    await page.goto(`/zh/learn/${learnSlug}`, { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', { level: 1, name: '什么是 Cosmic Signature？' }),
    ).toBeVisible();

    const productLinks = page.locator(
      'a[href*="app.cosmicsignature.com"], a[href*="app.cosmicsignature.local"]',
    );
    expect(await productLinks.count()).toBeGreaterThan(0);
    for (const href of await productLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    )) {
      expect(new URL(href).pathname).toMatch(/^\/zh(?:\/|$)/);
    }

    await switchLanguage(page, '语言', 'English');
    await page.waitForURL((url) => url.pathname === `/learn/${learnSlug}`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await switchLanguage(page, 'Language', '简体中文');
    await page.waitForURL((url) => url.pathname === `/zh/learn/${learnSlug}`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
  });

  test('navigates from a localized data list to deterministic cycle details', async ({ page }) => {
    await page.goto('/zh/allocation', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('分配名录', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('table', { name: '已收官周期' })).toBeVisible();

    const cycleLink = page.locator(`a[href="/zh/allocation/${cycle}"]:visible`).first();
    await expect(cycleLink).toBeVisible();
    await cycleLink.click();
    await expect(page).toHaveURL(new RegExp(`/zh/allocation/${cycle}$`));
    await expect(page.getByRole('heading', { level: 1, name: `第 ${cycle} 个周期` })).toBeVisible();
  });

  test('validates contribution and outreach forms without live-chain writes', async ({ page }) => {
    await page.goto('/zh/eth-contribution', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1, name: '直接 ETH 贡献' })).toBeVisible();
    // The ledger's heading (its summary counts the same records under the same words).
    await expect(page.getByRole('heading', { name: '贡献记录', exact: true })).toBeVisible();
    await expect(page.getByLabel('金额（ETH）')).toHaveCount(0);

    await page.goto('/zh/internal/cst-outreach-transfer', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'CST 推广转账' })).toBeVisible();
    await expect(page.getByText('未连接钱包', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '转出 CST' })).toHaveCount(0);
  });

  test('renders a localized success toast through a safe mocked flow', async ({
    page,
    context,
  }) => {
    // Without a share sheet the cycle's share button copies its link, and confirms only a copy
    // that happened.
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.goto(`/zh/allocation/${cycle}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: '复制链接' }).click();
    await expect(
      page.locator('[data-sonner-toast]').filter({ hasText: '链接已复制' }),
    ).toBeVisible();
  });

  // This journey once checked the localized error toast of a forward without a wallet.
  // The page no longer offers that dead button, so there is no error toast to check here.
  test('offers a wallet connection instead of a dead Public Goods forward', async ({ page }) => {
    // The vault holds ETH, but with no wallet the page offers to connect instead of a
    // forward button that could only fail with a toast. Whether it holds ETH is read
    // from the chain (the indexer lags a forward), so that one call is answered here.
    await page.route('**/*', async (route) => {
      const call = jsonRpcCall(route.request());
      if (call?.method !== 'eth_getBalance') return route.fallback();
      // 1.5 ETH.
      return route.fulfill({ json: { jsonrpc: '2.0', id: call.id, result: '0x14d1120d7b160000' } });
    });
    await page.goto('/zh/contracts', { waitUntil: 'domcontentloaded' });
    const publicGoods = page.locator('section[aria-labelledby="public-goods-heading"]');
    await expect(publicGoods.getByRole('button', { name: '连接钱包' })).toBeVisible();
    await expect(publicGoods.getByRole('button', { name: '转拨给 Protocol Guild' })).toHaveCount(0);
  });
});
