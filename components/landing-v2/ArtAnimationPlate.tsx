'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { formatId } from '@/utils/format/ids';
import { mediaFailoverUrl } from '@/utils/urls';
import { classifyHref } from '@/config/siteNav';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import { milestone } from '@/lib/landing/engagement';
import { cn } from '@/lib/utils';
import { SiteLink } from '@/components/layout/SiteLink';
import { shortSeed } from '@/components/reading/signaturePlates';
import { ART_PLATE_CLASS, ArtFrame, WallLabelMeta } from '@/components/ui/art-frame';
import { Button } from '@/components/ui/button';

import { useSelectedWork } from './ExhibitSelection';
import { showcaseAnimation, showcaseSources, type ShowcaseArtwork } from './showcase-art';
import { useSignatureLabel } from './signatureLabel';
import { useOnScreen } from './useArtMotion';
import styles from './Landing.module.css';

/**
 * How long the animation may take to start before the plate keeps the still:
 * a refused play, a stalled download or a decoder that never starts.
 */
export const ANIMATION_START_TIMEOUT_MS = 10_000;

/** The animation's length until the file reports its own (30 s at 60 fps). */
const ANIMATION_SECONDS = 30;

const PLATE_SIZES = '(min-width: 80rem) 44rem, (min-width: 64rem) 56vw, 100vw';

/**
 * `idle`: the still, nothing requested. `play` / `pause`: the visitor's
 * choice during a run. `ended`: the run finished and the still is back.
 */
type Intent = 'idle' | 'play' | 'pause' | 'ended';

/** `0:08`: minutes and zero-padded seconds, the way a player counts. */
function clockTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

interface ArtAnimationPlateProps {
  /** Template with `{tokenLabel}`: the still's alt text. */
  artworkAlt: string;
  /** Template with `{tokenLabel}`: the title link's accessible name. */
  viewAriaLabel: string;
  /** "Seed", the first stage's own name. */
  seedLabel: string;
}

/**
 * The Art section's plate: one Signature, and on request the 30-second
 * animation of its simulation — the orbit drawing itself, which is what the
 * stages beside it describe. The finished still is the resting state on
 * every screen: the animation opens on a nearly empty black frame, so it
 * never replaces the still by itself. "Play the animation" fetches the video
 * (about 3 MB, never requested before), fades it in over the still once it
 * is actually playing, and lets the reader scrub to a single frame.
 * Seeking first loads the clip paused at that position. It plays once, pauses while the
 * plate is off screen, and crossfades back to the still when it ends; a
 * failed start tries the other media server, then offers a manual retry.
 */
export function ArtAnimationPlate(props: ArtAnimationPlateProps) {
  const artwork = useSelectedWork();
  return <Animation key={artwork.TokenId} artwork={artwork} {...props} />;
}

function Animation({
  artwork,
  artworkAlt,
  viewAriaLabel,
  seedLabel,
}: ArtAnimationPlateProps & { artwork: ShowcaseArtwork }) {
  const locale = useLocale();
  const t = useTranslations('landing.artwork');
  const label = useSignatureLabel();
  const tokenLabel = formatId(artwork.TokenId);

  const plateRef = useRef<HTMLAnchorElement>(null);
  const onScreen = useOnScreen(plateRef);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [intent, setIntent] = useState<Intent>('idle');
  const pendingSeek = useRef<number | null>(null);
  const manualPlay = useRef(false);
  const primary = showcaseAnimation(artwork);
  const [source, setSource] = useState<string | null>(primary);
  // True from the first frame of a run until it ends: the plate then shows
  // the video, playing or held on the visitor's pause.
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(ANIMATION_SECONDS);

  const mountVideo = source !== null && intent !== 'idle';
  const shouldPlay = mountVideo && intent === 'play' && onScreen;

  const tryNextSource = useCallback(() => {
    // Error events and the rejected play() promise can describe the same failure.
    // Repeating this transition for a single URL must never skip the mirror.
    const next = source === primary ? mediaFailoverUrl(primary) : null;
    pendingSeek.current ??= videoRef.current?.currentTime || null;
    setSource(next);
    setStarted(false);
    if (!next) setIntent('idle');
  }, [source, primary, setStarted, setIntent]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (!shouldPlay) {
      video.pause();
      return undefined;
    }
    const startTimer = window.setTimeout(tryNextSource, ANIMATION_START_TIMEOUT_MS);
    const playing = () => window.clearTimeout(startTimer);
    video.addEventListener('playing', playing, { once: true });
    let active = true;
    const result = video.play() as Promise<void> | undefined;
    result?.catch(() => {
      if (active) tryNextSource();
    });
    return () => {
      active = false;
      window.clearTimeout(startTimer);
      video.removeEventListener('playing', playing);
    };
  }, [shouldPlay, tryNextSource]);

  const play = () => {
    manualPlay.current = true;
    if (source === null) {
      pendingSeek.current = null;
      setSource(primary);
    }
    if (intent === 'ended' && videoRef.current) videoRef.current.currentTime = 0;
    if (intent === 'ended' || intent === 'idle') setElapsed(0);
    setIntent('play');
  };

  const seek = (requested: number) => {
    manualPlay.current = false;
    const seconds = Math.max(0, Math.min(requested, duration - 1 / 60));
    setIntent('pause');
    setElapsed(seconds);
    const video = videoRef.current;
    if (video && video.readyState >= 1) video.currentTime = seconds;
    else pendingSeek.current = seconds;
  };

  const showVideo = started && (intent === 'play' || intent === 'pause');
  const detailHref = localizeCrossHostHref(`${APP_ORIGIN}/detail/${artwork.TokenId}`, locale);
  const progress = duration > 0 ? Math.min(1, elapsed / duration) : 0;

  return (
    <figure className={styles.animationFigure}>
      <div className={styles.animationStage}>
        {/* The plate and the title are one destination: the plate is the tab stop. */}
        <SiteLink
          ref={plateRef}
          href={detailHref}
          kind={classifyHref(detailHref, 'landing')}
          aria-label={viewAriaLabel.replace('{tokenLabel}', tokenLabel)}
          className={cn(ART_PLATE_CLASS, 'block w-full')}
        >
          <ArtFrame
            sources={showcaseSources(artwork)}
            alt={artworkAlt.replace('{tokenLabel}', tokenLabel)}
            sizes={PLATE_SIZES}
            unavailableLabel={t('unavailable')}
            unavailableDetail={tokenLabel}
            className="absolute inset-0 shadow-none after:hidden"
          />
          {mountVideo ? (
            <video
              ref={videoRef}
              key={source}
              src={source}
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
              onPlaying={() => {
                setStarted(true);
                if (manualPlay.current) milestone('art', 'animation');
                manualPlay.current = false;
              }}
              onLoadedMetadata={(event) => {
                const seconds = event.currentTarget.duration;
                if (Number.isFinite(seconds) && seconds > 0) setDuration(seconds);
                if (pendingSeek.current !== null) {
                  event.currentTarget.currentTime = pendingSeek.current;
                  pendingSeek.current = null;
                }
              }}
              onSeeked={() => {
                setStarted(true);
                if (intent === 'pause') milestone('art', 'seek');
              }}
              onTimeUpdate={(event) => {
                if (pendingSeek.current === null) setElapsed(event.currentTarget.currentTime);
              }}
              onEnded={() => {
                setIntent('ended');
                setStarted(false);
                setElapsed(duration);
              }}
              onError={tryNextSource}
              className={cn(
                'absolute inset-0 z-[1] size-full object-contain',
                styles.animation,
                showVideo && styles.animationVisible,
              )}
            />
          ) : null}
        </SiteLink>
      </div>
      <figcaption className={styles.animationLabel}>
        <div className={cn(styles.timeline, styles.scriptedControl)}>
          <Button
            type="button"
            variant="outline"
            size="icon"
            loading={intent === 'play' && !started}
            aria-label={
              intent === 'play'
                ? t('pauseAnimation')
                : intent === 'pause'
                  ? t('resumeAnimation')
                  : intent === 'ended'
                    ? t('replayAnimation')
                    : t('playAnimation')
            }
            onClick={() => (intent === 'play' ? setIntent('pause') : play())}
          >
            {intent === 'play' ? (
              <Pause aria-hidden fill="currentColor" strokeWidth={0} />
            ) : (
              <Play aria-hidden fill="currentColor" strokeWidth={0} />
            )}
          </Button>
          {source === null ? (
            <p role="status" className="type-body-sm text-muted-foreground">
              {t('animationUnavailable')}
            </p>
          ) : (
            <>
              <input
                type="range"
                className={styles.animationProgress}
                aria-label={t('seek')}
                min={0}
                max={duration}
                step={0.1}
                value={elapsed}
                aria-valuetext={clockTime(elapsed) + ' / ' + clockTime(duration)}
                onChange={(event) => seek(event.currentTarget.valueAsNumber)}
                style={{ '--progress': progress * 100 + '%' } as CSSProperties}
              />
              <output aria-hidden="true" className="type-caption tabular-nums text-subtle">
                {clockTime(elapsed)} / {clockTime(duration)}
              </output>
            </>
          )}
        </div>
        <div className={styles.animationIdentity}>
          <SiteLink
            href={detailHref}
            kind={classifyHref(detailHref, 'landing')}
            tabIndex={-1}
            aria-hidden="true"
            className="link-quiet type-body-md font-medium text-foreground"
          >
            {label.title(artwork)}
          </SiteLink>
          <WallLabelMeta items={label.meta(artwork)} className="me-0 pe-0" />
          {/* The seed on a line of its own: on a phone it never breaks the facts line. */}
          <p className="type-caption mt-0.5 flex items-baseline gap-1.5 text-subtle">
            {seedLabel}
            <span className="type-hash">{shortSeed(artwork.Seed)}</span>
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
