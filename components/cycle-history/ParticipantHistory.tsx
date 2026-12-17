'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQueries } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { AddressChip } from '@/components/ui/address-chip';
import { SectionHeader } from '@/components/ui/section-header';
import { OrbitMark } from '@/components/ui/orbit-mark';
import { Duration } from '@/components/ui/duration';
import { Skeleton } from '@/components/ui/skeleton';
import { participantAddress } from '@/components/winnings/participantAddress';
import { historicalGestureOptions } from '@/hooks/useHistoricalGestures';
import { useWalletResults } from '@/hooks/useWalletResults';
import { useFormat } from '@/hooks/useFormat';
import {
  cycleHref,
  participantHref,
  participationStats,
  roleHref,
} from '@/lib/cycle-history/summary';
import { buildTimeline, type CycleTimeline } from '@/lib/cycle-history/timeline';
import { sumResults, type WalletCycleResult, type ResultTrack } from '@/lib/cycle-history/results';
import type { RoundInfo } from '@/services/api/types';
import { isZeroAddress, formatId } from '@/utils/format';
import { cn } from '@/lib/utils';

import { CyclePortrait } from './explorer/CyclePortrait';
import { ResultAmountsLine } from './results/WalletResultStrip';
import { ParticipantCollection } from './Artwork';
import styles from './History.module.css';

const sourceLabels = {
  signature: 'sources.signature',
  chrono: 'sources.chronoWarrior',
  endurance: 'sources.enduranceChampion',
  finalCst: 'sources.finalCstGesture',
  stellar: 'sources.stellarSelection',
  anchored: 'sourceTags.anchoredStellarSelection',
  anchor: 'sources.anchorDistribution',
} as const satisfies Record<ResultTrack, string>;

function Allocations({ results, address }: { results: WalletCycleResult[]; address: string }) {
  const tables = useTranslations('tables.recipientHistory');
  const t = useTranslations('allocation');
  const amounts = sumResults(results);
  return (
    <div>
      <ResultAmountsLine values={amounts} hero />
      <ul className="mt-4 divide-y divide-rule-faint">
        {results.flatMap((result) =>
          result.sources.map((source) => {
            const { track } = source;
            const label = tables(sourceLabels[track]);
            return (
              <li
                key={result.cycle + '-' + track}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3"
              >
                <div className="flex flex-wrap items-center gap-x-4">
                  <Link
                    href={cycleHref(result.cycle, address)}
                    className="link-quiet type-caption text-muted-foreground"
                  >
                    {t('formats.cycle', { cycle: result.cycle })}
                  </Link>
                  {track === 'stellar' || track === 'anchored' || track === 'anchor' ? (
                    <span className="type-label">{label}</span>
                  ) : (
                    <Link
                      href={roleHref(result.cycle, track, address)}
                      className="link-quiet inline-flex items-center gap-1 type-label"
                    >
                      {label}
                      <ArrowUpRight aria-hidden className="size-3.5" />
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <ResultAmountsLine values={source} />
                  <span className="flex flex-wrap gap-2">
                    {source.tokenIds.map((token) => (
                      <Link
                        href={`/detail/${token}`}
                        prefetch={false}
                        className="link-quiet type-mono text-primary"
                        key={token}
                      >
                        {formatId(token)}
                      </Link>
                    ))}
                  </span>
                </div>
              </li>
            );
          }),
        )}
      </ul>
      {!results.some((result) => result.sources.length > 0) ? (
        <p className="type-body-sm text-muted-foreground">{t('history.noAllocations')}</p>
      ) : null}
    </div>
  );
}

function Activity({
  model,
  address,
  cycle,
}: {
  model: CycleTimeline;
  address: string;
  cycle: number;
}) {
  const t = useTranslations('allocation'),
    stats = useTranslations('statistics'),
    format = useFormat();
  const { held, longest, best, events, methods } = participationStats(model, address);
  const start = model.start,
    range = Math.max(1, model.end - start);
  return (
    <section className="my-8 border-t border-rule pt-6">
      <SectionHeader
        title={t('history.activity')}
        actions={
          <Link
            href={cycleHref(cycle, address)}
            className="link-quiet inline-flex items-center gap-2 type-label"
          >
            {t('finalized.links.viewCycle', { cycle })}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      {events.length ? (
        <div>
          <div className="grid gap-6 sm:grid-cols-2">
            <dl className="space-y-2">
              {(['eth', 'ethRandomWalk', 'cst'] as const).map((key, i) => (
                <div
                  key={key}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(4rem,1fr)_auto] items-center gap-3 type-label"
                >
                  <dt className="text-muted-foreground">{stats(`charts.mix.${key}`)}</dt>
                  <dd className="h-1 bg-surface-sunken" aria-hidden>
                    <div
                      className={cn(
                        'h-full',
                        ['bg-track-signature', 'bg-track-stellar-eth', 'bg-track-endurance'][i],
                      )}
                      style={{ width: (100 * methods[i]!) / events.length + '%' }}
                    />
                  </dd>
                  <dd className="w-12 text-end tabular-nums">{format.count(methods[i])}</dd>
                </div>
              ))}
            </dl>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="type-label text-subtle">{stats('charts.endurance.totalHeld')}</dt>
                <dd className="mt-2 type-title">
                  <Duration seconds={held} />
                </dd>
              </div>
              <div>
                <dt className="type-label text-subtle">{stats('charts.endurance.longestHold')}</dt>
                <dd className="mt-2 type-title">
                  <Link
                    href={cycleHref(cycle, address, 'gesture=' + best!.EvtLogId)}
                    className="link-quiet inline-flex items-baseline gap-1"
                  >
                    <Duration seconds={longest} />
                    <ArrowUpRight className="size-4" aria-hidden />
                  </Link>
                </dd>
              </div>
            </dl>
          </div>
          <Link
            className="mt-6 block border-y border-rule-faint py-3"
            href={cycleHref(cycle, address, 'address=' + address)}
          >
            <svg
              aria-hidden
              viewBox="0 0 1000 60"
              preserveAspectRatio="none"
              className="h-16 w-full text-primary"
            >
              {events.map(({ gesture, hold }) => {
                const x = 2 + (996 * (gesture.TimeStamp - start)) / range,
                  y = 2 + Math.sqrt(hold / Math.max(1, longest)) * 27;
                return (
                  <line
                    key={gesture.EvtLogId}
                    x1={x}
                    x2={x}
                    y1={30 - y}
                    y2={30 + y}
                    stroke="currentColor"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </svg>
            <span className="flex flex-wrap items-center justify-between gap-3 type-label">
              {stats('hub.figures.gestures', { count: events.length })}
              <span className="inline-flex items-center gap-1">
                {t('history.explore')}
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </span>
          </Link>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('history.noActivity')}</p>
      )}
    </section>
  );
}

function Trace({
  cycles,
  address,
  cycle,
}: {
  cycles: RoundInfo[];
  address: string;
  cycle: RoundInfo | undefined;
}) {
  const t = useTranslations('allocation'),
    stats = useTranslations('statistics'),
    nav = useTranslations('nav'),
    tables = useTranslations('tables');
  const result = useWalletResults(address);
  useEffect(() => {
    // The trace may load after the browser's initial fragment navigation.
    if (window.location.hash === '#participant')
      document.getElementById('participant')?.scrollIntoView?.({ block: 'start' });
  }, [address, cycle?.RoundNum]);
  const selected = cycle ? cycles.indexOf(cycle) : 0;
  const start = Math.floor(selected / 4) * 4;
  const visible = cycles.slice(start, start + 4).reverse();
  const reads = useQueries({ queries: visible.map((v) => historicalGestureOptions(v)) });
  const pos = cycle ? visible.indexOf(cycle) : -1;
  const events = reads[pos]?.data;
  const outcomes =
    result.data &&
    cycles.flatMap((v) => {
      if (cycle && v.RoundNum !== cycle.RoundNum) return [];
      const record = result.data?.get(v.RoundNum);
      return record ? [record] : [];
    });
  const complete = outcomes?.length === (cycle ? 1 : cycles.length);
  return (
    <section id="participant" aria-labelledby="participant-title" className="mb-[var(--block-gap)]">
      <div className={styles.stage}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="participant-title" className="type-section">
              {t('history.participant')}
            </h2>
            <div className="mt-2">
              <AddressChip address={address} display="responsive" variant="plain" />
            </div>
          </div>
          <Link href="/allocation" aria-label={t('history.clear')} className={styles.stageLink}>
            <span className="hidden sm:inline">{t('history.clear')}</span>
            <X className="size-4" aria-hidden />
          </Link>
        </div>
        <ul
          className={styles.portraits}
          style={{ '--history-columns': visible.length } as React.CSSProperties}
        >
          {visible.map((v, i) => {
            const rows = reads[i]?.data;
            const count = rows?.filter(
              (g) => g.BidderAddr.toLowerCase() === address.toLowerCase(),
            ).length;
            const selected = v === cycle;
            const record = !result.isError && result.data?.get(v.RoundNum);
            return (
              <li key={v.RoundNum} className="min-w-0">
                <Link
                  className={cn(styles.portrait, styles.walletPortrait)}
                  aria-current={selected ? 'true' : undefined}
                  href={participantHref(address, v.RoundNum)}
                  prefetch={false}
                >
                  {rows ? (
                    <CyclePortrait
                      cycle={v.RoundNum}
                      gestures={rows}
                      endTime={v.TimeStamp}
                      address={address}
                    />
                  ) : (
                    <div className="grid aspect-square place-items-center">
                      <OrbitMark className="w-1/2" />
                    </div>
                  )}
                  <span className="type-title">{t('formats.cycle', { cycle: v.RoundNum })}</span>
                  <span className="mt-1 block type-caption text-subtle">
                    {count == null ? '—' : stats('hub.figures.gestures', { count })}
                  </span>
                  {record ? (
                    <span className="mt-1 block type-caption text-muted-foreground [&>span]:justify-center">
                      {record.sources.length ? (
                        <ResultAmountsLine values={record} />
                      ) : (
                        t('history.noAllocations')
                      )}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link className={styles.stageLink} href={`/allocation?address=${address}#participant`}>
            {t('finalized.links.allCycles')}
          </Link>
          {cycles[start + 4] ? (
            <Link
              className={styles.stageLink}
              href={participantHref(address, cycles[start + 4]!.RoundNum)}
            >
              {tables('pagination.previous')}
            </Link>
          ) : null}
          {start > 0 ? (
            <Link
              className={styles.stageLink}
              href={participantHref(address, cycles[start - 1]!.RoundNum)}
            >
              {tables('pagination.next')}
            </Link>
          ) : null}
          <Link
            className={styles.stageLink}
            href={`/my-results?address=${address}${cycle ? '&cycle=' + cycle.RoundNum : ''}`}
          >
            {nav('routes.myResults.label')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
      <div className="mt-7">
        <SectionHeader
          title={t('history.allocations')}
          description={
            cycle ? t('formats.cycle', { cycle: cycle.RoundNum }) : t('finalized.links.allCycles')
          }
        />
        {result.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : !complete || result.isError ? (
          <Button variant="outline" onClick={() => void result.refetch()}>
            {t('history.retry')}
          </Button>
        ) : (
          <Allocations results={outcomes!} address={address} />
        )}
      </div>
      {cycle && events ? (
        <Activity
          model={buildTimeline(events, cycle.TimeStamp)}
          cycle={cycle.RoundNum}
          address={address}
        />
      ) : null}
      {cycle && reads[pos]?.isError ? (
        <Button variant="outline" onClick={() => void reads[pos]?.refetch()}>
          {t('history.retry')}
        </Button>
      ) : null}
      {complete && !result.isError && outcomes?.length ? (
        <ParticipantCollection
          key={cycle?.RoundNum ?? 'all'}
          tokens={outcomes.flatMap((row) =>
            row.tokenIds.map((id) => [id, address, row.cycle] as const),
          )}
        />
      ) : null}
      <Link href="/allocation" className={buttonVariants({ variant: 'outline' })}>
        {t('recipients.header.title')}
      </Link>
    </section>
  );
}

export function ParticipantHistory({ cycles }: { cycles: RoundInfo[] }) {
  const params = useSearchParams();
  const address = participantAddress(params.get('address'));
  if (!address || isZeroAddress(address)) return null;
  const cycle = cycles.find((c) => String(c.RoundNum) === params.get('cycle'));
  return <Trace key={address} cycles={cycles} cycle={cycle} address={address} />;
}
