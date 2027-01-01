import { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { highlight, type Metric, type Recipient } from '@/lib/landing/recipients';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import { shortHex } from '@/utils/format/ids';
import { cn } from '@/lib/utils';
import { SiteLink } from '@/components/layout/SiteLink';
import { Amount } from '@/components/ui/amount';

import styles from './Recipients.module.css';

/** A small, repeatable orbit for each wallet. This represents the address, not an NFT. */
function AddressOrbit({ address }: { address: string }) {
  const gradient = useId();
  const byte = (offset: number) => parseInt(address.slice(offset, offset + 2), 16);
  const color = (offset: number) => `hsl(var(--data-${1 + (byte(offset) % 7)}))`;
  const count = 5 + (byte(12) % 5);
  return (
    <svg
      className={styles.orbit}
      viewBox="0 0 48 48"
      width="48"
      height="48"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={color(2)} />
          <stop offset="1" stopColor={color(6)} />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill={color(2)} fillOpacity=".12" />
      <g stroke={`url(#${gradient})`} fill="none">
        {Array.from({ length: count }, (_, i) => (
          <ellipse
            key={i}
            cx="24"
            cy="24"
            rx="17"
            ry={4 + (byte(8) % 6)}
            transform={`rotate(${byte(10) + (i * 180) / count} 24 24)`}
          />
        ))}
      </g>
    </svg>
  );
}

export function RecipientLink({ address }: { address: string }) {
  const locale = useLocale();
  return (
    <SiteLink
      href={localizeCrossHostHref(`${APP_ORIGIN}/user/${address}`, locale)}
      kind="crossHost"
      title={address}
      className="link-quiet inline-flex min-h-11 items-center gap-2.5 text-foreground"
    >
      <AddressOrbit address={address} />
      <bdi className="type-mono-md whitespace-nowrap">{shortHex(address)}</bdi>
      <ArrowRight className="size-4 shrink-0 text-subtle" aria-hidden />
    </SiteLink>
  );
}

export function RecipientHighlight({ recipient }: { recipient: Recipient }) {
  const t = useTranslations('landing.hall');
  const moment = highlight(recipient.history);
  if (moment.kind === 'consecutive') return t('consecutive', { count: moment.count });
  if (moment.kind === 'collection')
    return t('collection', { count: moment.count, cycle: moment.cycle });
  return t(moment.kind, { cycle: moment.cycle });
}

type Totals = Pick<Recipient, 'eth' | 'cst' | 'nfts'>;

/** The same precision and exact value on hover as the app's public records. */
export function AllocationValue({
  totals,
  metric,
  className,
  unitClassName,
}: {
  totals: Totals;
  metric: Metric;
  className?: string;
  unitClassName?: string;
}) {
  const t = useTranslations('landing.hall');
  if (metric === 'nfts')
    return (
      <data value={totals.nfts} className={cn('whitespace-nowrap tabular-nums', className)}>
        {t.rich('nftCount', {
          count: totals.nfts,
          unit: (chunks) => (
            <span className={cn('text-muted-foreground', unitClassName)}>{chunks}</span>
          ),
        })}
      </data>
    );
  return (
    <Amount
      value={totals[metric]}
      context="hero"
      unit={metric === 'eth' ? 'ETH' : 'CST'}
      className={className}
      unitClassName={unitClassName}
    />
  );
}
