'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

import {
  ART_PLATE_CLASS,
  ArtImage,
  PendingPlate,
  useArtSourceChain,
  type ArtFrameProps,
  type ArtStatus,
  type PublicationStage,
} from './art-frame';
import { watchPublication, packageRoot, type Availability } from './artwork-publication';
import { GenerationPlate } from './generation-plate';
import styles from './GenerationPlate.module.css';

type Props = Omit<ArtFrameProps, 'sources'> & { seed: string; initialStage?: PublicationStage };

export default function PublicationFrame({
  seed,
  initialStage,
  alt,
  sizes,
  density,
  style,
  className,
  onStatusChange,
  unavailableDetail,
}: Props) {
  const progress = useTranslations('common.artworkProgress');
  const frame = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Availability | undefined>(initialStage);
  const [revision, setRevision] = useState(0);
  const lastTry = useRef(0);
  const callback = useRef(onStatusChange);

  // The media origin can cache a missing file for an hour. When a package
  // lands, ask for its canonical files at a new URL and wait for decoding.
  const root = packageRoot(seed);
  const version = '?published=' + revision;
  const small = root + '/images/web/preview.webp' + version;
  const full = root + '/images/web/full.webp' + version;
  const chain = useArtSourceChain(
    revision
      ? [
          [
            { src: small, width: 640 },
            { src: full, width: 3456 },
          ],
          full,
          small,
          root + '.png' + version,
        ]
      : [],
  );
  const loaded = chain.status === 'loaded';
  const broken = revision > 0 && chain.status === 'unavailable';

  useEffect(() => {
    if (loaded || !frame.current) return;
    return watchPublication(frame.current, seed, (value) => {
      setReport(value);
      if (value === 'ready' && (!lastTry.current || Date.now() - lastTry.current >= 120_000)) {
        lastTry.current = Date.now();
        setRevision(lastTry.current);
      }
    });
  }, [loaded, seed]);

  const stage: PublicationStage =
    report === 'ready' ? 'publishing' : report === 'unavailable' || !report ? 'pending' : report;
  const state: ArtStatus = loaded
    ? 'loaded'
    : report === 'unavailable' || (report === 'ready' && broken)
      ? 'unavailable'
      : stage;
  useEffect(() => {
    callback.current = onStatusChange;
  });
  useEffect(() => {
    callback.current?.(state);
  }, [state]);

  return (
    <div
      ref={frame}
      className={cn(ART_PLATE_CLASS, 'w-full', styles.frame, className)}
      data-testid={loaded ? 'art-frame' : undefined}
      data-status={state}
      style={style}
    >
      {!loaded &&
        (state === 'unavailable' ? (
          <PendingPlate
            label={progress('unavailable')}
            alt={alt}
            detail={unavailableDetail}
            density={density}
          />
        ) : (
          <GenerationPlate seed={seed} stage={stage} alt={alt} />
        ))}
      {chain.source && (
        <ArtImage
          source={chain.source}
          alt={alt}
          sizes={sizes}
          loading="eager"
          onLoad={chain.onLoad}
          onError={chain.onError}
          className={cn(styles.image, !loaded && 'invisible')}
        />
      )}
    </div>
  );
}
