import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

import { JSDOM } from 'jsdom';

import { routing } from '../i18n/routing';

import { APP_HOST, LANDING_HOST, checkHomeDocument } from './home-check-core';

const live = process.argv.includes('--live');
const deploymentId = process.env.EXPECTED_DEPLOYMENT_ID;

async function verify(label: string, inspect: () => Promise<void>) {
  for (let attempt = 0; ; attempt++) {
    try {
      await inspect();
      return;
    } catch (error) {
      if (!live || attempt >= 3)
        throw new Error(label + ' — ' + (error instanceof Error ? error.message : String(error)));
      // The two aliases and their edge caches can converge at different times.
      await delay(3_000 * 2 ** attempt);
    }
  }
}

/** Verify both cuts are seekable without downloading the film on every release. */
async function checkFilmFile(name: string) {
  const path = '/images/landing/genesis-' + name;
  const local = await readFile('public' + path);
  const video = name.endsWith('.mp4');
  const magic = video ? local.toString('ascii', 4, 8) : local.toString('ascii', 8, 12);
  if (local.length < 32 || magic !== (video ? 'ftyp' : 'WEBP'))
    throw new Error('Invalid media ' + path);
  if (!live) return;

  const url = LANDING_HOST + path;
  await verify(url, async () => {
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(12_000),
      headers: { Range: 'bytes=0-31' },
    });
    if (
      response.status !== 206 ||
      response.headers.get('content-range') !== 'bytes 0-31/' + local.length ||
      response.headers.get('content-type')?.split(';')[0] !== (video ? 'video/mp4' : 'image/webp')
    ) {
      await response.body?.cancel();
      throw new Error('Unexpected media response ' + response.status);
    }
    if (!local.subarray(0, 32).equals(new Uint8Array(await response.arrayBuffer())))
      throw new Error('Unexpected media header');
  });
}

async function check(locale: string, host: typeof APP_HOST | typeof LANDING_HOST) {
  const prefix = locale === routing.defaultLocale ? '' : '/' + locale;
  const url = host + (prefix || '/');
  const file = host === LANDING_HOST ? `${locale}/landing-site.html` : `${locale}.html`;
  // Public domains only. Never follow an unexpected redirect or fetch an event-supplied URL.
  async function fetchHtml() {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
      throw new Error('Unexpected HTTP response ' + response.status);
    return response.text();
  }
  await verify(url, async () => {
    const html = live ? await fetchHtml() : await readFile(`.next/server/app/${file}`, 'utf8');
    const dom = new JSDOM(html);
    try {
      checkHomeDocument(dom.window.document, locale, prefix, host, live ? deploymentId : undefined);
    } finally {
      dom.window.close();
    }
  });
}

async function main() {
  if (live && !/^dpl_[a-zA-Z0-9]+$/.test(deploymentId ?? ''))
    throw new Error('Set EXPECTED_DEPLOYMENT_ID to the production deployment ID');
  await Promise.all(['wide.webp', 'portrait.webp', 'wide.mp4', 'portrait.mp4'].map(checkFilmFile));
  process.stdout.write('Verified the opening posters and films in both orientations\n');
  const hosts = [LANDING_HOST, APP_HOST] as const;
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
