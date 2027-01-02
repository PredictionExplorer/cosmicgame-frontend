import type { ReactNode } from 'react';
import { ChevronDown, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { LandingContent } from '@/content/landing';

import { cn } from '@/lib/utils';
import { SiteLink } from '@/components/layout/SiteLink';

import { OrbitOutcome } from './OrbitOutcome';
import { ArtAnimationPlate } from './ArtAnimationPlate';
import { ImprintedFigure } from './ImprintedFigure';
import { LandingSection, SectionHeading } from './SectionHeading';
import styles from './Landing.module.css';

interface TheArtProps {
  art: LandingContent['art'];
  /** A second work lets visitors compare the three views side by side. */
  children?: ReactNode;
}

/** Follow the visitor's chosen Signature from the exhibition into its recorded motion. */
export function TheArt({ art, children }: TheArtProps) {
  const seed = art.stages[0];
  const t = useTranslations('landing.artwork');
  return (
    <LandingSection
      id="art"
      labelledBy="landing-art-heading"
      className={cn(
        'scroll-mt-[calc(var(--header-height)-var(--sticky-offset))]',
        styles.artChapter,
      )}
    >
      <SectionHeading
        eyebrow={art.eyebrow}
        heading={art.heading}
        headingId="landing-art-heading"
        description={
          <>
            <span className={styles.scriptedControl}>{art.playbackHint}</span>
            <noscript>{art.description}</noscript>
            <SiteLink
              kind="internal"
              prefetch="intent"
              href="/learn/three-body-nft-art"
              className="link-quiet mt-1 flex min-h-11 w-fit max-w-full items-center gap-2 text-primary type-title"
            >
              {t('guide')} <ArrowRight aria-hidden className="size-4 shrink-0" />
            </SiteLink>
          </>
        }
        layout="split"
      />

      <div className={styles.artLayout}>
        <div className={styles.artPlate}>
          <ArtAnimationPlate
            artworkAlt={art.showcase.artworkAlt}
            viewAriaLabel={art.showcase.viewAriaLabel}
            seedLabel={seed?.title ?? ''}
          />
          <OrbitOutcome />
        </div>
        <div className={styles.stages}>
          <ol>
            {art.stages.map((stage, i) => (
              <li key={stage.number}>
                <details open={i === 0}>
                  <summary>
                    <span className="type-label text-subtle tabular-nums">
                      <span className="sr-only">{art.stageLabel} </span>
                      {stage.number}
                    </span>
                    <h3 className="type-heading-3">{stage.title}</h3>
                    <ChevronDown aria-hidden className="size-4 text-subtle" />
                  </summary>
                  <p className="type-body-sm text-muted-foreground">{stage.body}</p>
                </details>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <dl className={styles.figureStrip}>
        {art.facts.map((fact) => (
          <div key={fact.id} className={styles.figure}>
            <dt className="type-label text-subtle">{fact.label}</dt>
            <dd className={cn('type-figure-md mt-2 sm:type-figure-lg', styles.figureValue)}>
              {fact.value ?? <ImprintedFigure />}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </LandingSection>
  );
}
