import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

import { JSDOM } from 'jsdom';

import { routing } from '../i18n/routing';

import { APP_HOST, LANDING_HOST, checkHomeDocument } from './home-check-core';

const live = process.argv.includes('--live');
const deploymentId = process.env.EXPECTED_DEPLOYMENT_ID;

async function check(locale: string, host: typeof APP_HOST | typeof LANDING_HOST) {
  const prefix = locale === routing.defaultLocale ? '' : '/' + locale;
  const url = host + (prefix || '/');
  // Public domains only. Never follow an unexpected redirect or fetch an event-supplied URL.
  async function fetchHtml() {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
      throw new Error('Unexpected HTTP response ' + response.status);
    return response.text();
  }
  for (let attempt = 0; ; attempt++) {
    try {
      const html = live
        ? await fetchHtml()
        : await readFile(`.next/server/app/${locale}/landing-site.html`, 'utf8');
      const dom = new JSDOM(html);
      try {
        checkHomeDocument(
          dom.window.document,
          locale,
          prefix,
          host,
          live ? deploymentId : undefined,
        );
      } finally {
        dom.window.close();
      }
      return;
    } catch (error) {
      if (!live || attempt >= 3)
        throw new Error(url + ' — ' + (error instanceof Error ? error.message : String(error)));
      // The two aliases and their edge caches can converge at different times.
      await delay(3_000 * 2 ** attempt);
    }
  }
}

async function main() {
  if (live && !/^dpl_[a-zA-Z0-9]+$/.test(deploymentId ?? ''))
    throw new Error('Set EXPECTED_DEPLOYMENT_ID to the production deployment ID');
  // CI's plain build has no wallet settings. The configured app is exercised
  // by Playwright before merge and on the public origin after release.
  const hosts = live ? ([LANDING_HOST, APP_HOST] as const) : ([LANDING_HOST] as const);
  for (const locale of routing.locales) {
    await Promise.all(hosts.map((host) => check(locale, host)));
    process.stdout.write(
      ['Verified', locale, ...hosts, live ? deploymentId : '(prerender)'].join(' ') + '\n',
    );
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
