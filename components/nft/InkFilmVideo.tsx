'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslations } from 'next-intl';

import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { GravityFilm } from '@/lib/nftMetadata/gravity';
import type { InkFilm } from '@/lib/nftMetadata/ink';
import { mediaFailoverUrl } from '@/utils/urls';
import { Button } from '@/components/ui/button';
import type { ArtStatus } from '@/components/ui/art-frame';

/** Mounted only for the selected film; switching or closing releases the video. */
export function InkFilmVideo({
  film,
  poster,
  subject,
  waitForPlay = false,
  videoRef,
  pauseAtRef,
  onStatusChange,
}: {
  film: InkFilm | GravityFilm;
  poster: string | undefined;
  subject: string;
  /** A missing linked view just became available on a background refresh. */
  waitForPlay?: boolean;
  /** Lets the containing viewer open the selected film in native full screen. */
  videoRef?: RefObject<HTMLVideoElement | null>;
  /** Requests a precise frame, including when a reduced-motion player has no metadata. */
  pauseAtRef?: RefObject<((seconds: number) => void) | null>;
  onStatusChange?: (status: ArtStatus) => void;
}) {
  const t = useTranslations('detail.ink');
  const gravity = useTranslations('detail.gravity');
  const spatial = 'mobile' in film;
  const reducedMotion = usePrefersReducedMotion();
  // A background availability refresh may answer from a different mirror.
  // Keep this viewing session intact until the reader changes the length.
  const [initialUrl] = useState(() =>
    spatial && typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches
      ? film.mobile
      : film.url,
  );
  const [src, setSrc] = useState(initialUrl);
  const pendingSeek = useRef<number | null>(null);
  const [status, setStatus] = useState<ArtStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  // These films are large. Explicitly release the source on close, length
  // changes, and mirror failover instead of relying on detached-node cleanup.
  const attachVideo = useCallback(
    (video: HTMLVideoElement | null) => {
      if (videoRef) videoRef.current = video;
      if (!video) return;
      // StrictMode replays ref setup after cleanup on the same DOM element.
      if (video.getAttribute('src') !== src) video.setAttribute('src', src);
      if (pauseAtRef) {
        // An unready WebKit player can discard a seek. Retain it through mirror
        // changes and consume it once, on the first source that provides a timeline.
        if (pendingSeek.current !== null) video.preload = 'metadata';
        pauseAtRef.current = (time) => {
          video.pause();
          if (video.readyState === 0) {
            pendingSeek.current = time;
            video.preload = 'metadata';
          } else {
            pendingSeek.current = null;
            video.currentTime = time;
          }
        };
      }
      let visible = true;
      const pauseWhenHidden = () => {
        if (!visible || document.visibilityState === 'hidden') video.pause();
      };
      const observer =
        typeof IntersectionObserver === 'undefined'
          ? null
          : new IntersectionObserver(([entry]) => {
              if (!entry) return;
              visible = entry.isIntersecting;
              pauseWhenHidden();
            });
      observer?.observe(video);
      document.addEventListener('visibilitychange', pauseWhenHidden);
      // Autoplay can settle after an offscreen/hidden notification. Guard the
      // play event too, and leave resuming to the reader's native controls.
      video.addEventListener('play', pauseWhenHidden);
      pauseWhenHidden();
      return () => {
        observer?.disconnect();
        document.removeEventListener('visibilitychange', pauseWhenHidden);
        video.removeEventListener('play', pauseWhenHidden);
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (videoRef?.current === video) videoRef.current = null;
        if (pauseAtRef) pauseAtRef.current = null;
      };
    },
    [src, videoRef, pauseAtRef],
  );
  const keepStill =
    waitForPlay ||
    reducedMotion ||
    (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduced');

  function handleError() {
    const fallback = src === initialUrl ? mediaFailoverUrl(initialUrl) : null;
    if (fallback) {
      setSrc(fallback);
      setStatus('loading');
    } else if (spatial && initialUrl !== film.mobile && src !== film.mobile) {
      setSrc(film.mobile);
      setStatus('loading');
    } else setStatus('unavailable');
  }

  return status === 'unavailable' ? (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-art-ground px-6 text-center">
      <p role="status" className="type-body-sm text-subtle">
        {spatial ? gravity('missing') : t('loadError')}
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSrc(initialUrl);
          setStatus('loading');
          setAttempt((value) => value + 1);
        }}
      >
        {t('retry')}
      </Button>
    </div>
  ) : (
    <video
      key={`${src}:${attempt}`}
      ref={attachVideo}
      src={src}
      poster={poster}
      controls
      playsInline
      muted
      autoPlay={!keepStill}
      preload={keepStill ? 'none' : 'metadata'}
      width={3456}
      height={2234}
      aria-label={
        spatial
          ? [subject, gravity('title'), gravity('film')].join(' · ')
          : t('videoLabel', { subject })
      }
      onError={handleError}
      onLoadedMetadata={({ currentTarget }) => {
        const time = pendingSeek.current;
        if (time === null) return;
        pendingSeek.current = null;
        currentTarget.pause();
        currentTarget.currentTime = time;
      }}
      onLoadedData={() => setStatus('loaded')}
      className="h-full w-full bg-art-ground object-contain"
      data-testid={spatial ? 'gravity-film-video' : 'ink-film-video'}
    />
  );
}
