import { MILESTONES, type Milestone } from '../lib/landing/milestones';

type Count = { count: number; visitors: number };
export type LandingCounts = Record<Milestone, Count>;

const names = Object.keys(MILESTONES) as Milestone[];

export const steps = ['visit', 'watched', 'filmArt', 'filmArtOpen', 'filmArtDeep'] as const;
export const activity = [
  'start',
  'almost',
  'skip',
  'art',
  'process',
  'open',
  'deep',
  'artOpen',
  'artDeep',
] as const;

export const labels: Record<Milestone, string> = {
  visit: 'Reached the homepage',
  watched: 'Watched at least half the film',
  filmArt: 'Then interacted with an NFT',
  filmArtOpen: 'Then opened a guide or white paper',
  filmArtDeep: 'Then qualified as a deep read',
  start: 'Started the film',
  almost: 'Watched at least 90% of the film',
  skip: 'Selected “Skip film”',
  art: 'Interacted with an NFT',
  process: 'Selected “How it’s made”',
  open: 'Opened a guide or white paper',
  deep: 'Qualified as a deep read',
  artOpen: 'Opened a reading page after an NFT interaction',
  artDeep: 'Read in depth after an NFT interaction',
};

export function aggregatePath(
  projectId: string,
  teamId: string,
  start: Date,
  end: Date,
  locale?: string,
) {
  if (locale && !/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(locale)) throw Error('Invalid language code');
  const query = new URLSearchParams({
    projectId,
    teamId,
    since: start.toISOString(),
    until: end.toISOString(),
    by: 'eventName',
    limit: '100',
    filter:
      "environment eq 'production' and startswith(eventName,'CS ')" +
      (locale ? " and eventData/locale eq '" + locale + "'" : ''),
  });
  return '/v1/query/web-analytics/events/aggregate?' + query;
}

/** Never substitute a row of zeros for an error response. Only accept the
 * provider's aggregate per name. Summing daily visitors can double-count them. */
export function readCounts(value: unknown): LandingCounts {
  if (!value || typeof value !== 'object' || !('data' in value) || !Array.isArray(value.data))
    throw Error('Expected event aggregates from Vercel');
  const byName = new Map<string, Count>();
  for (const row of value.data) {
    if (
      !row ||
      typeof row.eventName !== 'string' ||
      !Number.isSafeInteger(row.count) ||
      row.count < 0 ||
      !Number.isSafeInteger(row.visitors) ||
      row.visitors < 0 ||
      row.visitors > row.count ||
      byName.has(row.eventName)
    )
      throw Error('Invalid event counts from Vercel');
    byName.set(row.eventName, { count: row.count, visitors: row.visitors });
  }
  return Object.fromEntries(
    names.map((key) => [key, byName.get(MILESTONES[key]) ?? { count: 0, visitors: 0 }]),
  ) as LandingCounts;
}

/** A reporting window can cut across an ongoing visit. Avoid a misleading
 * rate when the denominator is missing or the numerator is larger. */
export function rate(n: number, total: number): string {
  if (total <= 0 || n > total) return '—';
  const percent = (100 * n) / total;
  if (n > 0 && percent < 0.1) return '<0.1%';
  return percent.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
}

export function tableRows(counts: LandingCounts) {
  return [...steps, ...activity].map((key) => {
    const index = steps.findIndex((k) => k === key);
    const previous = index > 0 ? steps[index - 1] : undefined;
    return {
      key,
      label: labels[key],
      ...counts[key],
      share: rate(counts[key].count, counts.visit.count),
      conversion: previous ? rate(counts[key].count, counts[previous].count) : '—',
    };
  });
}
