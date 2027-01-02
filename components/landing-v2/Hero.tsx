import { ArrowDown } from 'lucide-react';

import type { LandingContent } from '@/content/landing';

import type { RecipientReport } from '@/lib/landing/recipients';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PhrasedText } from '@/components/ui/phrased-text';

import { HeroArtShowcase } from './HeroArtShowcase';
import { OpenAppLink } from './OpenAppLink';
import { SectionLink } from './SectionLink';
import styles from './Landing.module.css';

/** The original work and the allocation history of its first recipient move together. */
export function Hero({
  hero,
  report,
  hallTitle,
}: {
  hero: LandingContent['hero'];
  report: RecipientReport;
  hallTitle: string;
}) {
  return (
    <section className={styles.hero} aria-labelledby="landing-headline">
      {/* The palette's atmosphere (::before) and a static starfield kept to the
          gutters: no canvas, no motion, nothing behind a line of text. */}
      <div className={cn('starfield', styles.starfield)} aria-hidden="true" />

      <div className="site-container">
        <div className={styles.heroGrid}>
          <p className={cn('type-eyebrow text-muted-foreground', styles.heroEyebrow)}>
            {hero.eyebrow}
          </p>
          <h1 id="landing-headline" className={cn('type-display-xl', styles.headline)}>
            <PhrasedText>{hero.headlineLead}</PhrasedText>{' '}
            <span className={styles.headlineAccent}>
              <PhrasedText>{hero.headlineAccent}</PhrasedText>
            </span>
          </h1>
          <HeroArtShowcase art={hero.art} report={report} hallTitle={hallTitle}>
            <p className={cn('type-body-md text-muted-foreground sm:type-lede', styles.subhead)}>
              {hero.subhead}
            </p>
            <div id="landing-actions" className={styles.actions}>
              <SectionLink
                measure="process"
                section={hero.artCta.href.replace(/^#/, '')}
                className={buttonVariants({ variant: 'commit', size: 'xl' })}
              >
                {hero.artCta.label}
                <ArrowDown aria-hidden className="size-4" />
              </SectionLink>
              <OpenAppLink variant="quiet" size="lg" className="px-0 font-medium sm:text-base" />
            </div>
          </HeroArtShowcase>
        </div>
      </div>
    </section>
  );
}
