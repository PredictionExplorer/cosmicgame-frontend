'use client';

import { useRef, useState, useEffect, useMemo, Suspense, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { Play, ArrowDown, Search, X } from 'lucide-react';

import { useNearViewport } from '@/hooks/useNearViewport';
import { useHistoricalGestures } from '@/hooks/useHistoricalGestures';
import { buildTimeline, type CycleTimeline } from '@/lib/cycle-history/timeline';
import {
  allocationLedger,
  championRows,
  cycleTokens,
  cycleHref,
} from '@/lib/cycle-history/summary';
import { RoleSummary } from '@/components/cycle-history/RoleSummary';
import { RecordPortrait } from '@/components/cycle-history/RecordPortrait';
import { SignatureCollection } from '@/components/cycle-history/Artwork';
import { CycleMoments } from '@/components/cycle-history/CycleArchive';
import { WalletResultStrip } from '@/components/cycle-history/results/WalletResultStrip';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Input } from '@/components/ui/input';
import { buttonVariants } from '@/components/ui/button';
import styles from '@/components/cycle-history/History.module.css';
import { ALLOCATION_TRACK_COPY_KEYS, type AllocationTrackId } from '@/config/allocationTracks';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { TOUCH_TARGET_TEXT_LINK_CLASS } from '@/lib/touch-target';
import {
  PageHeader,
  PageHeaderFigures,
  type PageHeaderFigure,
} from '@/components/layout/PageHeader';
import { Amount } from '@/components/ui/amount';
import { PendingPlate } from '@/components/ui/art-frame';
import { AllocationSplitBar, type AllocationSplitSegment } from '@/components/ui/allocation-split';
import { Badge } from '@/components/ui/badge';
import { DateTime } from '@/components/ui/date-time';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageShell } from '@/components/ui/page-shell';
import { RecordPager } from '@/components/ui/record-pager';
import { SectionHeader } from '@/components/ui/section-header';
import { Skeleton, SkeletonTable } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TxExplorerLink } from '@/components/ui/tx-status';
import GestureHistoryTable from '@/components/tables/GestureHistoryTable';
import AnchoringRecipientTable from '@/components/tables/AnchoringRecipientTable';
import AttachedNFTTable, { type NFTRecord } from '@/components/attachments/AttachedNFTTable';
import EnduranceChampionsTable from '@/components/tables/EnduranceChampionsTable';
import AttachedERC20Table, {
  type DonatedERC20Token,
} from '@/components/attachments/AttachedERC20Table';
import RecipientHistoryTable, {
  type WinningHistoryEntry,
} from '@/components/tables/RecipientHistoryTable';
import {
  cycleReserveSplit,
  type DistributedTrackId,
} from '@/components/winnings/cycleReserveSplit';
import { useHistoricalAllocationPercentage } from '@/components/winnings/useHistoricalAllocationPercentage';
import { participantAddress } from '@/components/winnings/participantAddress';
import { cycleRoles, type CycleRole } from '@/components/winnings/cycleRoles';
import { useLiveCycle, useMissingCycle } from '@/components/winnings/missingCycle';
import { ShareCycleButton } from '@/components/winnings/ShareCycleButton';
import { useSignatureIndex, type SignatureArtState } from '@/components/winnings/useSignatureIndex';
import {
  useRoundInfo,
  useGestureListByCycle,
  useDonationsNFTByRound,
  useCSTAnchorDistributionsByCycle,
  useDonationsERC20ByRound,
} from '@/hooks/useApiQuery';
import { useFormat } from '@/hooks/useFormat';
import { isRecordNotFound } from '@/services/api/readError';
import type { RoundInfo } from '@/services/api/types';
import { countRecipients } from '@/utils/allocationRecords';
import { toFiniteNumber } from '@/utils/finiteNumber';
import { formatAddress, formatAmount, isZeroAddress } from '@/utils/format';
const CycleExplorer = dynamic(
  () => import('@/components/cycle-history/explorer/CycleExplorer').then((m) => m.CycleExplorer),
  { loading: () => <Skeleton className="h-[35rem] w-full" /> },
);

/** The ETH each distributed track of a finalized cycle carried, as the API reports it. */
function distributedEth(cycle: RoundInfo): Record<DistributedTrackId, number | null> {
  return {
    signature: toFiniteNumber(cycle.AmountEth),
    chrono: toFiniteNumber(cycle.ChronoWarriorAmountEth),
    stellar: toFiniteNumber(cycle.RoundStats?.TotalRaffleEthDepositsEth),
    anchor: toFiniteNumber(cycle.StakingDepositAmountEth),
    publicGoods: toFiniteNumber(cycle.CharityAmountETH),
  };
}

/** One list behind a tab: its rows, and whether it is loading or could not be read. */
interface TabRead<T> {
  data: readonly T[] | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => unknown;
}

/** A read with nothing to show because it failed (a failed refresh keeps its rows). */
function unread<T>(read: TabRead<T>): boolean {
  return read.isError && read.data === undefined;
}

/**
 * A tab's count: a short skeleton while it loads, a quiet "0" for an empty
 * list (a tab with no badge beside tabs with one reads as still loading),
 * and nothing when its list could not be read.
 */
function TabCount({ count, loading }: { count: number | null; loading: boolean }) {
  const format = useFormat();
  // A span: it sits inside the tab's button.
  if (loading) return <Skeleton as="span" className="ml-2 inline-block h-4 w-6" />;
  if (count === null) return null;
  return (
    <Badge size="sm" className={cn('ml-2 tabular-nums', count === 0 && 'text-subtle')}>
      {format.count(count)}
    </Badge>
  );
}

/**
 * A tab's body for one read: its skeleton while it loads, a retryable error
 * when it could not be read (never the empty state, which would say the cycle
 * had none), the empty state, or the ledger.
 */
function TabBody<T>({
  read,
  skeleton,
  empty,
  children,
}: {
  read: TabRead<T>;
  skeleton: ReactNode;
  empty: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations('allocation');
  if (read.isLoading) return <>{skeleton}</>;
  if (unread(read)) {
    return (
      <ErrorState
        variant="panel"
        headingLevel={3}
        title={t('details.data.error.title')}
        message={t('details.data.error.message')}
        onRetry={() => void read.refetch()}
      />
    );
  }
  return <>{(read.data ?? []).length > 0 ? children : empty}</>;
}

/**
 * Previous and next finalized cycle, labelled on every screen size (the
 * shared RecordPager). Nothing is offered past the newest finalized cycle,
 * and no next link until the live cycle is known.
 */
function CycleNavigation({
  publicAddress,
  cycle,
  lastFinalized,
}: {
  publicAddress?: string;
  cycle: number;
  lastFinalized: number | null;
}) {
  const t = useTranslations('allocation');
  const target = (to: number) => ({
    href: cycleHref(to, publicAddress),
    label: t('formats.cycle', { cycle: to }),
  });
  return (
    <RecordPager
      data-testid="round-navigation"
      label={t('details.navigation.label')}
      previousLabel={t('details.navigation.previousAria')}
      nextLabel={t('details.navigation.nextAria')}
      previous={cycle > 0 ? target(cycle - 1) : null}
      next={lastFinalized !== null && cycle < lastFinalized ? target(cycle + 1) : null}
    />
  );
}

/** The recipients' Signatures while the cycle loads: the same grid, as pending plates. */
function RecipientPlatesSkeleton() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex flex-col gap-3">
          <PendingPlate busy density="compact" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3.5 w-2/5" />
        </div>
      ))}
    </div>
  );
}

/** A page section named by its own heading. */
function CycleSection({
  id,
  title,
  description,
  info,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  info?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mb-[var(--block-gap)] scroll-mt-28">
      <SectionHeader headingId={id} title={title} description={description} info={info} />
      {children}
    </section>
  );
}

// Read URL state in this small boundary so the public record can still
// be rendered and cached without ever including wallet-specific data.
function CycleLookup({
  cycle,
  onLookup,
}: {
  cycle: number;
  onLookup: (address: string | undefined) => void;
}) {
  const params = useSearchParams();
  const address = participantAddress(params?.get('wallet'));
  const valid = address && !isZeroAddress(address) ? address : undefined;
  useEffect(() => onLookup(valid), [valid, onLookup]);
  return <WalletResultStrip cycle={cycle} publicAddress={valid} />;
}

interface AllocationInfoPageProps {
  roundNum: number;
  /**
   * The recipients' Signature seeds by token id, read on the server with the
   * record, so the plates are in the first HTML without reading the whole
   * collection in the browser.
   */
  roleSeeds?: Readonly<Record<string, { seed: string | number }>>;
}

/**
 * A finalized cycle's record, story first and audit trail second. The header
 * carries the cycle, its finalization and the figures that define it; the
 * recipients follow as the Signatures their roles imprinted, then how the ETH
 * split (with the cycle's other facts under it) and every allocation record,
 * grouped by recipient; the gestures, champions, anchor-holders and
 * contributions close the page in tabs. The server seeds the record and the
 * plates' seeds, so everything above the tabs is in the first HTML; each tab
 * loads, fails and retries on its own, and a list that could not be read is
 * never shown as an empty one.
 */
const AllocationInfoPage = ({ roundNum, roleSeeds }: AllocationInfoPageProps) => {
  const t = useTranslations('allocation');
  const [publicAddress, setPublicAddress] = useState<string>();
  const tContracts = useTranslations('contracts');
  const tCommon = useTranslations('common');

  const locale = useLocale();
  const format = useFormat();

  const {
    data: allocationInfo,
    isLoading: loadingRound,
    isError: roundFailed,
    error: roundError,
    refetch: refetchRound,
  } = useRoundInfo(roundNum);
  const missingCycle = useMissingCycle(roundNum);
  const liveCycle = useLiveCycle();
  const lastFinalized = liveCycle === null ? null : liveCycle - 1;
  const [nearData, dataRef] = useNearViewport<HTMLElement>();
  const fullRead = useGestureListByCycle(roundNum, 'desc', undefined, {
    finalized: true,
    enabled: nearData && !!allocationInfo,
  });
  const gestures = {
    ...fullRead,
    isLoading: fullRead.isLoading || (!nearData && !fullRead.data && !fullRead.isError),
  };
  const history = useHistoricalGestures(allocationInfo ?? undefined);
  const model = useMemo(
    () =>
      history.data?.length && allocationInfo
        ? buildTimeline(history.data, allocationInfo.TimeStamp)
        : undefined,
    [history.data, allocationInfo],
  );
  const nfts = useDonationsNFTByRound(roundNum);
  const anchorDistributions = useCSTAnchorDistributionsByCycle(roundNum);
  const erc20 = useDonationsERC20ByRound(roundNum);

  const gestureHistory = useMemo(() => gestures.data ?? [], [gestures.data]);
  const nftDonations = (nfts.data ?? []) as NFTRecord[];
  const donatedERC20Tokens = (erc20.data ?? []) as DonatedERC20Token[];

  // Each plate's seed: the server's read, else the record's own (its Signature's), else the
  // collection index, which is read only for a token neither of the others has.
  const roles = useMemo(() => (allocationInfo ? cycleRoles(allocationInfo) : []), [allocationInfo]);
  const tokens = useMemo(
    () => (allocationInfo ? cycleTokens(allocationInfo) : []),
    [allocationInfo],
  );
  const knownSeed = (tokenId: number) =>
    roleSeeds?.[String(tokenId)]?.seed ??
    (tokenId === allocationInfo?.TokenId ? allocationInfo?.TokenSeed : undefined);
  const signatures = useSignatureIndex({
    enabled: tokens.some(([id]) => knownSeed(id) === undefined),
  });

  const championList = useMemo(() => (model ? championRows(model) : []), [model]);
  const distribution = useMemo(
    () => (allocationInfo ? allocationLedger(allocationInfo, anchorDistributions.data) : undefined),
    [allocationInfo, anchorDistributions.data],
  );
  const cycleAllocationLedger = distribution?.ledger ?? [];

  const breadcrumbs = [{ label: t('details.breadcrumbs.recipients'), href: '/allocation' }];
  const title = t('formats.cycle', { cycle: roundNum });

  // The API answers 400 for a cycle it holds no record of (the live cycle, one not started):
  // a final answer, not a failure to retry.
  const missing =
    (roundFailed && isRecordNotFound(roundError)) ||
    (!loadingRound && !roundFailed && !allocationInfo);
  if (missing) {
    return (
      <PageShell
        variant="data"
        backdrop="signature"
        className="pt-[calc(var(--header-height)+2rem+var(--banner-clearance,0px))] max-sm:pt-[calc(var(--header-height)+1rem+var(--banner-clearance,0px))]"
      >
        <PageHeader
          section="explore"
          breadcrumbs={breadcrumbs}
          title={missingCycle.title}
          subtitle={missingCycle.body}
          actions={
            <>
              {missingCycle.currentCycleLink}
              {missingCycle.state === 'unknown' ||
              lastFinalized === null ||
              lastFinalized < 0 ? null : (
                // From a cycle not finalized yet, "previous" is the newest finalized one.
                <CycleNavigation cycle={lastFinalized + 1} lastFinalized={lastFinalized} />
              )}
            </>
          }
        />
      </PageShell>
    );
  }

  if (roundFailed) {
    return (
      <PageShell
        variant="data"
        backdrop="signature"
        className="pt-[calc(var(--header-height)+2rem+var(--banner-clearance,0px))] max-sm:pt-[calc(var(--header-height)+1rem+var(--banner-clearance,0px))]"
      >
        <PageHeader section="explore" breadcrumbs={breadcrumbs} title={title} />
        <ErrorState
          headingLevel={2}
          title={t('details.error.title')}
          message={t('details.error.message', { cycle: roundNum })}
          onRetry={() => void refetchRound()}
        />
      </PageShell>
    );
  }

  const pending = <Skeleton className="h-7 w-24" />;
  const recipientCount = countRecipients(cycleAllocationLedger);
  const figures: PageHeaderFigure[] = [
    {
      id: 'signatureEth',
      label: t('details.statistics.cards.signatureEth.label'),
      value: allocationInfo ? (
        <span data-testid="hero-allocation-amount">
          <Amount value={allocationInfo.AmountEth} unit="ETH" context="hero" />
        </span>
      ) : (
        pending
      ),
      info: t('details.statistics.cards.signatureEth.tooltip'),
    },
    {
      id: 'gestures',
      label: t('details.statistics.cards.gestures.label'),
      value: allocationInfo ? format.count(allocationInfo.RoundStats.TotalBids) : pending,
    },
    {
      id: 'participants',
      label: t('history.participants'),
      value: model ? format.count(model.counts.size) : history.isLoading ? pending : null,
    },
    {
      id: 'recipients',
      label: t('details.statistics.cards.recipients.label'),
      // No wallet in the ledger yet (still indexing) reads as unknown, never
      // "0" above the recipient cards.
      value:
        !allocationInfo || anchorDistributions.isLoading
          ? pending
          : recipientCount > 0
            ? format.count(recipientCount)
            : null,
      caption:
        distribution?.holders === null && allocationInfo?.StakingDepositAmountEth
          ? t('history.partial')
          : undefined,
      info: t('details.statistics.cards.recipients.tooltip'),
    },
  ];

  return (
    <PageShell
      variant="data"
      backdrop="signature"
      className="pt-[calc(var(--header-height)+2rem+var(--banner-clearance,0px))] max-sm:pt-[calc(var(--header-height)+1rem+var(--banner-clearance,0px))]"
    >
      {allocationInfo ? (
        <Suspense fallback={<Skeleton className="my-4 h-12 w-full" />}>
          <CycleLookup cycle={roundNum} onLookup={setPublicAddress} />
        </Suspense>
      ) : null}
      <div className={cn(styles.recordHeader, 'mb-6 border-b border-rule pb-6')}>
        <PageHeader
          className="mb-0 border-0 pb-0 sm:mb-0 sm:pb-0"
          section="explore"
          breadcrumbs={breadcrumbs}
          title={title}
          titleId="cycle-heading"
          actions={
            <>
              {allocationInfo ? (
                <ShareCycleButton
                  title={title}
                  text={t('details.share.summary', {
                    cycle: roundNum,
                    amount: formatAmount(allocationInfo.AmountEth, {
                      unit: 'ETH',
                      locale,
                      withUnit: false,
                    }),
                    recipient: formatAddress(allocationInfo.WinnerAddr),
                    gestures: format.count(allocationInfo.RoundStats.TotalBids),
                  })}
                />
              ) : null}
              <CycleNavigation
                publicAddress={publicAddress}
                cycle={roundNum}
                lastFinalized={lastFinalized}
              />
            </>
          }
          figures={figures}
          meta={
            allocationInfo ? (
              <>
                <span>
                  {t.rich('details.hero.finalized', {
                    // A record's date stands alone: the year and the reader's zone, always.
                    dateTime: () => (
                      <DateTime timestamp={allocationInfo.TimeStamp} year="always" showZone />
                    ),
                  })}
                </span>
                {allocationInfo.TxHash ? (
                  <TxExplorerLink
                    hash={allocationInfo.TxHash}
                    label={t('details.hero.viewTransaction')}
                    className={cn('type-caption', TOUCH_TARGET_TEXT_LINK_CLASS)}
                  />
                ) : null}
              </>
            ) : null
          }
        >
          {allocationInfo ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                className={buttonVariants()}
                prefetch={false}
                href={cycleHref(roundNum, publicAddress, 'view=replay')}
              >
                <Play aria-hidden />
                {t('history.replay')}
              </Link>
              <a className={buttonVariants({ variant: 'outline' })} href="#timeline">
                {t('history.explore')}
                <ArrowDown aria-hidden />
              </a>
            </div>
          ) : null}
        </PageHeader>
        <div className={cn(styles.plate, 'hidden min-[833px]:block')}>
          {allocationInfo ? <RecordPortrait cycle={allocationInfo} /> : null}
        </div>
      </div>
      {!allocationInfo ? (
        <div role="status" aria-label={t('details.loading')}>
          <RecipientPlatesSkeleton />
          <SkeletonTable announce={false} rows={6} columns={4} className="mt-[var(--block-gap)]" />
        </div>
      ) : (
        <CycleRecord
          key={roundNum}
          model={model}
          publicAddress={publicAddress}
          historyLoading={history.isLoading}
          tokens={tokens}
          anchoredTokens={distribution?.tokens}
          cycle={allocationInfo}
          roles={roles}
          ledger={cycleAllocationLedger}
          anchorHolders={
            anchorDistributions.isLoading
              ? undefined
              : unread(anchorDistributions)
                ? null
                : (distribution?.holders ?? null)
          }
          signatureSeed={(tokenId) => knownSeed(tokenId) ?? signatures.get(tokenId)?.seed}
          artState={(tokenId) => (knownSeed(tokenId) !== undefined ? 'ready' : signatures.state)}
          artFailed={signatures.state === 'failed'}
          onRetryArt={signatures.retry}
          trackLabel={(id) => tContracts(`funds.segments.${ALLOCATION_TRACK_COPY_KEYS[id]}.label`)}
          trackDefinition={(id) =>
            tContracts(`funds.segments.${ALLOCATION_TRACK_COPY_KEYS[id]}.tooltip`)
          }
          unavailable={tCommon('status.unavailable')}
        />
      )}

      {/* The audit trail: a panel-size heading, a level under the story above it. */}
      <section ref={dataRef} aria-labelledby="cycle-data" className="scroll-mt-28">
        <SectionHeader headingId="cycle-data" size="panel" title={t('details.data.divider')} />
        <Tabs defaultValue="gestures" className="w-full">
          <TabsList variant="underline" scroll>
            <TabsTrigger value="gestures">
              {t('details.data.tabs.gestures')}
              <TabCount
                count={unread(gestures) ? null : gestureHistory.length}
                loading={gestures.isLoading}
              />
            </TabsTrigger>
            <TabsTrigger value="endurance">
              {t('details.data.tabs.endurance')}
              <TabCount
                count={unread(history) ? null : championList.length}
                loading={history.isLoading || !allocationInfo}
              />
            </TabsTrigger>
            <TabsTrigger value="anchoring">
              {t('details.data.tabs.anchoring')}
              <TabCount
                count={unread(anchorDistributions) ? null : (anchorDistributions.data ?? []).length}
                loading={anchorDistributions.isLoading}
              />
            </TabsTrigger>
            <TabsTrigger value="contributions">
              {t('details.data.tabs.contributions')}
              <TabCount
                count={
                  unread(nfts) || unread(erc20)
                    ? null
                    : nftDonations.length + donatedERC20Tokens.length
                }
                loading={nfts.isLoading || erc20.isLoading}
              />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="gestures" className="mt-6">
            <TabBody
              read={gestures}
              skeleton={<SkeletonTable rows={8} columns={5} />}
              empty={<EmptyState headingLevel={3} title={t('details.data.empty.gestures')} />}
            >
              <GestureHistoryTable
                gestureHistory={gestureHistory}
                showRound={false}
                heldUntil={allocationInfo?.TimeStamp}
              />
            </TabBody>
          </TabsContent>

          <TabsContent value="endurance" className="mt-6">
            {!allocationInfo ? (
              <SkeletonTable rows={5} columns={5} />
            ) : (
              <TabBody
                read={history}
                skeleton={<SkeletonTable rows={5} columns={5} />}
                empty={<EmptyState headingLevel={3} title={t('details.data.empty.endurance')} />}
              >
                {championList.length > 0 ? (
                  <EnduranceChampionsTable championList={championList} />
                ) : (
                  <EmptyState headingLevel={3} title={t('details.data.empty.endurance')} />
                )}
              </TabBody>
            )}
          </TabsContent>

          <TabsContent value="anchoring" className="mt-6">
            <TabBody
              read={anchorDistributions}
              skeleton={<SkeletonTable rows={5} columns={4} />}
              empty={<EmptyState headingLevel={3} title={t('details.data.empty.anchoring')} />}
            >
              <AnchoringRecipientTable list={anchorDistributions.data ?? []} />
            </TabBody>
          </TabsContent>

          <TabsContent value="contributions" className="mt-6 space-y-10">
            <div>
              <SectionHeader
                as="h3"
                size="panel"
                title={t('details.data.contributions.nfts')}
                info={t('details.data.contributions.nftsTooltip')}
              />
              <TabBody
                read={nfts}
                skeleton={<SkeletonTable rows={3} columns={5} />}
                empty={<EmptyState variant="inline" title={t('details.data.empty.nfts')} />}
              >
                <AttachedNFTTable list={nftDonations} />
              </TabBody>
            </div>
            <div>
              <SectionHeader
                as="h3"
                size="panel"
                title={t('details.data.contributions.erc20')}
                info={t('details.data.contributions.erc20Tooltip')}
              />
              <TabBody
                read={erc20}
                skeleton={<SkeletonTable rows={3} columns={5} />}
                empty={<EmptyState variant="inline" title={t('details.data.empty.erc20')} />}
              >
                <AttachedERC20Table list={donatedERC20Tokens} />
              </TabBody>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </PageShell>
  );
};

/**
 * The parts of the record that come with the cycle itself: the recipients' Signatures, how the
 * ETH split (with the cycle's other facts under it) and every allocation record.
 */
function CycleRecord({
  cycle,
  roles,
  ledger,
  anchorHolders,
  signatureSeed,
  artState,
  artFailed,
  onRetryArt,
  trackLabel,
  trackDefinition,
  unavailable,
  model,
  tokens,
  anchoredTokens,
  publicAddress,
  historyLoading,
}: {
  historyLoading: boolean;
  publicAddress?: string;
  cycle: RoundInfo;
  roles: readonly CycleRole[];
  ledger: WinningHistoryEntry[];
  /**
   * Wallets that received this cycle's Anchor Distribution: `undefined` while it loads, `null`
   * when it could not be read (the unknown dash, never a confident 0).
   */
  anchorHolders: number | null | undefined;
  signatureSeed: (tokenId: number) => string | number | undefined;
  /** Whether a plate's seed is known yet (the collection index loads apart from the cycle). */
  artState: (tokenId: number) => SignatureArtState;
  artFailed: boolean;
  onRetryArt: () => void;
  trackLabel: (id: AllocationTrackId) => string;
  trackDefinition: (id: AllocationTrackId) => string;
  unavailable: string;
  model?: CycleTimeline;
  tokens: ReturnType<typeof cycleTokens>;
  anchoredTokens: number | null | undefined;
}) {
  const t = useTranslations('allocation');
  const locale = useLocale();
  const format = useFormat();

  const [by, setBy] = useState<'role' | 'wallet'>('role');
  const [filter, setFilter] = useState('');
  const filterRef = useRef<HTMLInputElement>(null);
  const search = filter.trim().toLowerCase().replaceAll('\u2060', '');
  const matching = useMemo(
    () =>
      !search
        ? ledger
        : ledger.filter((row) => {
            const address = row.WinnerAddr;
            return (
              address &&
              (address.toLowerCase().includes(search) ||
                formatAddress(address).toLowerCase().replaceAll('\u2060', '').includes(search))
            );
          }),
    [ledger, search],
  );
  const openLedger = () => {
    setBy('wallet');
    requestAnimationFrame(() => {
      filterRef.current?.focus({ preventScroll: true });
      document.getElementById('cycle-recipients')?.scrollIntoView({ block: 'start' });
    });
  };
  const historicalPercentage = useHistoricalAllocationPercentage(cycle.BlockNum);
  const split = cycleReserveSplit(distributedEth(cycle), historicalPercentage);
  const knownTotal = split.distributed;
  const segments: AllocationSplitSegment[] = split.shares.map((share) => ({
    ...share,
    label: trackLabel(share.id),
    definition: trackDefinition(share.id),
    // The remainder is derived from the reserve: shown as approximate.
    approximate: share.id === 'nextCycle',
  }));

  const contributed = toFiniteNumber(cycle.RoundStats?.TotalDonatedAmountEth);
  // A count the record does not carry is unknown (the header's dash), never a confident 0.
  const count = (value: unknown) => {
    const known = toFiniteNumber(value);
    return known === null ? null : format.count(known);
  };
  // The cycle's other facts, set a size under the header's figures: they sit with the split,
  // whose tracks they explain (the anchored NFTs shared the Anchor Distribution, the direct
  // contributions went into the reserve).
  const facts: PageHeaderFigure[] = [
    {
      id: 'attachedNfts',
      label: t('details.statistics.cards.attachedNfts.label'),
      value: count(cycle.RoundStats?.TotalDonatedNFTs),
    },
    {
      id: 'anchoredTokens',
      label: t('details.statistics.cards.anchoredTokens.label'),
      // The summary field can lag the final deposit. Only show its reconciled ledger.
      value:
        anchorHolders === undefined ? <Skeleton className="h-6 w-10" /> : count(anchoredTokens),
    },
    {
      id: 'uniqueAnchorHolders',
      label: t('details.statistics.cards.uniqueAnchorHolders.label'),
      value:
        anchorHolders === undefined ? (
          <Skeleton className="h-6 w-10" />
        ) : anchorHolders === null ? null : (
          format.count(anchorHolders)
        ),
      info: t('details.statistics.cards.uniqueAnchorHolders.tooltip'),
    },
    {
      id: 'totalContributed',
      label: t('details.statistics.cards.totalContributed.label'),
      value:
        contributed === null ? null : (
          // An ETH figure at ledger precision with its unit, linked as a record.
          <Link href={`/eth-contribution/round/${cycle.RoundNum}`} className="link-entity">
            <Amount value={contributed} unit="ETH" context="table" />
          </Link>
        ),
      info: t('details.statistics.cards.totalContributed.tooltip'),
    },
  ];

  const anyArtFailed = artFailed && tokens.some(([id]) => artState(id) === 'failed');

  return (
    <>
      <section aria-labelledby="cycle-recipients" className="mb-[var(--block-gap)]">
        <SectionHeader
          headingId="cycle-recipients"
          title={t('details.recipientSection.title')}
          info={t('details.recipientSection.rolesInfo')}
          actions={
            <SegmentedControl
              label={t('details.recipientSection.title')}
              hideLabel
              value={by}
              onValueChange={setBy}
              options={[
                { value: 'role', label: t('history.role') },
                { value: 'wallet', label: t('history.wallet') },
              ]}
            />
          }
          className="mb-3 sm:mb-4"
        />
        {anyArtFailed ? (
          <ErrorState
            variant="inline"
            headingLevel={3}
            tone="warning"
            title={t('art.failed')}
            onRetry={onRetryArt}
            className="mb-6"
          />
        ) : null}
        <div hidden={by !== 'role'}>
          <RoleSummary
            roles={roles}
            publicAddress={publicAddress}
            cycle={cycle.RoundNum}
            model={model}
            seed={signatureSeed}
            artState={artState}
          />
          <div className="border-t border-rule-faint pt-3">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 type-label hover:underline"
              onClick={openLedger}
              aria-controls="cycle-ledger"
            >
              {t('details.ledger.title')}
              <ArrowDown aria-hidden className="size-4" />
            </button>
          </div>
        </div>
        <div id="cycle-ledger" hidden={by !== 'wallet'}>
          {ledger.length ? (
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-0 max-w-lg flex-1 basis-60">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
                />
                <Input
                  ref={filterRef}
                  type="text"
                  autoCapitalize="off"
                  spellCheck={false}
                  autoComplete="off"
                  placeholder={t('history.findWallet')}
                  aria-label={t('history.findWallet')}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setFilter('');
                  }}
                  className="ps-10 pe-12"
                />
                {filter && (
                  <button
                    aria-label={t('history.clear')}
                    type="button"
                    onClick={() => {
                      setFilter('');
                      filterRef.current?.focus();
                    }}
                    className="absolute end-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-muted-foreground hover:text-foreground"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </div>
              <span role="status" className="type-caption text-muted-foreground">
                {t('details.statistics.cards.recipients.label')} ·{' '}
                {format.count(countRecipients(matching))}
              </span>
            </div>
          ) : null}
          {anchorHolders === null && cycle.StakingDepositAmountEth > 0 ? (
            <p className="mb-3 type-label text-attention">{t('history.partial')}</p>
          ) : null}
          {matching.length ? (
            <RecipientHistoryTable
              allocationRecords={matching}
              showRoundColumn={false}
              groupBy="recipient"
              participantCycle={cycle.RoundNum}
            />
          ) : (
            <EmptyState
              headingLevel={3}
              title={search ? t('history.noMatches') : t('details.ledger.empty')}
            />
          )}
        </div>
      </section>
      {model || historyLoading ? (
        <CycleSection id="cycle-moments" title={t('history.moments')}>
          {model ? (
            <CycleMoments cycle={cycle} model={model} publicAddress={publicAddress} />
          ) : (
            <Skeleton className="h-36 sm:h-16 w-full" />
          )}
        </CycleSection>
      ) : null}
      <div id="timeline" className="mb-[var(--block-gap)]">
        <Suspense fallback={<Skeleton className="h-[35rem] w-full" />}>
          <CycleExplorer cycle={cycle} />
        </Suspense>
      </div>
      <SignatureCollection
        cycle={cycle.RoundNum}
        tokens={tokens}
        seed={signatureSeed}
        artState={artState}
      />
      <CycleSection
        id="cycle-distribution"
        title={t('details.distribution.title')}
        description={
          knownTotal === null
            ? undefined
            : t('details.distribution.total', {
                amount: formatAmount(knownTotal, { unit: 'ETH', locale, withUnit: false }),
              })
        }
        info={t('details.distribution.tooltip')}
      >
        {!historicalPercentage && (
          <p className="mb-4 type-body-sm text-muted-foreground">{t('history.unverifiedShares')}</p>
        )}
        <AllocationSplitBar
          segments={segments}
          label={t('details.distribution.title')}
          unavailableLabel={unavailable}
        />
        <PageHeaderFigures
          figures={facts}
          className="mt-8 sm:mt-10 lg:[&>div>dd:first-of-type]:type-figure-md"
        />
      </CycleSection>
    </>
  );
}

export default AllocationInfoPage;
