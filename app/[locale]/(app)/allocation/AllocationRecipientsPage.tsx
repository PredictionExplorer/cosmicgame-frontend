'use client';

import type { ReactNode } from 'react';
import { Suspense, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import { useLiveAllocationFacts } from '@/hooks/useLiveAllocationFacts';
import { ALLOCATION_TRACK_COPY_KEYS, withNextCycleShare } from '@/config/allocationTracks';
import { PageHeader } from '@/components/layout/PageHeader';
import { InfoTooltip } from '@/components/ui/info-tooltip';
import { PageShell } from '@/components/ui/page-shell';
import { SectionHeader } from '@/components/ui/section-header';
import { AllocationTable } from '@/components/tables/AllocationTable';
import { AllocationSplitBar } from '@/components/ui/allocation-split';
import { useRoundList } from '@/hooks/useApiQuery';
import { CycleArchive } from '@/components/cycle-history/CycleArchive';

const ParticipantHistory = dynamic(() =>
  import('@/components/cycle-history/ParticipantHistory').then((m) => m.ParticipantHistory),
);

/**
 * The finalized cycles and how each cycle's reserve is split.
 *
 * `seoSummary` is the server-rendered page header, the page's only header: it
 * carries the cycle, recipient, ETH and gesture totals, so the body does not
 * repeat them. Compare a bounded set of portraits and roles first, then
 * retain the complete historical ledger and today's reference split.
 */
const AllocationRecipientsPage = ({ seoSummary }: { seoSummary?: ReactNode }) => {
  const t = useTranslations('allocation');
  const tContracts = useTranslations('contracts');
  const tCommon = useTranslations('common');
  const { data: rawPrizeClaims = [], isLoading: loading, isError, refetch } = useRoundList();
  // A failed read with nothing to show is an error, never "no finalized cycles".
  const failed = isError && rawPrizeClaims.length === 0;

  // The split per the contract's own getters (the owner can retune it);
  // the version-appropriate static figures stand in until the read lands.
  const allocationFacts = useLiveAllocationFacts();
  const segments = useMemo(
    () =>
      withNextCycleShare([
        { id: 'signature', percent: allocationFacts.mainEthPercentage },
        { id: 'chrono', percent: allocationFacts.chronoWarriorEthPercentage },
        { id: 'stellar', percent: allocationFacts.stellarSelectionEthPercentage },
        { id: 'anchor', percent: allocationFacts.anchorDistributionPercentage },
        { id: 'publicGoods', percent: allocationFacts.publicGoodsPercentage },
      ]).map((share) => ({
        ...share,
        label: tContracts(`funds.segments.${ALLOCATION_TRACK_COPY_KEYS[share.id]}.label`),
        definition: tContracts(`funds.segments.${ALLOCATION_TRACK_COPY_KEYS[share.id]}.tooltip`),
        // The remainder rolls into the next cycle: its size follows from the others.
        approximate: share.id === 'nextCycle',
      })),
    [tContracts, allocationFacts],
  );

  const allocationFinalizations = useMemo(
    () => [...rawPrizeClaims].sort((a, b) => b.TimeStamp - a.TimeStamp),
    [rawPrizeClaims],
  );

  return (
    <PageShell
      variant="data"
      backdrop="signature"
      className="pt-[calc(var(--header-height)+2rem+var(--banner-clearance,0px))] max-sm:pt-[calc(var(--header-height)+1rem+var(--banner-clearance,0px))]"
    >
      {seoSummary ?? (
        <PageHeader
          section="explore"
          title={t('recipients.header.title')}
          subtitle={t('recipients.header.subtitle')}
          meta={<AllocationScopeNote />}
        />
      )}

      {allocationFinalizations.length > 0 && (
        <>
          <Suspense fallback={null}>
            <ParticipantHistory cycles={allocationFinalizations} />
          </Suspense>
          <CycleArchive cycles={allocationFinalizations} />
        </>
      )}
      <AllocationTable
        list={allocationFinalizations}
        loading={loading}
        error={failed ? t('recipients.loadError') : undefined}
        onRetry={() => void refetch()}
        title={t('recipients.ledgerTitle')}
        showArt
      />

      <section
        aria-labelledby="reserve-split"
        className="mt-[var(--block-gap)] grid gap-x-12 gap-y-8 border-t border-rule-faint pt-[var(--block-gap)] lg:grid-cols-12"
      >
        <SectionHeader
          headingId="reserve-split"
          title={t('recipients.reserveSplit.label')}
          description={t('recipients.reserveSplit.tooltip')}
          className="mb-0 lg:col-span-5 sm:mb-0"
        />
        <AllocationSplitBar
          segments={segments}
          label={t('recipients.reserveSplit.label')}
          unavailableLabel={tCommon('status.unavailable')}
          className="lg:col-span-7 lg:pt-2"
        />
      </section>
    </PageShell>
  );
};

/**
 * "Finalized cycle records only", with its definition: the scope of every
 * figure and row on the page, for the header's meta line.
 */
export function AllocationScopeNote() {
  const t = useTranslations('allocation');
  return (
    <span className="inline-flex items-center gap-1">
      <span>{t('recipients.header.scope')}</span>
      <InfoTooltip
        content={t('recipients.header.scopeTooltip')}
        label={t('recipients.header.scope')}
        iconClassName="size-3.5"
      />
    </span>
  );
}

export default AllocationRecipientsPage;
