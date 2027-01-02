'use client';

import { lazy, Suspense, useRef, useState, useTransition } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';

import { SiteLink } from '@/components/layout/SiteLink';
import { Button } from '@/components/ui/button';
import { formatId } from '@/utils/format/ids';
import { getLocaleConfig } from '@/i18n/localeConfig';
import { formatCount } from '@/utils/format/numbers';
import { cn } from '@/lib/utils';

import { RECIPIENT_SERIES, exhibitWork } from './featured-art';
import {
  VIEWS,
  viewQuery,
  viewSources,
  zoomSources,
  type ArtworkView,
  type ShowcaseArtwork,
} from './showcase-art';
import { useSignatureLabel } from './signatureLabel';
import styles from './FocusView.module.css';
import landing from './Landing.module.css';

const Lightbox = lazy(() =>
  import('@/components/nft/ArtLightbox').then(({ ArtLightbox }) => ({ default: ArtLightbox })),
);

type Props = {
  work: ShowcaseArtwork;
  view: ArtworkView;
  base: string;
  onOpen: () => void;
  onStep: (direction: 1 | -1) => void;
  onSelect: (index: number) => void;
  onView: (next: ArtworkView) => void;
};

/** Use the gallery's native-resolution viewer only on request. The underlying
 * exhibit keeps its selection when focus returns to the launch button. */
export function FocusView({ work, view, base, onOpen, onStep, onSelect, onView }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const t = useTranslations('landing.artwork');
  const medium = useTranslations('landing.expressions');
  const label = useSignatureLabel();
  const locale = useLocale();
  const camera = useTranslations('detail.gravity');
  const plate = exhibitWork(work);
  const space = getLocaleConfig(locale).wordSpacing ? ' ' : '';
  const caption =
    view !== 'gravity'
      ? medium(view === 'light' ? 'lightLine' : 'inkLine')
      : plate
        ? `${camera(plate.photograph)} · ${camera('step')}${space}${formatCount(plate.recordedStep, locale)}`
        : undefined;
  const title = label.text(work) + ' · ' + medium(view === 'gravity' ? 'title' : view);
  return (
    <Suspense fallback={null}>
      <Button
        ref={trigger}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('enlarge')}
        title={t('enlarge')}
        aria-haspopup="dialog"
        className={landing.scriptedControl}
        loading={pending}
        onClick={() => {
          onOpen();
          startTransition(() => setOpen(true));
        }}
      >
        <Maximize2 aria-hidden />
      </Button>
      {open ? (
        <Lightbox
          open={open}
          onOpenChange={setOpen}
          returnFocusRef={trigger}
          sources={viewSources(work, view)}
          zoomSources={zoomSources(work, view)}
          alt={title}
          title={title}
          caption={caption}
          unavailableLabel={t('unavailable')}
          onStep={onStep}
          controls={
            <div className={styles.footer}>
              <div className={styles.toolbar}>
                <Button
                  variant="ghost"
                  type="button"
                  size="icon"
                  aria-label={t('previous')}
                  onClick={() => onStep(-1)}
                >
                  <ChevronLeft aria-hidden />
                </Button>
                <div role="group" aria-label={t('view')} className={styles.options}>
                  {VIEWS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="type-label"
                      aria-pressed={view === item}
                      onClick={() => onView(item)}
                    >
                      {medium(item === 'gravity' ? 'title' : item)}
                    </button>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  type="button"
                  size="icon"
                  aria-label={t('next')}
                  onClick={() => onStep(1)}
                >
                  <ChevronRight aria-hidden />
                </Button>
              </div>
              <div className={styles.works}>
                {RECIPIENT_SERIES.map((piece, i) => (
                  <button
                    type="button"
                    key={piece.TokenId}
                    aria-pressed={piece.TokenId === work.TokenId}
                    aria-label={t('showPiece', { id: formatId(piece.TokenId) })}
                    onClick={() => onSelect(i)}
                  >
                    <Image
                      src={
                        view === 'light'
                          ? piece.imageSrc
                          : `/images/landing/signature-${piece.TokenId}-${view}.webp`
                      }
                      width={80}
                      height={52}
                      alt=""
                    />
                  </button>
                ))}
              </div>
              <SiteLink
                kind="crossHost"
                href={base + viewQuery(work, view)}
                className={cn('link-quiet type-label', styles.record)}
              >
                {medium('details')} <ArrowUpRight aria-hidden className="size-4" />
              </SiteLink>
            </div>
          }
        />
      ) : null}
    </Suspense>
  );
}
