'use client';

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type FocusEvent,
} from 'react';
import { ArrowDown, ChevronLeft, ChevronRight, LayoutGrid, Pause, Play } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import type { LandingHeroArtContent } from '@/content/landing';

import { METRICS, type Recipient, type RecipientReport } from '@/lib/landing/recipients';
import { formatId, shortHex } from '@/utils/format/ids';
import { formatAmount } from '@/utils/format/numbers';
import { classifyHref } from '@/config/siteNav';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import { milestone } from '@/lib/landing/engagement';
import { cn } from '@/lib/utils';
import { SiteLink } from '@/components/layout/SiteLink';
import {
  ART_PLATE_CLASS,
  ArtImage,
  PendingPlate,
  WallLabelMeta,
  renditionSrcSet,
  useArtSourceChain,
} from '@/components/ui/art-frame';
import { Button } from '@/components/ui/button';

import { FILM_SIGNATURE, RECIPIENT_SERIES } from './featured-art';
import { AllocationValue, RecipientHighlight, RecipientLink } from './Recipient';
import { SelectWork } from './ExhibitSelection';
import { FocusView } from './FocusView';
import { ViewPicker } from './ViewPicker';
import { SectionLink } from './SectionLink';
import {
  showcaseArtworks,
  viewSources,
  viewQuery,
  type ArtworkView,
  type ShowcaseArtwork,
} from './showcase-art';
import { useSignatureLabel } from './signatureLabel';
import { useArtMotionAllowed, useHydrated, useOnScreen } from './useArtMotion';
import { useLandingShowcaseTokens } from './useLandingShowcaseTokens';
import styles from './Landing.module.css';
import records from './Recipients.module.css';

/** How long each Signature holds the plate while the rotation runs. */
export const ROTATION_INTERVAL_MS = 12_000;

/** Never leave a previous recipient's work under the new label on a slow connection. */
const PREVIEW_DELAY_MS = 180;

const PLATE_SIZES = '(min-width: 90rem) 47rem, (min-width: 48rem) 54vw, 100vw';

/** Loads an artwork's first source the way the plate will, so the swap never flashes. */
function preloadArtwork(artwork: ShowcaseArtwork, view: ArtworkView): Promise<boolean> {
  const [first] = viewSources(artwork, view);
  if (!first) return Promise.resolve(false);
  return new Promise((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    if (typeof first === 'string') {
      image.src = first;
    } else {
      image.sizes = PLATE_SIZES;
      image.srcset = renditionSrcSet(first);
      image.src = first[0]?.src ?? '';
    }
  });
}

/**
 * One Signature on the plate. An entering layer stays transparent until its
 * image has loaded, then fades in over the layer beneath; `onEntered` fires
 * once it is fully opaque, so the layer beneath can go.
 */
function PlateLayer({
  artwork,
  view,
  alt,
  unavailableLabel,
  entering,
  onEntered,
}: {
  artwork: ShowcaseArtwork;
  view: ArtworkView;
  alt: string;
  unavailableLabel: string;
  entering: boolean;
  onEntered?: () => void;
}) {
  const sources = viewSources(artwork, view);
  const chain = useArtSourceChain(sources);
  const [delayed, setDelayed] = useState(false);
  const ready = chain.status !== 'loading';
  const first = sources[0];
  const preview = artwork.imageSrc && typeof first !== 'string' ? first?.[0] : undefined;

  useEffect(() => {
    if (!entering || ready) return;
    const timer = window.setTimeout(() => {
      setDelayed(true);
      onEntered?.();
    }, PREVIEW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [entering, ready, onEntered]);

  return (
    <div
      className={cn('absolute inset-0', entering && (ready ? styles.plateEnter : 'opacity-0'))}
      onAnimationEnd={entering ? onEntered : undefined}
    >
      {delayed && !ready ? (
        <div aria-hidden className="absolute inset-0 bg-art-ground">
          {preview ? (
            <ArtImage
              source={[preview]}
              alt=""
              sizes={PLATE_SIZES}
              loading="eager"
              className="size-full object-contain"
              onError={() => setDelayed(false)}
            />
          ) : (
            <PendingPlate busy />
          )}
        </div>
      ) : null}
      {chain.source === null ? (
        <PendingPlate label={unavailableLabel} detail={formatId(artwork.TokenId)} alt={alt} />
      ) : (
        <ArtImage
          source={chain.source}
          alt={alt}
          sizes={PLATE_SIZES}
          onError={chain.onError}
          onLoad={chain.onLoad}
          className="size-full object-contain"
        />
      )}
    </div>
  );
}

/**
 * The hero's exhibit: a Signature on its black plate at the native ratio,
 * with its wall label beneath. The bundled featured pieces paint first
 * (even offline); the collection joins once it answers. While motion is
 * allowed the plate crossfades to the next piece every twelve seconds,
 * holding still while it is hovered, focused, off screen or paused, and
 * never under reduced motion or Save-Data, where the visitor steps through
 * the pieces alone. A piece is preloaded before it takes the plate, and one
 * that cannot load is skipped.
 */
export function HeroArtShowcase({
  art,
  report,
  hallTitle,
  children,
}: {
  art: LandingHeroArtContent;
  report: RecipientReport;
  hallTitle: string;
  children?: ReactNode;
}) {
  const locale = useLocale();
  const t = useTranslations('landing.artwork');
  const label = useSignatureLabel();
  const selectWork = useContext(SelectWork);
  const showcase = useLandingShowcaseTokens();
  const hall = useTranslations('landing.hall');
  const expressions = useTranslations('landing.expressions');
  const recipients = useMemo(() => {
    const byId = new Map<number, Recipient>();
    for (const recipient of report.recipients) {
      for (const credit of recipient.history) {
        for (const id of credit.tokens) byId.set(id, recipient);
      }
    }
    return byId;
  }, [report]);
  const artworks = useMemo(() => {
    // A preview server can list different tokens with the same ids. Only
    // pair published Arbitrum art with the original Arbitrum allocations.
    const tokens = process.env.NEXT_PUBLIC_NETWORK === 'mainnet' ? showcase.tokens : [];
    return showcaseArtworks(tokens, RECIPIENT_SERIES).filter((piece) =>
      recipients.has(piece.TokenId),
    );
  }, [showcase.tokens, recipients]);
  const motionAllowed = useArtMotionAllowed();
  const hydrated = useHydrated();
  const figureRef = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(figureRef);

  const [index, setIndex] = useState(0);
  const [view, setView] = useState<ArtworkView>('gravity');
  const [previous, setPrevious] = useState<{ artwork: ShowcaseArtwork; view: ArtworkView } | null>(
    null,
  );
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const skipped = useRef(new Set<string>());
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const count = artworks.length;
  const current = artworks[index % count] ?? artworks[0]!;
  const tokenLabel = formatId(current.TokenId);
  const recipient = recipients.get(current.TokenId)!;
  const unavailableLabel = t('unavailable');
  const canRotate = motionAllowed && count > 1;
  const rotating = canRotate && !paused && !hovered && !focused && onScreen;

  const select = (nextIndex: number, nextView: ArtworkView = view) => {
    // Give the visitor time to compare the same paths across all three views.
    setPaused(true);
    if (nextIndex === index && nextView === view) return;
    milestone('art', nextIndex === index ? nextView : 'work');
    setPrevious(motionAllowed ? { artwork: current, view } : null);
    setIndex(nextIndex);
    setView(nextView);
    const next = artworks[nextIndex]!;
    selectWork?.(next);
    const nextRecipient = recipients.get(next.TokenId)!;
    setAnnouncement(
      [
        next.TokenName?.trim() ? `${label.text(next)} ${formatId(next.TokenId)}` : label.text(next),
        expressions(nextView === 'gravity' ? 'title' : nextView),
        hall('recipient'),
        shortHex(nextRecipient.address),
        hall('totals', { cycle: report.through }),
        formatAmount(nextRecipient.eth, { locale, unit: 'ETH', context: 'hero' }),
        formatAmount(nextRecipient.cst, { locale, unit: 'CST', context: 'hero' }),
        hall.markup('nftCount', { count: nextRecipient.nfts, unit: (label) => label }),
      ].join(', '),
    );
  };
  const step = (direction: 1 | -1) => select((index + direction + count) % count);

  useEffect(() => {
    if (!rotating) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      // Walk forward to the next piece that loads; give up after one lap.
      for (let offset = 1; offset < count; offset += 1) {
        const candidate = (index + offset) % count;
        const key = view + artworks[candidate]!.TokenId;
        if (skipped.current.has(key)) continue;
        const loaded = await preloadArtwork(artworks[candidate]!, view);
        if (cancelled) return;
        if (loaded) {
          setPrevious({ artwork: current, view });
          setIndex(candidate);
          selectWork?.(artworks[candidate]!);
          return;
        }
        skipped.current.add(key);
      }
    }, ROTATION_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [rotating, index, count, artworks, view, current, selectWork]);

  const clearPrevious = useCallback(() => setPrevious(null), []);

  const releaseFocus = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  const detailBase = localizeCrossHostHref(`${APP_ORIGIN}/detail/${current.TokenId}`, locale);
  const detailHref = detailBase + viewQuery(current, view);
  const medium = expressions(view === 'gravity' ? 'title' : view);
  const galleryHref = localizeCrossHostHref(`${APP_ORIGIN}/gallery`, locale);

  return (
    <div
      className={styles.exhibit}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={releaseFocus}
    >
      <figure
        ref={figureRef}
        className={styles.showcase}
        data-testid="hero-art-showcase"
        data-view={view}
        data-rotating={rotating ? 'true' : 'false'}
      >
        <SiteLink
          href={detailHref}
          kind={classifyHref(detailHref, 'landing')}
          aria-label={art.viewAriaLabel.replace('{tokenLabel}', tokenLabel) + ' · ' + medium}
          aria-keyshortcuts={hydrated ? 'ArrowLeft ArrowRight' : undefined}
          data-testid="hero-art-link"
          className={cn(ART_PLATE_CLASS, 'block w-full', styles.heroPlate)}
          onKeyDown={(event) => {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            step(event.key === 'ArrowRight' ? 1 : -1);
          }}
          onPointerDown={(event) => {
            swiped.current = false;
            touch.current =
              event.pointerType === 'touch' && event.isPrimary
                ? { x: event.clientX, y: event.clientY }
                : null;
          }}
          onPointerCancel={() => {
            touch.current = null;
          }}
          onPointerUp={(event) => {
            const start = touch.current;
            touch.current = null;
            if (!start || !event.isPrimary) return;
            const distance = event.clientX - start.x;
            if (
              Math.abs(distance) < 44 ||
              Math.abs(distance) < 2 * Math.abs(event.clientY - start.y)
            )
              return;
            swiped.current = true;
            step(distance < 0 ? 1 : -1);
          }}
          onClick={(event) => {
            // Some touch browsers synthesize a click after a drag. Preserve
            // keyboard activation and taps, but never open the next work by accident.
            if (swiped.current && event.detail) event.preventDefault();
            swiped.current = false;
          }}
        >
          {motionAllowed && previous ? (
            <PlateLayer
              key={previous.artwork.TokenId + previous.view}
              artwork={previous.artwork}
              view={previous.view}
              alt=""
              unavailableLabel={unavailableLabel}
              entering={false}
            />
          ) : null}
          <PlateLayer
            key={current.TokenId + view}
            artwork={current}
            view={view}
            alt={art.artworkAlt.replace('{tokenLabel}', tokenLabel) + ' · ' + medium}
            unavailableLabel={unavailableLabel}
            entering={motionAllowed && previous !== null}
            onEntered={clearPrevious}
          />
        </SiteLink>
        <figcaption>
          <div className={styles.wallLabel}>
            <div className={styles.wallLabelText}>
              {/* The title opens the same page as the plate: one target for the
              pointer, one tab stop (the plate) for the keyboard. */}
              <SiteLink
                href={detailHref}
                kind={classifyHref(detailHref, 'landing')}
                tabIndex={-1}
                aria-hidden="true"
                className="link-quiet type-body-md font-medium text-foreground [overflow-wrap:anywhere]"
              >
                {label.title(current)}
              </SiteLink>
              <WallLabelMeta
                items={[
                  ...label.meta(current),
                  current.TokenId === FILM_SIGNATURE.TokenId ? t('inFilm') : null,
                ]}
                className="me-0 pe-0"
              />
            </div>
            <div className={styles.wallControls}>
              <FocusView
                work={current}
                view={view}
                base={detailBase}
                onOpen={() => {
                  setPaused(true);
                  milestone('art', 'enlarge');
                }}
                onStep={step}
                onSelect={select}
                onView={(nextView) => select(index, nextView)}
              />
              <SiteLink
                href={galleryHref}
                kind={classifyHref(galleryHref, 'landing')}
                aria-label={art.galleryCta}
                title={art.galleryCta}
                className="link-quiet hidden size-11 items-center justify-center text-muted-foreground hover:text-foreground sm:inline-flex"
              >
                <LayoutGrid aria-hidden className="size-4" />
              </SiteLink>
              {count > 1 ? (
                <div className={cn('flex items-center', styles.scriptedControl)}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => step(-1)}
                    disabled={!hydrated}
                    aria-label={t('previous')}
                  >
                    <ChevronLeft aria-hidden />
                  </Button>
                  {canRotate ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (paused) {
                          setFocused(false);
                          setHovered(false);
                        }
                        setPaused(!paused);
                      }}
                      aria-label={paused ? t('resumeRotation') : t('pauseRotation')}
                    >
                      {/* Solid glyphs: an outlined pause reads as "00" beside a token number. */}
                      {paused ? (
                        <Play aria-hidden fill="currentColor" strokeWidth={0} />
                      ) : (
                        <Pause aria-hidden fill="currentColor" strokeWidth={0} />
                      )}
                    </Button>
                  ) : !hydrated ? (
                    // Holds the pause button's place until the page knows whether
                    // the art may move, so Previous and Next never shift sideways.
                    // Reduced motion never gets the button, so it never holds a place.
                    <span
                      aria-hidden
                      className="size-11 shrink-0 motion-reduce:hidden sm:size-10"
                    />
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => step(1)}
                    disabled={!hydrated}
                    aria-label={t('next')}
                  >
                    <ChevronRight aria-hidden />
                  </Button>
                </div>
              ) : null}
            </div>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {announcement}
            </span>
          </div>
          <ViewPicker
            artwork={current}
            base={detailBase}
            value={view}
            onSelect={(nextView) => select(index, nextView)}
          />
        </figcaption>
      </figure>
      {children}
      <div className={records.spotlight} data-testid="featured-recipient">
        <div className={records.recipient}>
          <p className="type-label text-subtle">{hall('recipient')}</p>
          <RecipientLink address={recipient.address} />
        </div>
        <div className={records.spotlightTotals}>
          <p className="type-label text-subtle">{hall('totals', { cycle: report.through })}</p>
          <div className={records.figures} key={recipient.address}>
            {METRICS.map((metric) => (
              <AllocationValue
                key={metric}
                metric={metric}
                totals={recipient}
                className="type-figure-md xl:type-figure-lg"
                unitClassName="type-label sm:type-body-md"
              />
            ))}
          </div>
        </div>
        <div className={records.more}>
          <p className="type-label text-muted-foreground">
            <RecipientHighlight recipient={recipient} />
          </p>
          <SectionLink
            section="hall"
            className="link-quiet type-body-sm inline-flex min-h-11 items-center gap-2 text-primary"
          >
            {hallTitle}
            <ArrowDown aria-hidden className="size-4" />
          </SectionLink>
        </div>
      </div>
    </div>
  );
}
