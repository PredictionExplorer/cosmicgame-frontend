import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  DEFAULT_BUDGET_KB,
  DEFAULT_LANDING_BUDGET_KB,
  DEFAULT_READING_BUDGET_KB,
  READING_ROUTES,
  computeGzipKb,
  evaluateBudget,
  getHomeJsFiles,
  getLandingJsFiles,
  getRouteJsFilesFromStats,
  pickHomeAssets,
  pickTurbopackRouteAssets,
  readManifest,
  resolveNextAsset,
} from '../bundle-budget-core';

const HOME_MANIFESTS = [
  path.join('server', 'app', '[locale]', '(app)', 'page_client-reference-manifest.js'),
  path.join('server', 'app', 'page_client-reference-manifest.js'),
];
const HOME_ROUTE_SUFFIXES = ['/app/[locale]/(app)/page', '/app/(app)/page', '/app/page'];

describe('bundle budget core', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(tmpdir(), 'bundle-budget-'));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe('resolveNextAsset', () => {
    it('maps /_next/ asset URLs into the build directory', () => {
      expect(resolveNextAsset('/repo/.next', '/_next/static/chunks/main.js')).toBe(
        path.join('/repo/.next', 'static/chunks/main.js'),
      );
    });

    it('maps bare static paths into the build directory', () => {
      expect(resolveNextAsset('/repo/.next', 'static/chunks/page.js')).toBe(
        path.join('/repo/.next', 'static/chunks/page.js'),
      );
    });
  });

  describe('pickHomeAssets', () => {
    it('returns null when no manifest or home route exists', () => {
      expect(pickHomeAssets(null)).toBeNull();
      expect(pickHomeAssets({ pages: { '/other': ['a.js'] } })).toBeNull();
    });

    it('picks the app-router home route, JS only, deduplicated', () => {
      const assets = pickHomeAssets({
        pages: {
          'app/page': ['static/a.js', 'static/a.js', 'static/styles.css', 'static/b.js'],
        },
      });

      expect(assets).toEqual(['static/a.js', 'static/b.js']);
    });

    it('falls back across known home route keys', () => {
      expect(pickHomeAssets({ pages: { '/': ['static/root.js'] } })).toEqual(['static/root.js']);
      expect(pickHomeAssets({ pages: { '/_app': ['static/legacy.js'] } })).toEqual([
        'static/legacy.js',
      ]);
    });

    it('treats an empty route entry as not found (Turbopack root manifest)', () => {
      expect(pickHomeAssets({ pages: { '/_app': [] } })).toBeNull();
    });
  });

  describe('pickTurbopackRouteAssets', () => {
    it('returns null when the per-route manifest does not exist', () => {
      expect(pickTurbopackRouteAssets(tempDir, HOME_MANIFESTS, HOME_ROUTE_SUFFIXES)).toBeNull();
    });

    it('combines Next 16 shared and app-home client chunks', () => {
      writeFileSync(
        path.join(tempDir, 'build-manifest.json'),
        JSON.stringify({
          pages: { '/_app': [] },
          rootMainFiles: ['static/chunks/runtime.js', 'static/chunks/shared.js'],
        }),
      );
      const routeDir = path.join(tempDir, 'server', 'app', '[locale]', '(app)');
      mkdirSync(routeDir, { recursive: true });
      writeFileSync(
        path.join(routeDir, 'page_client-reference-manifest.js'),
        [
          'globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};',
          `globalThis.__RSC_MANIFEST["/[locale]/(app)/page"] = ${JSON.stringify({
            entryJSFiles: {
              '[project]/app/[locale]/(app)/layout': ['static/chunks/shared.js'],
              '[project]/app/[locale]/(app)/page': [
                'static/chunks/shared.js',
                'static/chunks/home.js',
                'static/chunks/home.css',
              ],
            },
          })};`,
        ].join('\n'),
      );

      expect(pickTurbopackRouteAssets(tempDir, HOME_MANIFESTS, HOME_ROUTE_SUFFIXES)).toEqual([
        'static/chunks/runtime.js',
        'static/chunks/shared.js',
        'static/chunks/home.js',
      ]);
    });

    it('reads rootMainFiles from the per-route build manifest', () => {
      const routeDir = path.join(tempDir, 'server', 'app', 'page');
      mkdirSync(routeDir, { recursive: true });
      writeFileSync(
        path.join(routeDir, 'build-manifest.json'),
        JSON.stringify({
          rootMainFiles: ['static/chunks/main-1.js', 'static/chunks/main-1.js', 'static/x.css'],
        }),
      );

      expect(pickTurbopackRouteAssets(tempDir, HOME_MANIFESTS, HOME_ROUTE_SUFFIXES)).toEqual([
        'static/chunks/main-1.js',
      ]);
    });
  });

  describe('readManifest', () => {
    it('returns null when no manifest file exists', () => {
      expect(readManifest(tempDir)).toBeNull();
    });

    it('reads the app build manifest when present', () => {
      writeFileSync(
        path.join(tempDir, 'app-build-manifest.json'),
        JSON.stringify({ pages: { 'app/page': ['static/x.js'] } }),
      );

      expect(readManifest(tempDir)).toEqual({ pages: { 'app/page': ['static/x.js'] } });
    });
  });

  describe('getHomeJsFiles', () => {
    it('throws a helpful error when there is no build output', async () => {
      await expect(getHomeJsFiles(tempDir)).rejects.toThrow(/Run `npm run build`/);
    });

    it('resolves manifest assets to absolute chunk paths', async () => {
      writeFileSync(
        path.join(tempDir, 'app-build-manifest.json'),
        JSON.stringify({ pages: { 'app/page': ['static/chunks/home.js'] } }),
      );

      await expect(getHomeJsFiles(tempDir)).resolves.toEqual([
        path.join(tempDir, 'static/chunks/home.js'),
      ]);
    });

    it('falls back to the Turbopack per-route manifest when the root manifest is empty', async () => {
      writeFileSync(
        path.join(tempDir, 'build-manifest.json'),
        JSON.stringify({ pages: { '/_app': [] } }),
      );
      const routeDir = path.join(tempDir, 'server', 'app', 'page');
      mkdirSync(routeDir, { recursive: true });
      writeFileSync(
        path.join(routeDir, 'build-manifest.json'),
        JSON.stringify({ rootMainFiles: ['static/chunks/main-1.js'] }),
      );

      await expect(getHomeJsFiles(tempDir)).resolves.toEqual([
        path.join(tempDir, 'static/chunks/main-1.js'),
      ]);
    });
  });

  describe('evaluateBudget', () => {
    it('computes gzip size and passes when within budget', () => {
      const chunk = path.join(tempDir, 'home.js');
      writeFileSync(chunk, 'console.log("cosmic signature");'.repeat(50));

      const result = evaluateBudget([chunk], DEFAULT_BUDGET_KB);

      expect(result.withinBudget).toBe(true);
      expect(result.fileCount).toBe(1);
      expect(result.gzipKb).toBeGreaterThan(0);
      expect(result.gzipKb).toBeCloseTo(computeGzipKb([chunk]), 5);
      expect(result.summary).toMatch(/App home JS gzip: .* \(budget 640 KB\)/);
    });

    it('labels non-default surfaces in the summary', () => {
      const chunk = path.join(tempDir, 'landing.js');
      writeFileSync(chunk, 'export {}');

      const result = evaluateBudget([chunk], DEFAULT_LANDING_BUDGET_KB, 'Landing home');

      expect(result.summary).toMatch(/Landing home JS gzip: /);
    });

    it('fails when the gzip size exceeds the budget', () => {
      const chunk = path.join(tempDir, 'huge.js');
      // Random-ish payload compresses poorly enough to exceed a 1 KB budget.
      writeFileSync(
        chunk,
        Array.from({ length: 4096 }, (_, i) => String((i * 2654435761) % 997)).join(','),
      );

      const result = evaluateBudget([chunk], 1);

      expect(result.withinBudget).toBe(false);
      expect(result.budgetKb).toBe(1);
    });

    it('ignores missing files and throws when none exist', () => {
      const real = path.join(tempDir, 'real.js');
      writeFileSync(real, 'export {}');

      const result = evaluateBudget([real, path.join(tempDir, 'missing.js')], 10);
      expect(result.fileCount).toBe(1);

      expect(() => evaluateBudget([path.join(tempDir, 'missing.js')], 10)).toThrow(
        /Run `npm run build`/,
      );
    });
  });

  it('keeps the ratcheted budgets — raising one deserves a design conversation', () => {
    // Measured after the RES-100 work: app home ~610 KB (wallet stack now
    // lazy); landing ~253 KB once the three.js hero was removed; reading
    // pages ~360 KB once the wallet reads and framer-motion left the shell.
    expect(DEFAULT_BUDGET_KB).toBe(640);
    expect(DEFAULT_LANDING_BUDGET_KB).toBe(270);
    expect(DEFAULT_READING_BUDGET_KB).toBe(380);
  });

  describe('getRouteJsFilesFromStats', () => {
    it('measures both home routes from Next 16.5 diagnostics without evaluating generated code', async () => {
      const nextDir = path.join(tempDir, '.next');
      mkdirSync(path.join(nextDir, 'diagnostics'), { recursive: true });
      writeFileSync(
        path.join(nextDir, 'diagnostics', 'route-bundle-stats.json'),
        JSON.stringify([
          { route: '/[locale]', firstLoadChunkPaths: ['.next/shared.js', '.next/app.js'] },
          {
            route: '/[locale]/landing-site',
            firstLoadChunkPaths: ['.next/shared.js', '.next/public.js', '.next/style.css'],
          },
        ]),
      );
      const shared = path.join(nextDir, 'shared.js');
      expect(await getHomeJsFiles(nextDir)).toEqual([shared, path.join(nextDir, 'app.js')]);
      expect(getLandingJsFiles(nextDir)).toEqual([shared, path.join(nextDir, 'public.js')]);
    });

    it('reads a route’s first-load chunks from the build diagnostics', () => {
      const nextDir = path.join(tempDir, '.next');
      mkdirSync(path.join(nextDir, 'diagnostics'), { recursive: true });
      writeFileSync(
        path.join(nextDir, 'diagnostics', 'route-bundle-stats.json'),
        JSON.stringify([
          {
            route: '/[locale]/terms',
            firstLoadUncompressedJsBytes: 10,
            firstLoadChunkPaths: ['.next/static/chunks/a.js', '.next/static/chunks/b.css'],
          },
        ]),
      );
      expect(getRouteJsFilesFromStats(nextDir, '/[locale]/terms')).toEqual([
        path.join(tempDir, '.next', 'static', 'chunks', 'a.js'),
      ]);
      expect(() => getRouteJsFilesFromStats(nextDir, '/[locale]/privacy')).toThrow(
        /No bundle stats/,
      );
    });

    it('asks for a build when the diagnostics are missing', () => {
      expect(() => getRouteJsFilesFromStats(tempDir, '/[locale]/terms')).toThrow(
        /production build/,
      );
    });

    it('holds only real reading pages to the reading budget', () => {
      for (const route of READING_ROUTES) expect(route).toMatch(/^\/\[locale\]\/[a-z-]+$/);
    });
  });

  describe('directory fallback', () => {
    it('finds page chunks under static/chunks/app when no manifest exists', async () => {
      const appDir = path.join(tempDir, 'static', 'chunks', 'app');
      mkdirSync(appDir, { recursive: true });
      writeFileSync(path.join(appDir, 'page-abc123.js'), 'export {}');
      writeFileSync(path.join(appDir, 'layout-zzz.js'), 'export {}');

      const files = await getHomeJsFiles(tempDir);

      expect(files).toEqual([path.join(appDir, 'page-abc123.js')]);
    });
  });
});
