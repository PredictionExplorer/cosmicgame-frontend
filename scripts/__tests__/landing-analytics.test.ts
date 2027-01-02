import { advance, MILESTONES, type Milestone } from '../../lib/landing/milestones';
import { aggregatePath, readCounts, rate, tableRows } from '../landing-analytics-core';
import { renderReport } from '../landing-analytics-report';

describe('private landing report', () => {
  it('only queries production milestones and validates language filters', () => {
    const start = new Date('2027-01-01T00:00Z');
    const end = new Date('2027-01-08T00:00Z');
    const path = aggregatePath('project', 'team', start, end, 'zh-HK');
    const query = new URL(path, 'https://api.vercel.com').searchParams;
    expect(query.get('by')).toBe('eventName');
    expect(query.get('filter')).toBe(
      "environment eq 'production' and startswith(eventName,'CS ') and eventData/locale eq 'zh-HK'",
    );
    expect(() => aggregatePath('project', 'team', start, end, "' or true")).toThrow(
      'Invalid language',
    );
  });
  it('uses provider visitor estimates separately from counts and never infers an ordered path from totals', () => {
    const counts = readCounts({
      data: [
        { eventName: MILESTONES.visit, visitors: 91, count: 120 },
        { eventName: MILESTONES.watched, visitors: 51, count: 57 },
        { eventName: MILESTONES.art, visitors: 54, count: 63 },
        { eventName: MILESTONES.deep, visitors: 12, count: 17 },
        { eventName: MILESTONES.filmArt, visitors: 18, count: 19 },
        { eventName: 'QA Landing', visitors: 5, count: 36 },
      ],
    });
    expect(counts.filmArtDeep).toEqual({ count: 0, visitors: 0 });
    const rows = tableRows(counts);
    expect(rows[2]).toMatchObject({ visitors: 18, count: 19, share: '15.8%', conversion: '33.3%' });
    expect(rows.map((x) => x.key).sort()).toEqual(Object.keys(MILESTONES).sort());
    expect(new Set(Object.values(MILESTONES)).size).toBe(rows.length);
    expect(rows.at(-1)?.conversion).toBe('—');
  });
  it('renders every distinct stage of a real ordered sequence exactly once', () => {
    const seen = new Set<Milestone>();
    const path = (['visit', 'start', 'watched', 'art', 'art', 'open', 'deep'] as const).flatMap(
      (signal) => advance(seen, signal),
    );
    const counts = readCounts({
      data: path.map((key) => ({ eventName: MILESTONES[key], count: 1, visitors: 1 })),
    });
    expect(
      tableRows(counts)
        .slice(0, 5)
        .every((row) => row.count === 1 && row.share === '100%'),
    ).toBe(true);
    const html = renderReport(counts, '<script>Injected</script>');
    expect(html).toContain('1 of 1 visits completed the path (100%)');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('VERCEL_TOKEN');
  });
  it('distinguishes missing data, a window boundary and a real zero conversion', () => {
    expect(rate(0, 0)).toBe('—');
    expect(rate(1, 0)).toBe('—');
    expect(rate(6, 4)).toBe('—');
    expect(rate(0, 50)).toBe('0%');
    expect(rate(1, 30000)).toBe('<0.1%');
    const html = renderReport(readCounts({ data: [] }), 'Current week');
    expect(html).toContain('No homepage visits recorded');
    expect(html).not.toMatch(/NaN|Infinity/);
  });
  it.each([
    null,
    {},
    { error: 'denied' },
    { data: [null] },
    { data: [{ eventName: 'x', count: 1, visitors: 4 }] },
    {
      data: [
        { eventName: 'x', count: 2, visitors: 1 },
        { eventName: 'x', count: 2, visitors: 1 },
      ],
    },
  ])('rejects invalid responses rather than reporting zero', (answer) => {
    expect(() => readCounts(answer)).toThrow();
  });
});
