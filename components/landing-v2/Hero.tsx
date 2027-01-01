import { ArrowDown } from 'lucide-react';

import type { LandingContent } from '@/content/landing';

import type { RecipientReport } from '@/lib/landing/recipients';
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
          <p className={cn('type-body-md text-muted-foreground sm:type-lede', styles.subhead)}>
            {hero.subhead}
          </p>
          <div id="landing-actions" className={styles.actions}>
            <OpenAppLink variant="commit" size="xl" />
            {/* A link that reads as one: it takes the view and focus to the cycle below. */}
            <SectionLink
              section={hero.secondaryCta.href.replace(/^#/, '')}
              className="link-quiet type-body-sm sm:type-body-md inline-flex min-h-11 items-center gap-1.5 font-medium text-foreground"
            >
              {hero.secondaryCta.label}
              <ArrowDown aria-hidden className="size-4 text-subtle" />
            </SectionLink>
          </div>
          <HeroArtShowcase art={hero.art} report={report} hallTitle={hallTitle} />
        </div>
      </div>
    </section>
  );
}
