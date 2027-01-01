'use client';

import { ImageIcon, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { filmClock } from '@/lib/nftMetadata/galleryFilms';
import { cn } from '@/lib/utils';
import { formatId } from '@/utils/format/ids';

import type { GalleryNFTData } from './galleryTypes';

interface Props {
  work: GalleryNFTData;
  onOpen: (tokenId: number) => void;
  onPlay?: (tokenId: number) => void;
  compact?: boolean;
}

const control =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control text-subtle transition-colors hover:text-foreground focus-visible:text-foreground motion-reduce:transition-none';

/** The plate links to its record. The two separate controls under the label
 * open images or the published movie in place, including on touch screens. */
export function GalleryMediaActions({ work, onOpen, onPlay, compact = false }: Props) {
  const t = useTranslations('traits');
  const detail = useTranslations('detail');
  const id = formatId(work.TokenId);
  const imageLabel = detail('ink.image') + ' · ' + t('card.quickViewAria', { id });
  const duration = work.film ? filmClock(work.film.duration) : undefined;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center type-caption',
        compact ? 'justify-end gap-x-1' : 'mt-1 justify-between gap-x-2 @container/media',
      )}
      data-testid="gallery-media"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={imageLabel}
        title={imageLabel}
        className={cn(control, !compact && 'justify-start gap-1.5')}
        data-testid="quick-view-button"
        onClick={() => onOpen(work.TokenId)}
      >
        <ImageIcon
          aria-hidden
          className={cn('size-4 shrink-0', !compact && '@max-[10rem]/media:hidden')}
        />
        {!compact && <span>{detail('ink.image')}</span>}
      </button>
      {duration && onPlay ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => onPlay(work.TokenId)}
          className={cn(control, !compact && 'gap-1.5 text-foreground')}
          title={detail('gravity.film') + ' · ' + duration + ' · ' + id}
          data-testid="gallery-play-film"
        >
          <Play aria-hidden className="size-3.5 shrink-0 fill-current" />
          <span className={cn(compact ? 'sr-only' : '@max-[12rem]/media:sr-only')}>
            {detail('gravity.film')}
          </span>
          <bdi className="font-mono text-subtle tabular-nums" dir="ltr">
            {duration}
          </bdi>
          <span className="sr-only">{t('quickView.title', { id })}</span>
        </button>
      ) : null}
    </div>
  );
}
