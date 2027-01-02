import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { routing } from '../i18n/routing';

import { aggregatePath, readCounts, tableRows } from './landing-analytics-core';
import { renderReport } from './landing-analytics-report';

// Public deployment identifiers, never credentials. The CLI reads its own
// login, or a short-lived bearer token can be supplied in the environment.
const projectId = 'prj_tSbqAmlNdIDbjBa0cqwz4rDL6W3J';
const teamId = 'team_bz7XOKg6UFcqyMMXhqXuMnzN';

async function query(path: string): Promise<unknown> {
  if (process.env.VERCEL_TOKEN) {
    const response = await fetch('https://api.vercel.com' + path, {
      headers: { Authorization: 'Bearer ' + process.env.VERCEL_TOKEN },
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw Error('Vercel Web Analytics returned HTTP ' + response.status);
    return response.json();
  }
  const args = ['api', path, '--method', 'GET', '--scope', 'randomwalknft'];
  const options = {
    encoding: 'utf8',
    timeout: 60000,
    cwd: tmpdir(),
    env: { ...process.env, VERCEL_TELEMETRY_DISABLED: '1' },
  } as const;
  let result = spawnSync('vercel', args, options);
  if ((result.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') {
    result = spawnSync(
      'npm',
      ['exec', '--yes', '--package=vercel@69.12.0', '--', 'vercel', ...args],
      options,
    );
  }
  if (result.error || result.status !== 0)
    throw Error('Could not read Web Analytics. Check the Vercel CLI login and project access.');
  return JSON.parse(result.stdout);
}

async function main() {
  const { values } = parseArgs({
    options: { days: { type: 'string', default: '7' }, locale: { type: 'string' } },
  });
  const days = Number(values.days);
  if (!Number.isInteger(days) || days < 1 || days > 365)
    throw Error('Choose a whole number of days from 1 through 365.');
  const locale = values.locale;
  if (locale && !routing.locales.some((code) => code === locale))
    throw Error('Unknown locale. Use ' + routing.locales.join(', ') + '.');
  const end = new Date();
  const start = new Date(end);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() + 1 - days);
  const counts = readCounts(await query(aggregatePath(projectId, teamId, start, end, locale)));
  const title =
    start.toISOString().slice(0, 10) +
    ' – ' +
    end.toISOString().slice(0, 16).replace('T', ' ') +
    ' UTC · ' +
    (locale || 'All languages');
  const folder = resolve('output/landing-analytics');
  mkdirSync(folder, { recursive: true });
  const path = resolve(folder, 'index.html');
  writeFileSync(path, renderReport(counts, title), { mode: 0o600 });
  writeFileSync(
    resolve(folder, 'counts.json'),
    JSON.stringify({ start, end, locale: locale || null, counts }, null, 2) + '\n',
    { mode: 0o600 },
  );
  const lines = [
    ['Milestone', 'Visitors', 'Visits', 'Of visits', 'From prior'],
    ...tableRows(counts).map((r) => [
      r.label,
      String(r.visitors),
      String(r.count),
      r.share,
      r.conversion,
    ]),
  ];
  process.stdout.write(
    title +
      '\n' +
      lines
        .map(([label, ...values]) => label!.padEnd(50) + values.map((v) => v.padStart(12)).join(''))
        .join('\n') +
      '\nPrivate report saved to ' +
      path +
      '\n',
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof SyntaxError
      ? 'Invalid analytics response.'
      : error instanceof Error
        ? error.message
        : 'Could not generate report.',
  );
  process.exitCode = 1;
});
