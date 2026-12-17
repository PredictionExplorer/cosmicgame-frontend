import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { NAMESPACES } from '../request';
import { routing } from '../routing';

/**
 * Copy rules from docs/design-system.md → Copy that a machine can check.
 *
 * - "Random Walk NFT" is two words in every locale; `RandomWalk` is the
 *   contract's name only.
 * - In English the common noun "gesture" is lower case after the start of a
 *   sentence ("Make a gesture", "ETH and CST gestures"). The named quantities
 *   and roles keep their capitals: Gesture Cost, Gesture Chat, Last Signer
 *   and Last CST Signer.
 *
 * The allowlists hold strings another change still owned when the rules
 * landed. They may only shrink: fix a string, then delete its entry.
 */

type Catalog = { [key: string]: string | Catalog };

function flatten(catalog: Catalog, prefix = ''): [string, string][] {
  return Object.entries(catalog).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );
}

function readCatalog(locale: string, namespace: string): [string, string][] {
  const path = resolve(process.cwd(), 'messages', locale, `${namespace}.json`);
  return flatten(JSON.parse(readFileSync(path, 'utf8')) as Catalog);
}

/** The contract's own name, shown where the contracts are listed. */
const CONTRACT_NAMES = new Set([
  'contracts:entries.randomWalk.name',
  'formats:address.known.randomWalk',
]);

/**
 * Strings (namespace:key, in every locale) that another change was rewriting
 * when the rules landed, left for it to finish.
 */
const RANDOM_WALK_ALLOWLIST = new Set([
  'contracts:entries.randomWalk.description',
  'statistics:anchoringTooltips.rwlkActiveAnchorHolders',
  'statistics:anchoringTooltips.rwlkTotalTokensImprinted',
]);

const CAPITALISED_GESTURE_ALLOWLIST = new Set([
  // Title Case page titles and the tagline, awaiting the sentence-case sweep.
  'meta:shared.defaultOgTitle',
  'meta:statistics.title',
  'meta:howItWorks.title',
  'seo:og.default.alt',
  'seo:og.default.title',
  // The ETH Calibration Window that closes at the first gesture.
  'home:calibration.firstGestureTitle',
]);

/**
 * The coined names that keep their capitals wherever they appear in English
 * (docs/design-system.md → Copy, AGENTS.md → the lexicon): "Cycle Reserve",
 * never "cycle reserve" or "Cycle reserve".
 */
const COINED_TERMS = [
  'Cycle Reserve',
  'Gesture Cost',
  'Public Goods',
  'Outreach Reserve',
  'Anchor Distribution',
  'Endurance Champion',
  'Last Signer',
  'Last CST Signer',
  'Stellar Selection',
  'Signature Allocation',
  'Calibration Window',
] as const;

/** "Cosmic Signature allocation…" names the protocol, not the Signature Allocation. */
const COINED_TERM_EXCEPTIONS: readonly RegExp[] = [/Cosmic Signature allocation/i];

/** A coined name written in lower case or half capitalised. */
function lowercasedCoinedTerms(value: string): string[] {
  const text = COINED_TERM_EXCEPTIONS.reduce(
    (current, pattern) => current.replace(pattern, ''),
    value,
  );
  const found: string[] = [];
  for (const term of COINED_TERMS) {
    const pattern = new RegExp(`(?<![\\w-])${term}(?=s?\\b)(?!-)`, 'gi');
    for (const match of text.matchAll(pattern)) {
      // A verb, not the quantity: "what a gesture costs".
      if (term === 'Gesture Cost' && /^s/.test(text.slice(match.index + term.length))) {
        const before = text.slice(0, match.index);
        if (/\ba $|CST $/.test(before)) continue;
      }
      if (match[0] !== term) found.push(match[0]);
    }
  }
  return found;
}

/** A capitalised common-noun gesture: outside a named quantity. */
function capitalisedGestures(value: string): string[] {
  const found: string[] = [];
  for (const match of value.matchAll(/(?<=[a-z,;:)+] |(?:ETH|CST) )Gestures?\b/g)) {
    const after = value.slice(match.index + match[0].length);
    if (/^(?: Cost| Chat|-Cost)/.test(after)) continue;
    found.push(value.slice(Math.max(0, match.index - 20), match.index + match[0].length));
  }
  return found;
}

/**
 * Words a page name keeps capitalised after its first: the brand, named
 * collections and coined terms, acronyms, and the two legal documents'
 * proper names. Everything else in a page name is sentence case.
 */
const PAGE_NAME_PROPER_WORDS = new Set([
  'Cosmic',
  'Signature',
  'Random',
  'Walk',
  'NFT',
  'NFTs',
  'ETH',
  'CST',
  'FAQ',
  'Public',
  'Goods',
  'Anchor',
  'Distributions',
  'Service',
  'Policy',
]);

/** Page names: every navigation label, the Trust tabs and the site map's title. */
function pageNames(): [string, string][] {
  const nav = readCatalog(routing.defaultLocale, 'nav').filter(([key]) =>
    /^routes\.[^.]+\.label$/.test(key),
  );
  const legal = readCatalog(routing.defaultLocale, 'legal').filter(([key]) =>
    key.startsWith('breadcrumbs.'),
  );
  const siteMap = readCatalog(routing.defaultLocale, 'siteMap').filter(
    ([key]) => key === 'page.title',
  );
  return [
    ...nav.map(([key, value]) => [`nav:${key}`, value] as [string, string]),
    ...legal.map(([key, value]) => [`legal:${key}`, value] as [string, string]),
    ...siteMap.map(([key, value]) => [`siteMap:${key}`, value] as [string, string]),
  ];
}

describe('copy conventions', () => {
  // V360 / V370: "Source code" in the Trust tabs sat beside "Risk Disclosures",
  // and the footer said "Source Code" for the same page.
  it('writes page names in sentence case in English', () => {
    const offenders = pageNames().flatMap(([id, value]) => {
      const capitalised = value
        .split(/\s+/)
        .slice(1)
        .filter((word) => /^[A-Z]/.test(word) && !PAGE_NAME_PROPER_WORDS.has(word));
      return capitalised.length > 0 ? [`${id}: ${value}`] : [];
    });
    expect(pageNames().length).toBeGreaterThan(40);
    expect(offenders).toEqual([]);
  });

  it('spells Random Walk NFT as two words in every locale', () => {
    const offenders: string[] = [];
    for (const locale of routing.locales) {
      for (const namespace of NAMESPACES) {
        for (const [key, value] of readCatalog(locale, namespace)) {
          const id = `${namespace}:${key}`;
          if (!/RandomWalk(?![A-Za-z])/.test(value)) continue;
          if (CONTRACT_NAMES.has(id) || RANDOM_WALK_ALLOWLIST.has(id)) continue;
          offenders.push(`${locale}/${id}: ${value}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('reserves gesture for actions and uses signer for the two roles', () => {
    const oldRole = /\b(?:Last|Final) (?:CST )?Gesture\b|\b(?:last|latest|final) gesturer\b/;
    const stale = NAMESPACES.flatMap((namespace) =>
      readCatalog(routing.defaultLocale, namespace)
        .filter(([, value]) => oldRole.test(value))
        .map(([key]) => `${namespace}:${key}`),
    );
    expect(stale).toEqual([]);
  });

  it('writes the common noun gesture in lower case in English', () => {
    const offenders: string[] = [];
    for (const namespace of NAMESPACES) {
      for (const [key, value] of readCatalog(routing.defaultLocale, namespace)) {
        const id = `${namespace}:${key}`;
        if (CAPITALISED_GESTURE_ALLOWLIST.has(id)) continue;
        for (const hit of capitalisedGestures(value)) offenders.push(`${id}: …${hit}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('recognises a coined name in lower case, but not the protocol or a verb', () => {
    expect(lowercasedCoinedTerms('Where the cycle reserve goes')).toEqual(['cycle reserve']);
    expect(lowercasedCoinedTerms('Last signer and last CST signer')).toEqual([
      'Last signer',
      'last CST signer',
    ]);
    expect(lowercasedCoinedTerms('Cycle reserve split')).toEqual(['Cycle reserve']);
    expect(lowercasedCoinedTerms('Learn about public goods')).toEqual(['public goods']);
    expect(lowercasedCoinedTerms('Cosmic Signature allocation history')).toEqual([]);
    expect(lowercasedCoinedTerms('What a gesture costs')).toEqual([]);
    expect(lowercasedCoinedTerms('Where the Cycle Reserve goes')).toEqual([]);
  });

  it('keeps the capitals of the coined names in English (Cycle Reserve, Public Goods…)', () => {
    const offenders: string[] = [];
    for (const namespace of NAMESPACES) {
      for (const [key, value] of readCatalog(routing.defaultLocale, namespace)) {
        for (const hit of lowercasedCoinedTerms(value))
          offenders.push(`${namespace}:${key}: ${hit}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps every allowlisted string still in need of its fix', () => {
    const english = (id: string) => {
      const [namespace, key] = id.split(':') as [string, string];
      return new Map(readCatalog(routing.defaultLocale, namespace)).get(key) ?? '';
    };
    const stale = [
      ...[...RANDOM_WALK_ALLOWLIST].filter((id) =>
        routing.locales.every((locale) => {
          const [namespace, key] = id.split(':') as [string, string];
          return !/RandomWalk/.test(new Map(readCatalog(locale, namespace)).get(key) ?? '');
        }),
      ),
      ...[...CAPITALISED_GESTURE_ALLOWLIST].filter(
        (id) => capitalisedGestures(english(id)).length === 0,
      ),
    ];
    expect(stale).toEqual([]);
  });
});
