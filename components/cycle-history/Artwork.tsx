'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowUpRight, RefreshCw } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { ArtFrame, PendingPlate } from '@/components/ui/art-frame';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/section-header';
import { AddressChip } from '@/components/ui/address-chip';
import { signatureMedia, signatureSources } from '@/components/nft/signatureMedia';
import { useSignatureIndex, type SignatureArtState } from '@/components/winnings/useSignatureIndex';
import { formatId } from '@/utils/format';
import { participantHref } from '@/lib/cycle-history/summary';

export function TokenArt({
  id,
  seed,
  loading,
  sizes = '74px',
  showStatus = false,
  onUnavailable,
}: {
  id: number;
  seed?: string | number;
  loading?: boolean;
  sizes?: string;
  showStatus?: boolean;
  onUnavailable?: () => void;
}) {
  const t = useTranslations('detail');
  const [unavailable, setUnavailable] = useState(false);
  return loading ? (
    <PendingPlate busy density="compact" />
  ) : (
    <>
      <ArtFrame
        onStatusChange={(status) => {
          if (showStatus) setUnavailable(status === 'unavailable');
          if (status === 'unavailable' && seed != null) onUnavailable?.();
        }}
        sources={signatureSources(signatureMedia(seed))}
        alt=""
        sizes={sizes}
        density="compact"
        unavailableLabel={t('image.artworkUnavailable')}
        unavailableDetail={formatId(id)}
      />
      {showStatus && unavailable && (
        <span className="type-caption block text-subtle">{t('image.artworkUnavailable')}</span>
      )}
    </>
  );
}

interface CollectionProps {
  tokens: readonly (readonly [number, string, number?])[];
  cycle?: number;
  seed: (id: number) => string | number | undefined;
  artState: (id: number) => SignatureArtState;
}

export function ParticipantCollection(props: Pick<CollectionProps, 'tokens'>) {
  const index = useSignatureIndex({ enabled: props.tokens.length > 0 });
  return (
    <SignatureCollection
      {...props}
      seed={(id) => index.get(id)?.seed}
      artState={() => index.state}
    />
  );
}

export function SignatureCollection({ tokens, cycle, seed, artState }: CollectionProps) {
  const t = useTranslations('allocation');
  const [full, setFull] = useState(false);
  const errors = useTranslations('errors');
  const [missing, setMissing] = useState<Set<number>>(() => new Set());
  const [retries, setRetries] = useState<Record<number, number>>({});
  const retryMissing = () => {
    setRetries((prev) => {
      const next = { ...prev };
      for (const id of missing) next[id] = (next[id] ?? 0) + 1;
      return next;
    });
    setMissing(new Set());
  };

  if (!tokens.length) return null;
  const shown = full ? tokens : tokens.slice(0, 12);
  return (
    <section className="mb-[var(--block-gap)]" aria-labelledby="cycle-collection">
      <SectionHeader
        headingId="cycle-collection"
        title={t('history.collection')}
        actions={
          tokens.length > 12 ? (
            <Button
              variant="outline"
              size="sm"
              aria-expanded={full}
              onClick={() => setFull((s) => !s)}
            >
              {full ? t('history.less') : t('history.showAll', { count: tokens.length })}
            </Button>
          ) : null
        }
      />
      {shown.some(([id]) => missing.has(id)) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-control bg-surface px-4 py-2">
          <p className="type-body-sm text-muted-foreground">{t('art.failed')}</p>
          <Button size="sm" variant="quiet" onClick={retryMissing}>
            <RefreshCw aria-hidden />
            {errors('state.retry')}
          </Button>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {shown.map(([id, address, fromCycle]) => (
          <li key={id} className="min-w-0">
            <Link href={`/detail/${id}`} prefetch={false} className="link-quiet block">
              <TokenArt
                key={retries[id] ?? 0}
                onUnavailable={() =>
                  setMissing((prev) => (prev.has(id) ? prev : new Set([...prev, id])))
                }
                id={id}
                seed={seed(id)}
                loading={artState(id) === 'loading'}
                sizes="(min-width:1024px) 13rem, 42vw"
              />
              <span className="mt-2 flex items-center gap-1.5 type-mono">
                {formatId(id)}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </span>
            </Link>
            {cycle !== undefined ? (
              <AddressChip
                address={address}
                href={participantHref(address, cycle)}
                variant="plain"
                showCopy={false}
                wrapLabel
                className="mt-1 type-caption text-subtle"
              />
            ) : fromCycle !== undefined ? (
              <Link
                className="link-quiet type-caption text-subtle"
                href={participantHref(address, fromCycle)}
              >
                {t('formats.cycle', { cycle: fromCycle })}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
