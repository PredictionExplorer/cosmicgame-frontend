import { expect, test, type Page } from '@playwright/test';

import { mockZhQualityApi, qualityRecords } from './zh-quality-mocks';
import { ZH_ROUTE_FIXTURES } from './zh-route-inventory';

declare global {
  interface Window {
    __sprint8Performance?: {
      cls: number;
      initialCls: number;
      settledAt: number | null;
      longTasks: number;
    };
  }
}

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 800 },
  { name: 'desktop-1440', width: 1_440, height: 1_000 },
] as const;

const CJK_GLYPHS = '中文字体锚定落笔演绎周期';
const COLD_TEXT = `Noto${CJK_GLYPHS}`;

async function renderProbe(page: Page, text: string): Promise<number> {
  return page.evaluate(async (content) => {
    const probe = document.createElement('span');
    probe.id = 'sprint8-cjk-font-probe';
    probe.textContent = content;
    // Inherit the actual page's font-family, including its locale-specific CJK stack.
    probe.style.cssText =
      'position:fixed;left:0;top:0;opacity:0;pointer-events:none;font-size:32px;font-weight:700;line-height:1.4';
    document.body.appendChild(probe);
    const before = probe.getBoundingClientRect().width;
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return Math.abs(probe.getBoundingClientRect().width - before) / before;
  }, text);
}

async function renderedFonts(page: Page) {
  const client = await page.context().newCDPSession(page);
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root } = await client.send('DOM.getDocument');
    const { nodeId } = await client.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '#sprint8-cjk-font-probe',
    });
    return (await client.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
  } finally {
    await client.detach();
  }
}

test.describe('Sprint 8 Chinese font and performance guard', () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.name} uses the approved CJK stack without unstable layout`, async ({
      context,
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        window.__sprint8Performance = {
          cls: 0,
          initialCls: 0,
          settledAt: null,
          longTasks: 0,
        };

        if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const shift = entry as PerformanceEntry & {
                hadRecentInput?: boolean;
                value?: number;
              };
              if (!shift.hadRecentInput) {
                const state = window.__sprint8Performance!;
                // Entries can arrive after a long task. Classify by paint time,
                // including every pre-settle shift in the initial budget.
                if (state.settledAt === null || entry.startTime < state.settledAt) {
                  state.initialCls += shift.value ?? 0;
                } else {
                  state.cls += shift.value ?? 0;
                }
              }
            }
          }).observe({ type: 'layout-shift', buffered: true });
        }

        if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
          new PerformanceObserver((list) => {
            window.__sprint8Performance!.longTasks += list.getEntries().length;
          }).observe({ type: 'longtask', buffered: true });
        }
      });

      const fontResponses: Array<{ url: string; status: number }> = [];
      await page.route(/\.(?:woff2?|ttf)(?:\?|$)/i, async (route) => {
        // Make the fallback frame observable without introducing a heavy
        // synthetic throttling dependency.
        await new Promise((resolve) => setTimeout(resolve, 250));
        await route.continue();
      });
      page.on('response', (response) => {
        if (/\.(?:woff2?|ttf)(?:\?|$)/i.test(response.url())) {
          fontResponses.push({ url: response.url(), status: response.status() });
        }
      });

      await mockZhQualityApi(page);
      const response = await page.goto('/zh', { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);

      const fontWidthShift = await renderProbe(page, COLD_TEXT);
      // The SSR seed may already have the same cycle number. Wait for the
      // browser fixture's gesture count and the related feed/RPC reads to settle.
      const header = page.getByTestId('home-deck-header');
      await expect(header).toContainText(`第 ${ZH_ROUTE_FIXTURES.cycle} 个周期`);
      await expect(header).toContainText(`已落笔 ${qualityRecords.dashboard.CurNumBids} 次`);
      await page.waitForLoadState('networkidle');
      await page.evaluate(async () => {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        window.__sprint8Performance!.settledAt = performance.now();
      });
      await page.waitForTimeout(500);

      const coldFonts = await renderedFonts(page);
      const metrics = await page.evaluate(() => {
        const navigation = performance.getEntriesByType(
          'navigation',
        )[0] as PerformanceNavigationTiming;
        const bodyStyle = getComputedStyle(document.body);
        const heading = [...document.querySelectorAll<HTMLElement>('h1, h2, h3')].find(
          (element) => element.offsetParent !== null && /[\u3400-\u9fff]/.test(element.innerText),
        );
        const headingStyle = heading ? getComputedStyle(heading) : null;
        return {
          settledCls: window.__sprint8Performance?.cls ?? 0,
          initialCls: window.__sprint8Performance?.initialCls ?? 0,
          longTasks: window.__sprint8Performance?.longTasks ?? 0,
          domContentLoadedMs: navigation.domContentLoadedEventEnd,
          bodyFont: bodyStyle.fontFamily,
          notoVariable: getComputedStyle(document.documentElement)
            .getPropertyValue('--font-noto-sc')
            .trim(),
          notoFaces: [...document.fonts]
            .filter((face) => /noto/i.test(face.family))
            .map((face) => ({ family: face.family, status: face.status })),
          headingFound: Boolean(heading),
          headingLetterSpacing: headingStyle?.letterSpacing ?? '',
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });

      // font-display: optional can retain the system fallback for this entire cold
      // navigation after the delayed font misses its first-paint deadline.
      expect(coldFonts.reduce((count, font) => count + font.glyphCount, 0)).toBe(COLD_TEXT.length);
      expect(coldFonts.map((font) => font.familyName).join(',')).not.toMatch(/LastResort/i);
      expect(metrics.bodyFont).toMatch(/Noto Sans SC/);
      expect(metrics.bodyFont).toMatch(/PingFang SC/);
      expect(metrics.bodyFont).toMatch(/Microsoft YaHei/);
      expect(metrics.notoVariable).not.toBe('');
      expect(metrics.notoFaces.some((face) => face.family.includes('Noto Sans SC'))).toBe(true);
      expect(metrics.headingFound).toBe(true);
      expect(['normal', '0px']).toContain(metrics.headingLetterSpacing);
      expect(fontWidthShift).toBeLessThanOrEqual(0.08);
      expect(metrics.settledCls).toBeLessThanOrEqual(0.05);
      expect(metrics.initialCls).toBeLessThanOrEqual(1.25);
      expect(metrics.domContentLoadedMs).toBeLessThan(15_000);
      expect(metrics.longTasks).toBeLessThanOrEqual(20);
      expect(metrics.overflow).toBeLessThanOrEqual(1);

      expect(fontResponses.length, 'expected local webfont responses').toBeGreaterThan(0);
      expect(fontResponses.filter((font) => font.status >= 400)).toEqual([]);

      // Request interception disables Chromium's HTTP cache on the measured
      // page. Warm a separate, un-intercepted page using the real hosted font
      // slices, then inspect the glyphs painted on its next navigation.
      const warm = await context.newPage();
      try {
        await warm.goto('/zh/learn');
        const loaded = await warm.evaluate(async (text) => {
          const family = getComputedStyle(document.documentElement).getPropertyValue(
            '--font-noto-sc',
          );
          const faces = await document.fonts.load(`700 32px ${family}`, text);
          return faces.filter((face) => face.status === 'loaded').length;
        }, CJK_GLYPHS);
        expect(loaded).toBeGreaterThan(0);
        await warm.goto('about:blank');
        await warm.goto('/zh/learn');
        await renderProbe(warm, CJK_GLYPHS);
        const customFaces = (await renderedFonts(warm)).filter(
          (face) => face.isCustomFont && /Noto Sans SC/i.test(face.familyName),
        );
        expect(
          customFaces.reduce((count, face) => count + face.glyphCount, 0),
          'the self-hosted Simplified Chinese face must paint every warm probe glyph',
        ).toBe(CJK_GLYPHS.length);
      } finally {
        await warm.close();
      }
    });
  }
});
