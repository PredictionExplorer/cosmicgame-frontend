import { ArrowUpRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { getSeedPackageUrl } from '@/utils/urls';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import { classifyHref } from '@/config/siteNav';
import { ArtFrame } from '@/components/ui/art-frame';
import { SiteLink } from '@/components/layout/SiteLink';

import { LandingSection, SectionHeading } from './SectionHeading';
import { useSignatureLabel } from './signatureLabel';

// One published recording, so the visitor can compare like with like.
// None of the three links fetches a film or loads the app's wallet stack.
const work = {
  TokenId: 47,
  Seed: '38b23b92766de4c8989e563ea11b3b3aab1965a546a84c6780a715df3b3df0b1',
};
const file = (path: string) => getSeedPackageUrl(work.Seed, 'images/web/' + path + '.webp');
const plates = [
  { label: 'light', line: 'lightLine', query: '', preview: 'preview', width: 640, full: 'full' },
  {
    label: 'ink',
    line: 'inkLine',
    query: '?ink=image',
    preview: 'ember_preview',
    width: 640,
    full: 'ember_full',
  },
  {
    label: 'title',
    line: 'gravityLine',
    query: '?gravity=syzygy',
    preview: 'gravity_preview',
    width: 1728,
    full: 'gravity_full',
  },
] as const;

export function Expressions() {
  const t = useTranslations('landing.expressions');
  const label = useSignatureLabel().text(work);
  const locale = useLocale();
  const detail = localizeCrossHostHref(APP_ORIGIN + '/detail/' + work.TokenId, locale);
  const gallery = localizeCrossHostHref(APP_ORIGIN + '/gallery', locale) + '?edition=gravity';
  return (
    <LandingSection id="expressions" labelledBy="expressions-title">
      <SectionHeading
        headingId="expressions-title"
        eyebrow={label}
        heading={t('artTitle')}
        description={t('intro')}
        layout="split"
      />
      <ul className="mt-9 grid min-w-0 grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 md:gap-x-6 lg:mt-14">
        {plates.map((p) => {
          const href = detail + p.query;
          const title = t(p.label);
          return (
            <li key={p.label} className="min-w-0 last:col-span-full md:last:col-span-1">
              <SiteLink
                href={href}
                kind={classifyHref(href, 'landing')}
                className="group block rounded-edge"
                aria-label={[t('details'), label, title].join(' · ')}
              >
                <ArtFrame
                  sources={[
                    [
                      { src: file(p.preview), width: p.width },
                      { src: file(p.full), width: 3456 },
                    ],
                    file(p.full),
                    file(p.preview),
                  ]}
                  alt={label + ' · ' + title}
                  unavailableLabel={title}
                  sizes={
                    p.label === 'title'
                      ? '(min-width: 80rem) 26rem, (min-width: 48rem) 32vw, 100vw'
                      : '(min-width: 80rem) 26rem, (min-width: 48rem) 32vw, 48vw'
                  }
                  className="w-full group-hover:after:shadow-[var(--art-edge-active)]"
                />
                <div className="mt-2.5 flex items-center justify-between md:mt-4 gap-x-3">
                  <h3 className="type-title">{title}</h3>
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 shrink-0 text-subtle transition-colors group-hover:text-foreground"
                  />
                </div>
                <p className="mt-1.5 type-body-sm text-subtle">{t(p.line)}</p>
              </SiteLink>
            </li>
          );
        })}
      </ul>
      <SiteLink
        href={gallery}
        kind={classifyHref(gallery, 'landing')}
        className="link-quiet mt-7 inline-flex min-h-11 items-center gap-2 type-label"
      >
        {t('gallery')}
        <ArrowUpRight className="size-4" aria-hidden />
      </SiteLink>
    </LandingSection>
  );
}
