'use client';

import { ArrowRight, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { Amount } from '@/components/ui/amount';
import { participantAddress } from '@/components/winnings/participantAddress';
import { useHydrated } from '@/hooks/useHydrated';
import { useWalletResults } from '@/hooks/useWalletResults';
import { useActiveWeb3React } from '@/hooks/web3';
import {
  cycleOutcome,
  deliveryAmounts,
  retrievalState,
  type ResultAmounts,
  type WalletCycleResult,
} from '@/lib/cycle-history/results';
import { cn } from '@/lib/utils';
import { formatAddress } from '@/utils/format';

export function ResultAmountsLine({
  values,
  hero = false,
}: {
  values: ResultAmounts;
  hero?: boolean;
}) {
  const t = useTranslations('myPages');
  return (
    <span
      className={cn(
        'flex flex-wrap items-baseline gap-x-4 gap-y-2 tabular-nums',
        hero ? 'type-figure-md sm:type-figure-lg gap-x-5' : 'type-label',
      )}
    >
      {values.ethWei > 0n && (
        <Amount
          value={values.ethWei}
          unit="ETH"
          unitClassName={hero ? 'type-body-sm' : undefined}
        />
      )}
      {values.cstWei > 0n && (
        <Amount
          value={values.cstWei}
          unit="CST"
          unitClassName={hero ? 'type-body-sm' : undefined}
        />
      )}
      {values.tokenIds.length > 0 && (
        <span className="whitespace-nowrap">
          {t('nftTransfer.review.count', { count: values.tokenIds.length })}
        </span>
      )}
    </span>
  );
}

/** A cycle total can include ETH already delivered and ETH held in two
 * different places. Label each outstanding amount next to its own status. */
export function RetrievalSummary({ result }: { result: WalletCycleResult }) {
  const t = useTranslations('myPages');
  const state = retrievalState(result);
  const { pendingEthWei, pendingAnchorWei, pendingAttachments } = result;
  const { waiting, otherWei } = deliveryAmounts(result);
  if (!result.sources.length)
    return <span className="type-label text-subtle">{t('results.none')}</span>;
  if (state === 'complete' && !otherWei && !result.attachments.some((a) => a.otherRecipient))
    return <span className="type-label text-positive">{t('results.complete')}</span>;
  return (
    <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1 type-label text-attention">
      {(otherWei > 0n || result.attachments.some((a) => a.otherRecipient)) && (
        <span>
          {t('results.other')} {otherWei > 0n && <Amount value={otherWei} unit="ETH" />}
        </span>
      )}
      {state === 'unknown' && <span>{t('results.unknown')}</span>}
      {waiting && (
        <span className="inline-flex flex-wrap items-baseline gap-x-2">
          <span>{t('results.pending')}</span>
          {pendingEthWei !== null && pendingEthWei > 0n && (
            <Amount value={pendingEthWei} unit="ETH" />
          )}
          {!!pendingAttachments && (
            <span>
              {t('statistics.page.sections.claimableAssets')} · {pendingAttachments}
            </span>
          )}
        </span>
      )}
      {pendingAnchorWei > 0n && (
        <span className="inline-flex flex-wrap items-baseline gap-x-2 text-primary">
          <span>{t('results.held')}</span>
          <Amount value={pendingAnchorWei} unit="ETH" />
        </span>
      )}
    </span>
  );
}

/** One query for the connected address, shared by all strips in the archive. */
export function WalletResultStrip({
  cycle,
  compact = false,
  publicAddress,
}: {
  cycle: number;
  compact?: boolean;
  publicAddress?: string;
}) {
  const t = useTranslations('myPages');
  const nav = useTranslations('nav');
  const common = useTranslations('common');
  const { account } = useActiveWeb3React();
  const connected = useHydrated() ? account : null;
  const lookup = participantAddress(publicAddress);
  const address = publicAddress === undefined ? connected : lookup;
  const href = `/my-results?cycle=${cycle}` + (lookup ? '&address=' + lookup : '');
  const query = useWalletResults(address);
  const result = query.isError ? undefined : query.data?.get(cycle);
  if (compact) {
    if (!address) return null;
    const state = result ? cycleOutcome(result) : 'unknown';
    return (
      <Link
        href={href}
        prefetch={false}
        className={cn(
          'type-caption inline-flex min-h-11 max-w-full items-center gap-1 hover:underline',
          result?.sources.length
            ? state === 'held'
              ? 'text-primary'
              : state === 'complete'
                ? 'text-positive'
                : 'text-attention'
            : 'text-muted-foreground',
        )}
      >
        <span className="sr-only">
          {nav('routes.myResults.label')} · {t('shared.cycleNumber', { cycle })}
          {lookup && ' · ' + lookup}
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          {query.isPending
            ? common('status.loadingEllipsis')
            : !result
              ? t('shared.unavailable')
              : t(state === 'complete' ? 'results.allocated' : `results.${state}`)}
        </span>
        <ArrowRight aria-hidden className="size-3.5 shrink-0" />
      </Link>
    );
  }
  return (
    <Link
      href={href}
      prefetch={false}
      className="type-body-sm my-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control border border-rule bg-surface px-4 py-3 hover:border-primary hover:text-primary"
    >
      <span className="inline-flex items-center gap-2">
        <Wallet aria-hidden className="size-4 shrink-0" />
        {lookup ? t('results.public') : nav('routes.myResults.label')}
        <span className="sr-only">{t('shared.cycleNumber', { cycle })}</span>
        {address && <span className="type-hash text-subtle">{formatAddress(address)}</span>}
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {!address ? (
          t('allocations.lookup.label')
        ) : query.isPending ? (
          common('status.loadingEllipsis')
        ) : !result ? (
          t('shared.unavailable')
        ) : (
          <>
            {!!result.sources.length && (
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="type-caption text-subtle">{t('results.allocated')}</span>
                <ResultAmountsLine values={result} />
              </span>
            )}
            <RetrievalSummary result={result} />
          </>
        )}
        <ArrowRight aria-hidden className="size-4 shrink-0" />
      </span>
    </Link>
  );
}
