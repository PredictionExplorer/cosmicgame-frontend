'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  Anchor,
  ArrowRight,
  CheckCircle2,
  Clock3,
  CircleAlert,
  ChevronDown,
  CircleMinus,
  Coins,
  RefreshCw,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatUnits } from 'viem';

import { SiteLink } from '@/components/layout/SiteLink';
import { Amount } from '@/components/ui/amount';
import { Button, buttonVariants } from '@/components/ui/button';
import { DateTime } from '@/components/ui/date-time';
import { Duration } from '@/components/ui/duration';
import { SectionHeader } from '@/components/ui/section-header';
import { ConnectWalletAction } from '@/components/wallet/ConnectWalletAction';
import { useSignatureIndex } from '@/components/winnings/useSignatureIndex';
import { useCycleCredits } from '@/hooks/useCycleCredits';
import { useHistoricalGestures } from '@/hooks/useHistoricalGestures';
import { useNow } from '@/hooks/useNow';
import { Link } from '@/i18n/navigation';
import {
  AnchorDistributionIcon,
  AnchoringIcon,
  ChronoWarriorIcon,
  EnduranceChampionIcon,
  FinalCstGestureIcon,
  SignatureAllocationIcon,
  StellarSelectionIcon,
} from '@/lib/conceptIcons';
import {
  deliveryAmounts,
  retrievalState,
  type ResultSource,
  type WalletCycleResult,
} from '@/lib/cycle-history/results';
import { cycleHref as recordHref, participantHref, roleHref } from '@/lib/cycle-history/summary';
import { buildTimeline, type CycleTimeline } from '@/lib/cycle-history/timeline';
import { cn } from '@/lib/utils';
import type { RoundInfo } from '@/services/api/types';
import { formatAddress } from '@/utils/format';
import { getExplorerUrl } from '@/utils/urls';

import { TokenArt } from '../Artwork';
import history from '../History.module.css';
import { RecordPortrait } from '../RecordPortrait';

import { ResultAmountsLine } from './WalletResultStrip';

const sourceMeta = {
  signature: [SignatureAllocationIcon, 'sources.signature', 'text-data-1'],
  chrono: [ChronoWarriorIcon, 'sources.chronoWarrior', 'text-data-4'],
  endurance: [EnduranceChampionIcon, 'sources.enduranceChampion', 'text-data-3'],
  finalCst: [FinalCstGestureIcon, 'sources.finalCstGesture', 'text-data-2'],
  stellar: [StellarSelectionIcon, 'sources.stellarSelection', 'text-data-2'],
  anchored: [AnchoringIcon, 'sourceTags.anchoredStellarSelection', 'text-data-5'],
  anchor: [AnchorDistributionIcon, 'sources.anchorDistribution', 'text-data-5'],
} as const;

function Signatures({ ids }: { ids: number[] }) {
  const index = useSignatureIndex();
  const labels = useTranslations('tables.recipientHistory');
  const errors = useTranslations('errors');
  const retryLookup =
    index.state === 'failed' || (index.state === 'ready' && ids.some((id) => !index.get(id)?.seed));
  return (
    <div className="flex flex-wrap gap-4">
      {ids.map((id) => {
        const seed = index.get(id)?.seed;
        return (
          <Link
            key={id}
            className="type-label link-quiet flex min-h-11 w-28 flex-col gap-2"
            href={`/detail/${id}`}
            prefetch={false}
          >
            <TokenArt
              showStatus={index.state !== 'failed'}
              seed={seed}
              id={id}
              loading={index.state === 'loading'}
              sizes="112px"
            />
            {labels('nft', { id })}
          </Link>
        );
      })}
      {retryLookup && (
        <Button size="sm" variant="quiet" className="self-center" onClick={index.retry}>
          <RefreshCw aria-hidden />
          {errors('state.retry')}
        </Button>
      )}
    </div>
  );
}

function SourceDetail({
  source,
  cycle,
  timeline,
  publicAddress,
}: {
  source: ResultSource;
  cycle: RoundInfo;
  timeline?: CycleTimeline;
  publicAddress?: string;
}) {
  const t = useTranslations('myPages');
  const tables = useTranslations('tables');
  const allocation = useTranslations('allocation');
  const [open, setOpen] = useState(false);
  const { track, tokenIds, ethWei, pendingWei } = source;
  const [Icon, label, color] = sourceMeta[track];
  const role =
    track === 'signature' || track === 'chrono' || track === 'endurance' || track === 'finalCst'
      ? track
      : null;
  const duration =
    track === 'chrono'
      ? timeline?.chrono.duration
      : track === 'endurance'
        ? timeline?.endurance.hold
        : undefined;
  const event =
    track === 'chrono'
      ? timeline?.chrono.gesture
      : track === 'endurance'
        ? timeline?.endurance.gesture
        : track === 'finalCst'
          ? timeline?.finalCst
          : null;
  const directly = track === 'signature' || source.cstWei > 0n || tokenIds.length > 0;
  return (
    <details
      className="group border-b border-rule-faint"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 hover:text-primary sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] [&::-webkit-details-marker]:hidden">
        <Icon aria-hidden className={cn('size-5', color)} />
        <span className="flex flex-col gap-1">
          <strong className="type-title">{tables(`recipientHistory.${label}`)}</strong>
          <span className="type-caption flex flex-wrap gap-x-4 text-subtle">
            {duration != null && <Duration seconds={duration} maxUnits={3} />}
            {event?.BidPosition != null &&
              tables('gestureHistory.viewGesture', { position: event.BidPosition })}
            {track === 'signature' && allocation('finalized.result.finalized')}
            {source.anchorCount > 0 && (
              <span>
                {allocation('details.statistics.cards.anchoredTokens.label')} · {source.anchorCount}
              </span>
            )}
            {track === 'stellar' && source.ethSelections > 0 && (
              <span>
                {t('statistics.overview.stellarSelection.ethSelections')} · {source.ethSelections}
              </span>
            )}
            {track === 'stellar' && tokenIds.length > 0 && (
              <span>
                {t('statistics.overview.stellarSelection.nfts')} · {tokenIds.length}
              </span>
            )}
            {track === 'anchored' && <span>Random Walk</span>}
          </span>
        </span>
        <span className="col-start-2 sm:col-start-auto">
          <ResultAmountsLine values={source} />
        </span>
        <ChevronDown
          aria-hidden
          className="col-start-3 row-start-1 size-4 text-subtle group-open:rotate-180 sm:col-start-4"
        />
      </summary>
      <div className="type-body-sm space-y-3 pb-5 text-muted-foreground sm:ps-8">
        {directly && <p>{t(track === 'signature' ? 'results.direct' : 'results.directTokens')}</p>}
        {ethWei > 0n && (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="type-hash break-all">{formatUnits(ethWei, 18)} ETH</span>
            {track !== 'signature' &&
              (pendingWei === null ? (
                <span>{t('results.unknown')}</span>
              ) : (
                <>
                  {pendingWei > 0n && (
                    <span>
                      {t(track === 'anchor' ? 'results.held' : 'results.pending')} ·{' '}
                      <Amount value={pendingWei} unit="ETH" />
                    </span>
                  )}
                  {ethWei > pendingWei && (
                    <span>
                      {tables('recipientHistory.retrieved')} ·{' '}
                      <Amount value={ethWei - pendingWei} unit="ETH" />
                    </span>
                  )}
                </>
              ))}
          </div>
        )}
        {source.otherRecipientWei > 0n && (
          <p>
            {t('results.other')} · <Amount value={source.otherRecipientWei} unit="ETH" />
          </p>
        )}
        {open && tokenIds.length > 0 && <Signatures ids={tokenIds} />}
        {role && (
          <Link
            href={roleHref(cycle.RoundNum, role, publicAddress)}
            prefetch={false}
            className="link-quiet inline-flex min-h-11 items-center gap-2 text-primary"
          >
            {t('results.timeline')} <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </details>
  );
}

function Delivery({
  result,
  own,
  address,
  connected,
}: {
  result: WalletCycleResult;
  own: boolean;
  address: string;
  connected: boolean;
}) {
  const t = useTranslations('myPages');
  const tables = useTranslations('tables');
  const nav = useTranslations('nav');
  const now = Math.floor(useNow(1000) / 1000);
  const { pendingEthWei, pendingAnchorWei, pendingAttachments, deadline, attachments } = result;
  const status = retrievalState(result);
  const { waiting, sent, otherWei } = deliveryAmounts(result);
  const checkDeposits = waiting || status === 'unknown';
  const needsWallet = !own && (checkDeposits || pendingAnchorWei > 0n);
  return (
    <div className="type-body-sm space-y-2">
      {sent && (
        <div className="flex items-start gap-2.5 py-1.5">
          <CheckCircle2 aria-hidden className="mt-0.5 size-[1.125rem] shrink-0 text-positive" />
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="type-label text-positive">{t('results.sent')}</span>
            <ResultAmountsLine values={sent} />
          </div>
        </div>
      )}
      {otherWei > 0n && (
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-attention">
          {t('results.other')} <Amount value={otherWei} unit="ETH" />
        </p>
      )}
      {status === 'complete' && (
        <p className="flex items-center gap-2.5 text-muted-foreground">
          {!sent && <CheckCircle2 aria-hidden className="size-[1.125rem] shrink-0 text-positive" />}
          <span className={cn(sent && 'ps-7')}>{t('results.complete')}</span>
        </p>
      )}
      {checkDeposits && (
        <div className="rounded-lg border border-attention/25 bg-attention-surface p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1 basis-64 space-y-1.5">
              {status === 'unknown' && (
                <p className="flex items-center gap-2 text-attention">
                  <CircleAlert aria-hidden className="size-4 shrink-0" />
                  {t('results.unknown')}
                </p>
              )}
              {waiting && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <strong className="inline-flex items-center gap-2 text-attention">
                    <Clock3 aria-hidden className="size-[1.125rem] shrink-0" />
                    {t('results.pending')}
                  </strong>
                  {pendingEthWei !== null && pendingEthWei > 0n && (
                    <Amount value={pendingEthWei} unit="ETH" className="type-title" />
                  )}
                  {!!pendingAttachments && (
                    <span>
                      {t('statistics.page.sections.claimableAssets')} · {pendingAttachments}
                    </span>
                  )}
                </div>
              )}
              <p className="type-caption leading-relaxed text-muted-foreground">
                {!deadline || !now
                  ? t('results.deadlineUnknown')
                  : t.rich(now >= deadline ? 'results.expired' : 'results.priority', {
                      date: () => (
                        <DateTime
                          timestamp={deadline}
                          variant="full"
                          showZone
                          className="font-medium text-foreground"
                        />
                      ),
                    })}
              </p>
            </div>
            {own && (
              <Link
                href="/my-allocations"
                className={buttonVariants({ size: 'sm', className: 'max-sm:w-full' })}
              >
                {nav('routes.myAllocations.label')}
                <ArrowRight aria-hidden />
              </Link>
            )}
          </div>
        </div>
      )}
      {pendingAnchorWei > 0n && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3.5 sm:p-4">
          <div className="min-w-0 flex-1 basis-64 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <strong className="inline-flex items-center gap-2 text-primary">
                <Anchor aria-hidden className="size-[1.125rem] shrink-0" />
                {t('results.held')}
              </strong>
              <Amount value={pendingAnchorWei} unit="ETH" className="type-title" />
            </div>
            <p className="type-caption leading-relaxed text-muted-foreground">
              {t('results.anchorNote')}
            </p>
          </div>
          {own && (
            <Link
              href="/my-anchors"
              className={buttonVariants({
                variant: 'outline',
                size: 'sm',
                className: 'max-sm:w-full',
              })}
            >
              {nav('routes.myAnchors.label')}
              <ArrowRight aria-hidden />
            </Link>
          )}
        </div>
      )}
      {needsWallet && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1.5">
          <p className="type-caption min-w-0 flex-1 basis-52 text-muted-foreground">
            {t(connected ? 'results.switchFor' : 'results.connectFor', {
              address: formatAddress(address),
            })}
          </p>
          {!connected && <ConnectWalletAction size="sm" className="max-sm:w-full" />}
        </div>
      )}
      {!!attachments.length && (
        <details className="basis-full border-t border-rule-faint pt-2">
          <summary className="cursor-pointer py-2">
            {t('statistics.page.sections.claimableAssets')} · {attachments.length}
          </summary>
          {attachments.map((a) => (
            <div
              key={a.address + '/' + a.tokenId}
              className="flex flex-wrap items-center justify-between gap-x-4 border-t border-rule-faint py-2"
            >
              <SiteLink
                kind="external"
                href={getExplorerUrl('token', a.address)}
                className="link-quiet inline-flex items-center gap-2"
              >
                {a.tokenId !== undefined
                  ? tables('recipientHistory.nft', { id: a.tokenId })
                  : 'ERC-20'}{' '}
                <span className="type-hash">{formatAddress(a.address)}</span>
              </SiteLink>
              <span>
                {a.pending
                  ? t('results.pending')
                  : a.otherRecipient
                    ? t('results.other')
                    : tables('recipientHistory.retrieved')}
              </span>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

export function ResultDetails({
  cycle,
  result,
  address,
  own,
  refresh,
  refreshing,
  navigation,
  connected,
}: {
  navigation: ReactNode;
  connected: boolean;
  cycle: RoundInfo;
  result: WalletCycleResult;
  address: string;
  own: boolean;
  refresh: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations('myPages');
  const table = useTranslations('tables');
  const allocation = useTranslations('allocation');
  const common = useTranslations('common');
  const activity = useHistoricalGestures(cycle);
  const credits = useCycleCredits(cycle, address);
  const timeline = useMemo(
    () => (activity.data?.length ? buildTimeline(activity.data, cycle.TimeStamp) : undefined),
    [activity.data, cycle.TimeStamp],
  );
  const count = timeline?.counts.get(address.toLowerCase()) ?? 0;
  const hasSources = !!result.sources.length;
  const sources = [
    {
      label: t('statistics.titles.label'),
      rows: result.sources.filter(
        (r) =>
          r.track === 'signature' ||
          r.track === 'chrono' ||
          r.track === 'endurance' ||
          r.track === 'finalCst',
      ),
    },
    {
      label: t('statistics.page.sections.gestureHistory'),
      rows: result.sources.filter((r) => r.track === 'stellar'),
    },
    {
      label: t('statistics.page.sections.anchoring'),
      rows: result.sources.filter((r) => r.track === 'anchor' || r.track === 'anchored'),
    },
  ] as const;
  const verdict = sources[0].rows.length
    ? 'results.allocated'
    : !sources[2].rows.length
      ? 'results.viaGestures'
      : sources[1].rows.length
        ? 'results.viaBoth'
        : 'results.viaAnchors';
  const creditOnly = !hasSources && credits.status === 'ready' && credits.wei > 0n;
  const Icon = hasSources ? CheckCircle2 : creditOnly ? Coins : CircleMinus;
  const cycleHref = recordHref(cycle.RoundNum, own ? undefined : address);
  const link = allocation('finalized.links.viewCycle', { cycle: cycle.RoundNum });
  const creditLine =
    credits.status === 'ready' ? (
      <Amount value={credits.wei} unit="CST" />
    ) : credits.status === 'loading' ? (
      common('status.loadingEllipsis')
    ) : (
      t('shared.unavailable')
    );
  return (
    <>
      <div className={cn(history.stage, history.receipt)}>
        <section className="min-w-0" aria-labelledby="result-cycle-title">
          <div className="relative grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,26%)] sm:gap-4">
            <div className="min-w-0" aria-live="polite" aria-atomic="true">
              <div className="flex min-h-[4.25rem] flex-col justify-center gap-1 pe-[4.75rem] sm:min-h-0 sm:pe-0">
                <h2 id="result-cycle-title" className="type-heading-1">
                  {t('shared.cycleNumber', { cycle: cycle.RoundNum })}
                </h2>
                <span className="type-caption text-subtle">
                  {allocation('finalized.result.finalized')} ·{' '}
                  <DateTime timestamp={cycle.TimeStamp} year="always" showZone />
                </span>
              </div>
              <p
                className={cn(
                  'type-label mt-4 mb-2 flex items-center gap-2',
                  hasSources
                    ? 'text-positive'
                    : creditOnly
                      ? 'text-primary'
                      : 'text-muted-foreground',
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                {t(hasSources ? verdict : creditOnly ? 'results.creditOnly' : 'results.none')}
              </p>
              {hasSources ? (
                <ResultAmountsLine values={result} hero />
              ) : creditOnly ? (
                <div className="type-figure-md">{creditLine}</div>
              ) : null}
            </div>
            <Link
              aria-label={link}
              href={cycleHref}
              prefetch={false}
              className={history.receiptPortrait}
            >
              <RecordPortrait cycle={cycle} />
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-rule py-1.5">
            <h3 className="type-title">{t('results.status')}</h3>
            <Button variant="quiet" size="sm" loading={refreshing} onClick={refresh}>
              <RefreshCw aria-hidden />
              {t('results.refresh')}
            </Button>
          </div>
          <Delivery result={result} own={own} connected={connected} address={address} />
          <div className="mt-4 border-t border-rule pt-3">
            <div className="type-body-sm flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
              <span>
                {table('columns.gestureCount')} ·{' '}
                {timeline
                  ? count
                  : activity.isLoading
                    ? common('status.loadingEllipsis')
                    : t('shared.unavailable')}
              </span>
              {!creditOnly && (
                <span>
                  {t('results.credit')} · {creditLine}
                </span>
              )}
            </div>
            {!creditOnly && credits.status === 'ready' && credits.wei > 0n && (
              <p className="type-caption mt-1 text-subtle">{t('results.creditNote')}</p>
            )}
          </div>
        </section>
        {navigation}
      </div>
      <section className="mt-9">
        <SectionHeader
          title={t(hasSources ? 'results.sources' : 'results.checked')}
          actions={
            <Link
              className="link-quiet inline-flex min-h-11 items-center gap-2"
              href={cycleHref}
              prefetch={false}
            >
              {link}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          }
        />
        {hasSources ? (
          sources.map(({ label, rows }) =>
            rows.length ? (
              <div className="mt-6" key={label}>
                <h3 className="type-eyebrow mb-1 text-subtle">{label}</h3>
                {rows.map((source) => (
                  <SourceDetail
                    key={source.track}
                    source={source}
                    cycle={cycle}
                    timeline={timeline}
                    publicAddress={own ? undefined : address}
                  />
                ))}
              </div>
            ) : null,
          )
        ) : (
          <ul className="divide-y divide-rule-faint">
            {[
              t('statistics.titles.label'),
              table('recipientHistory.sources.stellarSelection'),
              table('recipientHistory.sourceTags.anchoredStellarSelection'),
              table('recipientHistory.sources.anchorDistribution'),
            ].map((label) => (
              <li key={label} className="type-body-sm flex justify-between gap-3 py-3">
                <span>{label}</span>
                <span className="text-subtle">{t('results.none')}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="type-body-sm mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link
            className="link-quiet inline-flex min-h-11 items-center gap-2"
            href={participantHref(address, cycle.RoundNum)}
            prefetch={false}
          >
            {t('results.history')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
          {cycle.TxHash && (
            <SiteLink
              className="link-quiet inline-flex min-h-11 items-center gap-1.5"
              href={getExplorerUrl('tx', cycle.TxHash)}
              kind="external"
            >
              {allocation('details.hero.viewTransaction')}
            </SiteLink>
          )}
        </div>
      </section>
    </>
  );
}
