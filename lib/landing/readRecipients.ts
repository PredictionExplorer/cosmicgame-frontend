import { CACHE_WINDOW } from '@/lib/cacheWindow';
import { apiBaseUrls, getApiBase } from '@/lib/serverRotation';
import { assertApiBody } from '@/services/api/payload';

import archive from './arbitrum-credits.json';
import {
  buildRecipientReport,
  groupCredits,
  type CycleCredit,
  type RecipientReport,
} from './recipients';

/**
 * Arbitrum One, cycles 0–3, cross-checked against both public indexers and
 * /api/v2/cosmicgame/rounds/{cycle}/prizes on 2027-01-01. Generated with
 * groupCredits over prizes/history/global/0/500 (217 rows). Preserve the
 * historical range on an outage and in previews backed by test networks.
 */
export const archivedReport = buildRecipientReport(archive as Record<string, CycleCredit[]>);

const imprintCount = (report: RecipientReport) =>
  report.recipients.reduce((sum, r) => sum + r.nfts, 0);
const PAGE_SIZE = 500;
const HISTORY_PATH = 'prizes/history/global'; // lexicon-allow-backend-type

/**
 * The indexer returns newest first. Pin all pages to one server, bound the
 * whole read, and check coverage against the cycle and imprint counters.
 * The page is statically rendered and revalidated, so browsers never need
 * to download or total the global ledger.
 */
async function fromIndexer(base: string): Promise<RecipientReport> {
  const signal = AbortSignal.timeout(3_000);
  async function read(path: string) {
    const response = await fetch(`${base}/${path}`, {
      signal,
      next: { revalidate: CACHE_WINDOW.live },
    });
    if (!response.ok) throw new Error('Allocation history unavailable');
    const body: unknown = await response.json();
    assertApiBody(body);
    return body as Record<string, unknown>;
  }

  const dashboard = await read('statistics/dashboard');
  const current = dashboard.CurRoundNum;
  const imprints = (dashboard.MainStats as { NumCSTokenMints?: number })?.NumCSTokenMints;
  if (
    typeof current !== 'number' ||
    !Number.isSafeInteger(current) ||
    current <= archivedReport.through ||
    typeof imprints !== 'number' ||
    !Number.isSafeInteger(imprints) ||
    imprints < imprintCount(archivedReport)
  )
    throw new Error('Incomplete indexer counters');

  const rows: unknown[] = [];
  const starts = new Set<string>();
  for (;;) {
    const page = await read(`${HISTORY_PATH}/${rows.length}/${PAGE_SIZE}`);
    const entries = page.GlobalPrizeHistory;
    if (!Array.isArray(entries) || entries.length > PAGE_SIZE)
      throw new Error('Invalid history page');
    // Protect against a mirror that ignores the offset and keeps serving
    // the same page, even if every response is already in the Next cache.
    const start = JSON.stringify(entries[0]);
    if (starts.has(start)) throw new Error('Repeated history page');
    starts.add(start);
    rows.push(...entries);
    if (entries.length < PAGE_SIZE) break;
  }

  const report = buildRecipientReport(groupCredits(rows));
  if (report.through !== current - 1 || imprintCount(report) !== imprints)
    throw new Error('Incomplete indexer history');
  return report;
}

export async function readRecipients(): Promise<RecipientReport> {
  if (process.env.NEXT_PUBLIC_NETWORK !== 'mainnet') return archivedReport;
  const first = getApiBase();
  for (const base of new Set([first, ...apiBaseUrls])) {
    if (!base) continue;
    try {
      return await fromIndexer(base);
    } catch {
      // A mirror can still give us the whole record. Never splice two reads.
    }
  }
  return archivedReport;
}
