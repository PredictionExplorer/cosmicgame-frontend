'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Pause, Play, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Wordmark } from '@/components/layout/Wordmark';
import { cn } from '@/lib/utils';
import { useSignatureLabel } from '@/components/ui/signature-label';

import { FILM_SIGNATURE } from './featured-art';
import { observeFilm } from './film-viewing';
import { SectionLink } from './SectionLink';
import { useArtMotionAllowed, useHydrated, useOnScreen } from './useArtMotion';
import styles from './IntroFilm.module.css';

const MEDIA = '/images/landing/genesis';
const PORTRAIT = '(orientation: portrait)';
// Cue points are the edits in both cuts of the 24 fps film.
const CHAPTERS = [
  { start: 0, title: 'seedTitle', body: 'seedBody' },
  { start: 4.5, title: 'motionTitle', body: 'motionBody' },
  { start: 8.5, title: 'signatureTitle', body: 'signatureBody' },
] as const;
const DURATION = 12.5;

type Intent = 'auto' | 'play' | 'pause' | 'ended' | 'manual' | 'failed';

function initialIntent(): Intent {
  // A browser can paint the film briefly before scrolling to a linked section.
  // Keep the poster for those visits until the visitor chooses to play.
  if (typeof window === 'undefined') return 'auto';
  const { hash } = window.location;
  return hash && hash !== '#film' ? 'manual' : 'auto';
}

function timestamp(seconds: number) {
  return `0:${String(Math.floor(seconds)).padStart(2, '0')}`;
}

export function IntroFilm() {
  const t = useTranslations('landing.introFilm');
  const work = useSignatureLabel().text({ tokenId: FILM_SIGNATURE.TokenId });
  const screen = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const inView = useOnScreen(screen, '-8% 0px');
  const motionAllowed = useArtMotionAllowed();
  const hydrated = useHydrated();
  const [intent, setIntent] = useState<Intent>(initialIntent);
  const [posterReady, setPosterReady] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const pendingSeek = useRef<number | null>(null);
  const automatic = intent === 'auto' && motionAllowed && posterReady;
  const mounted =
    (automatic && (inView || hasFrame)) || ['play', 'pause', 'ended'].includes(intent);
  const running = inView && (automatic || intent === 'play');
  const ended = intent === 'ended';
  const failed = intent === 'failed';
  const showContinue =
    ended || failed || (hydrated && !mounted && (intent === 'manual' || !motionAllowed));
  const visibleChapter = mounted && hasFrame ? chapter : 0;
  const current = CHAPTERS[visibleChapter]!;

  useEffect(() => {
    if (mounted && film.current) return observeFilm(film.current, DURATION);
    return undefined;
  }, [mounted]);

  useEffect(() => {
    const video = film.current;
    if (!video) return;
    if (!inView) {
      video.pause();
      return;
    }
    let active = true;
    const framing = window.matchMedia(PORTRAIT);
    const sync = () => {
      const source = `${MEDIA}-${framing.matches ? 'portrait' : 'wide'}.mp4`;
      if (video.getAttribute('src') !== source) {
        // On rotation, enter the other camera cut at the same instant.
        if (video.readyState >= 1) pendingSeek.current = video.currentTime;
        video.src = source;
        if (!running) video.load();
      }
      if (!running) {
        video.pause();
        return;
      }
      video.play()?.catch((error: DOMException) => {
        if (!active || error.name === 'AbortError') return;
        setHasFrame(false);
        setIntent(error.name === 'NotAllowedError' ? 'manual' : 'failed');
      });
    };
    sync();
    framing.addEventListener('change', sync);
    return () => {
      active = false;
      framing.removeEventListener('change', sync);
    };
  }, [inView, mounted, running]);

  const updateClock = (seconds: number) => {
    const index = seconds >= CHAPTERS[2].start ? 2 : seconds >= CHAPTERS[1].start ? 1 : 0;
    setChapter(index);
    setElapsed(Math.floor(seconds));
    const start = CHAPTERS[index]!.start;
    const end = CHAPTERS[index + 1]?.start ?? DURATION;
    const fraction = Math.min(1, Math.max(0, (seconds - start) / (end - start)));
    track.current?.style.setProperty('--played', String(fraction));
  };

  const seek = (seconds: number) => {
    const video = film.current;
    if (video && video.readyState >= 1) {
      video.currentTime = seconds;
      updateClock(seconds);
    } else {
      pendingSeek.current = seconds;
    }
    setIntent('play');
  };

  const toggle = () => {
    if (ended) seek(0);
    else setIntent(running ? 'pause' : 'play');
  };

  const action = running ? 'pause' : ended ? 'replay' : hasFrame && mounted ? 'resume' : 'play';
  const Icon = running ? Pause : ended ? RotateCcw : Play;

  return (
    <section
      ref={screen}
      className={styles.screen}
      id="film"
      data-testid="intro-film"
      data-finished={showContinue || undefined}
      aria-label={t('title')}
    >
      <picture className={styles.image}>
        <source media={PORTRAIT} srcSet={`${MEDIA}-portrait.webp`} width={900} height={1600} />
        <img
          src={`${MEDIA}-wide.webp`}
          width={1600}
          height={900}
          alt={t('filmAlt')}
          fetchPriority="high"
          loading="eager"
          onLoad={() => setPosterReady(true)}
          ref={(image) => {
            if (image?.complete && image.naturalWidth) setPosterReady(true);
          }}
        />
      </picture>
      {mounted ? (
        <video
          ref={film}
          data-playback={automatic ? 'auto' : 'manual'}
          className={cn(styles.video, hasFrame && styles.visible)}
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setHasFrame(true)}
          onLoadedMetadata={(event) => {
            if (pendingSeek.current !== null) {
              event.currentTarget.currentTime = pendingSeek.current;
              pendingSeek.current = null;
            }
          }}
          onTimeUpdate={(event) => updateClock(event.currentTarget.currentTime)}
          onEnded={() => {
            updateClock(DURATION);
            setIntent('ended');
          }}
          onError={() => setIntent('failed')}
        />
      ) : null}
      <div className={styles.shade} aria-hidden="true" />

      <div className={styles.masthead}>
        <Wordmark size="lg" className={styles.wordmark} />
        <SectionLink
          section="main"
          className={styles.skip}
          measure={showContinue ? undefined : 'skip'}
        >
          {showContinue ? t('continue') : t('skip')}
          <ArrowDown size={15} aria-hidden />
        </SectionLink>
      </div>

      <div className={styles.lower}>
        <div className={styles.story} key={current.title} aria-hidden="true">
          <p className={styles.title}>{t(current.title)}</p>
          <p className={styles.caption}>{t(current.body, { work })}</p>
        </div>
        {/* The narrative is available in full to assistive technology, independent of playback. */}
        <div className="sr-only">
          {CHAPTERS.map((entry) => (
            <p key={entry.title}>
              {t(entry.title)} {t(entry.body, { work })}
            </p>
          ))}
        </div>
        <div className={styles.transport}>
          {hydrated && !failed ? (
            <>
              <button
                className={styles.control}
                type="button"
                onClick={toggle}
                aria-label={t(action)}
                title={t(action)}
              >
                <Icon
                  size={15}
                  fill={ended ? 'none' : 'currentColor'}
                  strokeWidth={ended ? 1.7 : 0}
                  aria-hidden
                />
              </button>
              <div ref={track} className={styles.track}>
                {CHAPTERS.map((entry, index) => (
                  <button
                    key={entry.title}
                    className={styles.chapter}
                    type="button"
                    data-position={
                      index < visibleChapter || ended
                        ? 'past'
                        : index === visibleChapter
                          ? 'current'
                          : 'next'
                    }
                    aria-label={t(entry.title)}
                    aria-current={index === visibleChapter ? 'step' : undefined}
                    title={t(entry.title)}
                    onClick={() => seek(entry.start)}
                  >
                    <span />
                  </button>
                ))}
              </div>
              <span className={styles.time} aria-hidden="true">
                {timestamp(mounted ? elapsed : 0)} <span>/</span> {timestamp(DURATION)}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
