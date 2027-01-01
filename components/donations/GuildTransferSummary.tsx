import { ArrowRight, Sprout } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { getSiteRoute, resolveRouteHref, type SiteHost } from '@/config/siteNav';
import type { summarizeGuildTransfers } from '@/lib/protocolGuild';
import { formatUnixTsLabel, toIsoDateTime } from '@/utils/format/dates';
import { SiteLink } from '@/components/layout/SiteLink';
import { Amount } from '@/components/ui/amount';
import { Skeleton } from '@/components/ui/skeleton';

interface GuildTransferSummaryProps {
  host: SiteHost;
  /** Undefined while loading, null if the transfer history could not be read. */
  summary: ReturnType<typeof summarizeGuildTransfers> | undefined;
}

/** The same receipt total and route to its evidence on both hosts. */
export function GuildTransferSummary({ host, summary }: GuildTransferSummaryProps) {
  const locale = useLocale();
  const t = useTranslations('publicGoods');
  const common = useTranslations('common');
  const { href, kind } = resolveRouteHref(getSiteRoute('publicGoodsRetrievals'), host, locale);

  return (
    <div data-figure="guild" className="@container min-w-0">
      <p className="flex items-center gap-2 type-label text-muted-foreground">
        <Sprout aria-hidden className="size-5 shrink-0 text-track-public-goods" />
        <span>{t('guild.forwarded')}</span>
      </p>
      <div aria-live="polite" aria-atomic="true" className="mt-3 min-h-18 @min-[24rem]:min-h-26">
        {summary === undefined ? (
          <>
            <Skeleton className="h-9 w-56 max-w-full @min-[24rem]:h-16" />
            <span className="sr-only">{common('status.loading')}</span>
          </>
        ) : summary === null ? (
          <p className="type-body-md text-muted-foreground">{t('guild.unavailable')}</p>
        ) : (
          <>
            <Amount
              value={summary.totalWei}
              unit="ETH"
              className="block type-figure-lg @min-[24rem]:type-figure-xl"
              unitClassName="type-figure-md text-subtle @min-[24rem]:type-figure-lg"
            />
            <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 type-body-sm text-muted-foreground">
              <span>{t('guild.transfers', { count: summary.count })}</span>
              {summary.latest !== null ? (
                <span className="border-s border-rule ps-3">
                  {t('guild.latest')}{' '}
                  <time dateTime={toIsoDateTime(summary.latest)}>
                    {formatUnixTsLabel(summary.latest, false, locale)}
                  </time>
                </span>
              ) : null}
            </p>
          </>
        )}
      </div>
      <SiteLink
        href={href}
        kind={kind}
        className="link group mt-2 inline-flex min-h-11 items-center gap-2 type-label"
      >
        {t('guild.history')}
        <ArrowRight
          aria-hidden
          className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
        />
      </SiteLink>
    </div>
  );
}
