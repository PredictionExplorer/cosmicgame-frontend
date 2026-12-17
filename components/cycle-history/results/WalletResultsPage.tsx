'use client';

import { useRef, useState } from 'react';
import {
  ArrowRight,
  Anchor,
  ArrowDown,
  X,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleMinus,
  Clock3,
  Search,
  Wallet,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';

import { AddressChip } from '@/components/ui/address-chip';
import { Button, buttonVariants } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { PageShell } from '@/components/ui/page-shell';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { ConnectWalletAction } from '@/components/wallet/ConnectWalletAction';
import { AddressLookup, resultsHref, publicAddress } from '@/components/winnings/AddressLookup';
import { participantAddress } from '@/components/winnings/participantAddress';
import { useRoundList } from '@/hooks/useApiQuery';
import { useHydrated } from '@/hooks/useHydrated';
import { useWalletResults } from '@/hooks/useWalletResults';
import { useActiveWeb3React } from '@/hooks/web3';
import { Link } from '@/i18n/navigation';
import {
  deliveryAmounts,
  cycleOutcome,
  sumResults,
  type WalletCycleResult,
} from '@/lib/cycle-history/results';
import { cn } from '@/lib/utils';
import { parseCanonicalNonNegativeSafeInteger } from '@/utils/routeParams';

import { RecordPortrait } from '../RecordPortrait';
import history from '../History.module.css';

import { ResultDetails } from './ResultDetails';
import { ResultAmountsLine, RetrievalSummary } from './WalletResultStrip';

function CycleStatus({ result }: { result: WalletCycleResult }) {
  const t = useTranslations('myPages');
  const state = cycleOutcome(result);
  const [Icon, tone] = (
    {
      none: [CircleMinus, 'text-subtle'],
      complete: [CheckCircle2, 'text-positive'],
      other: [CircleAlert, 'text-attention'],
      unknown: [CircleAlert, 'text-attention'],
      held: [Anchor, 'text-primary'],
      pending: [Clock3, 'text-attention'],
    } as const
  )[state];
  return (
    <span className={cn('type-caption inline-flex items-center gap-1.5', tone)}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {t(`results.${state}`)}
    </span>
  );
}

export function WalletResultsPage({
  cycleParam,
  addressParam,
}: {
  cycleParam?: string;
  addressParam?: string;
}) {
  const t = useTranslations('myPages');
  const nav = useTranslations('nav');
  const allocation = useTranslations('allocation');
  const common = useTranslations('common');
  const queryClient = useQueryClient();
  const [showLookup, setShowLookup] = useState(false);
  const [listFilter, setListFilter] = useState<'all' | 'outstanding'>('all');
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeLookup = () => {
    setShowLookup(false);
    toggleRef.current?.focus();
  };
  const { account } = useActiveWeb3React();
  const connected = useHydrated() ? participantAddress(account) : null;
  const lookup = publicAddress(addressParam);
  const address = addressParam === undefined ? connected : lookup;
  const invalid = addressParam !== undefined && !lookup;
  const own = !!address && connected === address;
  const archive = useRoundList();
  const wallet = useWalletResults(address);
  const cycles = (archive.data ?? [])
    .filter((row) => row.TimeStamp > 0)
    .sort((a, b) => b.RoundNum - a.RoundNum);
  const selected =
    cycleParam === undefined
      ? cycles[0]?.RoundNum
      : parseCanonicalNonNegativeSafeInteger(cycleParam);
  const cycle = cycles.find((row) => row.RoundNum === selected);
  const result = selected != null ? wallet.data?.get(selected) : undefined;
  const loading = archive.isPending || wallet.isPending;
  const failed = archive.isError || wallet.isError;
  const choose = !!address && showLookup;
  const entries = cycles
    .map((row) => wallet.data?.get(row.RoundNum))
    .filter((r): r is WalletCycleResult => !!r);
  const outstanding = entries.filter(
    (entry) => deliveryAmounts(entry).waiting || entry.pendingAnchorWei > 0n,
  );
  const filter = outstanding.length ? listFilter : 'all';
  const visible = filter === 'all' ? entries : outstanding;
  const otherPending = outstanding
    .filter((r) => r.cycle !== selected && deliveryAmounts(r).waiting)
    .sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity))[0];
  const all = sumResults(entries);
  const refresh = () => {
    void archive.refetch();
    void wallet.refetch();
    if (cycle) {
      void queryClient.invalidateQueries({ queryKey: ['historicalGestures', cycle.RoundNum] });
      void queryClient.invalidateQueries({ queryKey: ['bidListByRound', cycle.RoundNum] });
    }
  };
  const title = (
    <h1 className={cn(history.display, address && history.resultTitle)}>
      {nav('routes.myResults.label')}
    </h1>
  );
  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {!connected && !address && <ConnectWalletAction size="sm" className="rounded-full" />}
      {connected && !own && addressParam !== undefined && (
        <Link
          href={resultsHref(selected)}
          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'rounded-full' })}
        >
          <Wallet aria-hidden />
          {t('results.useMine')}
        </Link>
      )}
      {address && (
        <Button
          ref={toggleRef}
          variant="outline"
          className="rounded-full"
          size="sm"
          aria-expanded={choose}
          onClick={() => setShowLookup(!choose)}
          title={choose ? common('actions.close') : t('results.change')}
        >
          {choose ? <X aria-hidden /> : <Search aria-hidden />}
          <span className="max-sm:sr-only">
            {choose ? common('actions.close') : t('results.change')}
          </span>
        </Button>
      )}
    </div>
  );
  if (!address) {
    const featured = cycle ?? cycles[0];
    return (
      <PageShell variant="detail" backdrop="signature" className={history.resultsPage}>
        <section
          className={cn(
            history.stage,
            'grid items-center gap-4 sm:gap-8 md:grid-cols-[minmax(0,1fr)_30%]',
          )}
        >
          <div className="min-w-0">
            {title}
            <p className="type-body-md my-5 max-w-prose text-muted-foreground">
              {t('results.intro')}
            </p>
            {controls}
            <div className="mt-6 border-t border-rule">
              <AddressLookup cycle={selected} invalidParam={invalid} />
            </div>
          </div>
          <Link
            className={cn(history.portrait, 'flex flex-col items-center gap-3 pb-2')}
            href={featured ? `/allocation/${featured.RoundNum}` : '/allocation'}
          >
            {featured && (
              <div className="w-full max-w-48 sm:max-w-72">
                <RecordPortrait cycle={featured} />
              </div>
            )}
            <span className="type-label inline-flex min-h-11 items-center gap-2">
              {featured
                ? allocation('finalized.links.viewCycle', { cycle: featured.RoundNum })
                : allocation('finalized.links.allCycles')}
              <ArrowRight aria-hidden className="size-4" />
            </span>
          </Link>
        </section>
      </PageShell>
    );
  }
  const available =
    entries.length === cycles.length &&
    new Set(entries.map((entry) => entry.cycle)).size === cycles.length &&
    wallet.data?.size === entries.length;
  const header = (
    <header className="mb-4 sm:mb-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {title}
        <a
          href="#cycle-choices"
          className="link-quiet inline-flex min-h-11 items-center gap-1.5 type-label text-primary lg:hidden"
          hidden={!!(failed || loading || !cycles.length || !available)}
        >
          {t('results.allCycles')}
          <ArrowDown aria-hidden className="size-4" />
        </a>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 max-lg:w-full">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="type-caption text-muted-foreground">
              {t(own ? 'results.connected' : 'results.public')}
            </span>
            <AddressChip address={address} label={false} />
          </div>
          {controls}
        </div>
      </div>
      {choose && <AddressLookup cycle={selected} invalidParam={invalid} onClose={closeLookup} />}
    </header>
  );
  const selectedIndex = entries.findIndex((item) => item.cycle === selected);
  const startIndex = Math.max(0, Math.min(entries.length - 4, selectedIndex - 1));
  const navigation = (
    <aside className={history.choices} id="cycle-choices">
      <a
        href="#all-cycle-results"
        onClick={() => setListFilter('all')}
        className="link-quiet flex min-h-11 items-center justify-between gap-2 type-label text-muted-foreground"
      >
        {t('results.all')}
        <ArrowDown aria-hidden className="size-4 shrink-0" />
      </a>
      <nav
        className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1"
        aria-label={t('results.all')}
      >
        {entries.slice(startIndex, startIndex + 4).map((r) => (
          <Link
            key={r.cycle}
            href={resultsHref(r.cycle, lookup)}
            prefetch={false}
            aria-current={selected === r.cycle ? 'page' : undefined}
            className={history.choice}
          >
            <span className="flex items-center justify-between gap-2 type-label">
              {t('shared.cycleNumber', { cycle: r.cycle })}
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </span>
            <CycleStatus result={r} />
          </Link>
        ))}
      </nav>
    </aside>
  );
  return (
    <PageShell variant="detail" backdrop="signature" className={history.resultsPage}>
      {header}
      {failed || loading || !cycles.length || !available ? (
        <div className={history.stage}>
          {failed || (!loading && !available) ? (
            <ErrorState headingLevel={2} title={t('results.failed')} onRetry={refresh} />
          ) : loading ? (
            <div className="space-y-5" role="status">
              <p className="type-body-sm text-subtle">{common('status.loadingEllipsis')}</p>
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <p role="status">{allocation('finalized.index.empty.title')}</p>
          )}
        </div>
      ) : (
        <>
          {otherPending && (
            <Link
              href={resultsHref(otherPending.cycle, lookup)}
              prefetch={false}
              className="mb-4 flex min-h-11 flex-wrap items-center gap-x-2 rounded-control border border-attention/25 bg-attention-surface px-3 py-2 type-label text-attention hover:underline"
            >
              <Clock3 className="size-4" aria-hidden />
              {t('results.pending')} · {t('shared.cycleNumber', { cycle: otherPending.cycle })}
              <ArrowRight className="ms-auto size-4" aria-hidden />
            </Link>
          )}
          {cycle && result ? (
            <ResultDetails
              key={address + cycle.RoundNum}
              navigation={navigation}
              connected={!!connected}
              cycle={cycle}
              result={result}
              address={address}
              own={own}
              refresh={refresh}
              refreshing={wallet.isFetching || archive.isFetching}
            />
          ) : (
            <div className={cn(history.stage, history.receipt)}>
              <ErrorState
                headingLevel={2}
                title={
                  selected != null
                    ? allocation('missingCycle.unknown.title', { cycle: selected })
                    : allocation('details.error.title')
                }
                message={allocation('missingCycle.unknown.body')}
                onRetry={refresh}
              />
              {navigation}
            </div>
          )}
          <section className="mt-10" id="all-cycle-results">
            <SectionHeader
              title={t('results.all')}
              description={t('results.count', {
                count: entries.filter((r) => r.sources.length).length,
                total: entries.length,
              })}
              actions={
                !!all.ethWei || !!all.cstWei || !!all.tokenIds.length ? (
                  <div className="space-y-1">
                    <span className="type-caption text-subtle">
                      {allocation('history.allTotal')}
                    </span>
                    <ResultAmountsLine values={all} />
                  </div>
                ) : null
              }
            />
            {outstanding.length > 0 && outstanding.length < entries.length && (
              <SegmentedControl
                hideLabel
                label={t('results.all')}
                value={filter}
                onValueChange={setListFilter}
                options={[
                  { value: 'all', label: t('results.allCycles') },
                  {
                    value: 'outstanding',
                    label: t('results.outstanding') + ' · ' + outstanding.length,
                    ariaLabel: t('results.outstanding'),
                  },
                ]}
                className="mb-3"
              />
            )}
            <div className="divide-y divide-rule-faint border-y border-rule-faint">
              {visible.map((r) => (
                <Link
                  key={r.cycle}
                  href={resultsHref(r.cycle, lookup)}
                  prefetch={false}
                  aria-current={r.cycle === selected ? 'page' : undefined}
                  className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-2 py-4 hover:bg-surface hover:text-primary aria-[current=page]:bg-primary/5 md:grid-cols-[minmax(6rem,0.6fr)_1.5fr_1.4fr_auto]"
                >
                  <span className="type-title">{t('shared.cycleNumber', { cycle: r.cycle })}</span>
                  <span className="min-w-0 max-md:empty:hidden">
                    {!!r.sources.length && (
                      <>
                        <span className="type-caption text-subtle">{t('results.allocated')}</span>
                        <ResultAmountsLine values={r} />
                      </>
                    )}
                  </span>
                  <span className="col-start-1 md:col-start-3">
                    <RetrievalSummary result={r} />
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="col-start-2 row-start-1 size-4 md:col-start-4"
                  />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </PageShell>
  );
}
