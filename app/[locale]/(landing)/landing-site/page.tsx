import { setRequestLocale } from 'next-intl/server';

import { getLandingContent } from '@/content/landing';

import { readRecipients } from '@/lib/landing/readRecipients';
import { HALL_SIZE, METRICS, rankRecipients } from '@/lib/landing/recipients';
import { AllocationTracks } from '@/components/landing-v2/AllocationTracks';
import { Anchoring } from '@/components/landing-v2/Anchoring';
import { ClosingBand } from '@/components/landing-v2/ClosingBand';
import { CosmicCouncil } from '@/components/landing-v2/CosmicCouncil';
import { RECIPIENT_SERIES } from '@/components/landing-v2/featured-art';
import { ExhibitSelection } from '@/components/landing-v2/ExhibitSelection';
import { Expressions } from '@/components/landing-v2/Expressions';
import { HallOfFame } from '@/components/landing-v2/HallOfFame';
import { Hero } from '@/components/landing-v2/Hero';
import { LandingFAQ } from '@/components/landing-v2/LandingFAQ';
import { PublicGoods } from '@/components/landing-v2/PublicGoods';
import { LandingPair } from '@/components/landing-v2/SectionHeading';
import { TheArt } from '@/components/landing-v2/TheArt';
import { TheCycle } from '@/components/landing-v2/TheCycle';
import { Verifiability } from '@/components/landing-v2/Verifiability';
import styles from '@/components/landing-v2/Landing.module.css';

interface PageProps {
  params: Promise<{ locale: string }>;
}

// Align the page with the live record window. A failed refresh still renders
// the full, explicitly scoped historical exhibition without browser JavaScript.
export const revalidate = 300;

export default async function LandingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = getLandingContent(locale);
  const { through, recipients } = await readRecipients();
  // Send only the records visible in the exhibit or one of the three rankings.
  const featured = new Set<number>(RECIPIENT_SERIES.map((piece) => piece.TokenId));
  const leaders = new Set(
    METRICS.flatMap((metric) => rankRecipients(recipients, metric).slice(0, HALL_SIZE)),
  );
  const report = {
    through,
    recipients: recipients.filter(
      (r) => leaders.has(r) || r.history.some((c) => c.tokens.some((id) => featured.has(id))),
    ),
  };

  return (
    <main id="main" tabIndex={-1} className={styles.page}>
      <ExhibitSelection>
        <Hero hero={content.hero} report={report} hallTitle={content.hall.heading} />
        <HallOfFame hall={content.hall} report={report} />
        <TheArt art={content.art}>
          <Expressions />
        </TheArt>
      </ExhibitSelection>
      <TheCycle cycle={content.cycle} tracks={content.tracks.eth} />
      <AllocationTracks tracks={content.tracks} />
      <PublicGoods publicGoods={content.publicGoods} />
      <Anchoring anchoring={content.anchoring} showcase={content.art.showcase} />
      <LandingPair>
        <CosmicCouncil council={content.council} />
        <Verifiability verifiability={content.verifiability} />
      </LandingPair>
      <LandingFAQ faq={content.faq} />
      <ClosingBand closing={content.closing} showcase={content.art.showcase} />
    </main>
  );
}
