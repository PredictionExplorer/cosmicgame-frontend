import assert from 'node:assert/strict';

import { HALL_SIZE } from '../lib/landing/recipients';

export const LANDING_HOST = 'https://cosmicsignature.com';
export const APP_HOST = 'https://app.cosmicsignature.com';

function valuesIn(root: Element) {
  // Use the exact, locale-independent data values. A sum of the rounded
  // numbers printed on screen can differ even for a correct allocation.
  const figures = root.querySelectorAll<HTMLDataElement>(':scope > div data');
  assert.equal(figures.length, 3, 'Missing allocation figures');
  const [eth, cst, nfts] = [...figures].map((d) => d.value);
  assert(eth && cst && nfts && /^\d+$/.test(nfts), 'Missing allocation figures');
  function units(value: string) {
    assert(/^\d+(\.\d{1,18})?$/.test(value), 'Invalid asset amount');
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole + fraction.padEnd(18, '0'));
  }
  return [units(eth), units(cst), BigInt(nfts)] as const;
}

/** Both the local build gate and the Vercel check inspect the initial HTML, before hydration. */
export function checkHomeDocument(
  doc: Document,
  locale: string,
  prefix: string,
  host: typeof APP_HOST | typeof LANDING_HOST,
  deploymentId?: string,
) {
  if (deploymentId)
    assert.equal(doc.documentElement.dataset.dplId, deploymentId, 'Wrong Vercel deployment');
  assert.equal(doc.documentElement.lang, locale, 'Wrong page language');
  assert.equal(
    doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href,
    host + (prefix || '/'),
    'Wrong canonical URL',
  );
  const main = doc.querySelector('main');
  assert(main && main.querySelector('h1')?.textContent?.trim(), 'Missing home heading');
  if (host === APP_HOST) {
    assert(
      main.querySelector('#make-gesture') && !main.querySelector('#hall'),
      'Expected the Observatory',
    );
    return;
  }
  const app = APP_HOST + prefix;
  assert(main.querySelector(`a[href="${app}"]`), 'Missing localized app link');
  assert(
    main.querySelector(`[data-testid="hero-art-link"][href^="${app}/detail/"] img[src]`),
    'Missing opening artwork',
  );
  const spot = main.querySelector('[data-testid="featured-recipient"]');
  const original = spot?.querySelector(`a[href^="${app}/user/"]`)?.getAttribute('href');
  assert(
    spot && original && /^0x[0-9a-f]{40}$/i.test(original.slice((app + '/user/').length)),
    'Missing original recipient',
  );
  const featured = valuesIn(spot);
  const cards = main.querySelectorAll('#hall ol > li');
  assert.equal(cards.length, HALL_SIZE, 'Missing recipient profiles');
  const seen = new Set<string>();
  const tokens = new Set<string>();
  let prior: bigint | undefined;
  for (const card of cards) {
    const profile = card.querySelector('h3 a')?.getAttribute('href');
    const address = profile?.split('/').at(-1);
    assert(
      address && /^0x[0-9a-f]{40}$/i.test(address) && profile === app + '/user/' + address,
      'Invalid recipient profile',
    );
    assert(!seen.has(address.toLowerCase()), 'Duplicate recipient');
    seen.add(address.toLowerCase());
    const totals = valuesIn(card);
    if (profile === original)
      assert.deepEqual(totals, featured, 'Opening figures disagree with the profile');
    assert(prior === undefined || prior >= totals[0], 'Recipients are not ordered by ETH');
    prior = totals[0];
    const cycles = card.querySelectorAll('details > div');
    assert(cycles.length, 'Missing cycle breakdown');
    const sum = [0n, 0n, 0n];
    const links = new Set<string>();
    for (const cycle of cycles) {
      const link = cycle.querySelector('a')?.getAttribute('href');
      assert(
        link && link.startsWith(app + '/allocation/') && link.endsWith('?wallet=' + address),
        'Wrong cycle or wallet link',
      );
      assert(!links.has(link), 'Duplicate cycle');
      links.add(link);
      const figures = valuesIn(cycle);
      const items = cycle.querySelectorAll<HTMLAnchorElement>(`a[href^="${app}/detail/"]`);
      assert.equal(BigInt(items.length), figures[2], 'Incomplete NFT links');
      for (const item of items) {
        const id = item.href.slice((app + '/detail/').length);
        assert(/^(0|[1-9]\d*)$/.test(id) && !tokens.has(id), 'Invalid or repeated NFT link');
        tokens.add(id);
      }
      figures.forEach((value, i) => {
        sum[i] = sum[i]! + value;
      });
    }
    assert.deepEqual(totals, sum, 'Profile does not reconcile with its cycles');
  }
}
