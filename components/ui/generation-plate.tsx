'use client';

import { memo, useId } from 'react';
import { useTranslations } from 'next-intl';

import type { PublicationStage } from './art-frame';
import styles from './GenerationPlate.module.css';

type Props = { seed: string; stage: PublicationStage; alt: string };

/** A seed chooses the inclination and eccentricity of these guide lines.
 * The instrument marks time only. Its motion never measures progress. */
const Orbits = memo(function Orbits({ seed }: { seed: string }) {
  const uid = useId();
  const tilt = (parseInt(seed.slice(-2), 16) % 110) - 55;
  const eccentricity = 18 + (parseInt(seed.slice(8, 10), 16) % 22);
  return (
    <svg
      aria-hidden
      focusable="false"
      className={styles.orbits}
      viewBox="-125 -100 250 200"
      fill="none"
    >
      <defs>
        <linearGradient id={uid + '-silk'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="currentColor" stopOpacity=".05" />
          <stop offset=".33" stopColor="currentColor" />
          <stop offset=".53" stopColor="white" stopOpacity=".94" />
          <stop offset=".88" stopColor="currentColor" stopOpacity=".2" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
        <radialGradient id={uid + '-glow'}>
          <stop stopColor="white" />
          <stop offset=".12" stopColor="currentColor" stopOpacity=".92" />
          <stop offset=".36" stopColor="currentColor" stopOpacity=".22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <g id={uid + '-star'}>
          <circle r="17" fill={`url(#${uid}-glow)`} />
          <path d="M-12 0Q0 0 0-15Q0 0 12 0Q0 0 0 15Q0 0-12 0" fill="white" />
          <circle r="2.6" fill="white" />
        </g>
      </defs>
      <g stroke="currentColor" opacity=".5">
        <circle r="86" strokeWidth=".55" strokeDasharray="1 5" />
        <circle r="94" strokeWidth="3" strokeDasharray=".75 23.86" />
        <path d="M-124 0h26M98 0h26M0-91v10M0 81v10" strokeWidth=".65" />
      </g>
      <g transform={`rotate(${tilt})`}>
        <g className={styles.weave}>
          {Array.from({ length: 24 }, (_, i) => {
            const t = i / 23;
            return (
              <ellipse
                key={i}
                rx={78 - 16 * t}
                ry={eccentricity + 22 * t}
                transform={`rotate(${i * 7.5})`}
                stroke={`url(#${uid}-silk)`}
                strokeWidth={i % 6 === 0 ? 1.25 : 0.8}
                opacity={i % 6 === 0 ? 0.98 : 0.69}
              />
            );
          })}
          <use href={'#' + uid + '-star'} x="78" />
          <use href={'#' + uid + '-star'} y="-70" transform="rotate(13)" />
          <use href={'#' + uid + '-star'} x="-65" transform="rotate(-50)" />
        </g>
      </g>
      <circle r="25" fill={`url(#${uid}-glow)`} opacity=".46" />
      <circle r="3" fill="white" />
    </svg>
  );
});

export function GenerationPlate({ seed, stage, alt }: Props) {
  const t = useTranslations('common.artworkProgress');
  const text = t(stage);
  const hint = t('automatic');
  const tone = parseInt(seed.slice(2, 4), 16) % 4;
  return (
    <div
      data-testid="generation-plate"
      data-status={stage}
      data-tone={tone}
      className={styles.placeholder}
      role="img"
      aria-label={[alt, text, hint].filter(Boolean).join(' · ')}
      title={text + ' · ' + hint}
    >
      <div className={styles.sky} aria-hidden />
      <div className={styles.composition} aria-hidden>
        <Orbits seed={seed} />
        <div className={styles.caption}>
          <span className={styles.status}>
            <span className={styles.signal} />
            {text}
          </span>
          <span className={styles.automatic}>{hint}</span>
        </div>
      </div>
    </div>
  );
}
