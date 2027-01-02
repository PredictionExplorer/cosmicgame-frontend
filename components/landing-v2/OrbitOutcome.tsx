'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { SiteLink } from '@/components/layout/SiteLink';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import { milestone } from '@/lib/landing/engagement';
import { formatCount } from '@/utils/format/numbers';

import { useSelectedWork } from './ExhibitSelection';
import { exhibitWork, type OrbitRecord } from './featured-art';
import { loadOutcome } from './orbit-record';
import type { ShowcaseArtwork } from './showcase-art';
import styles from './Landing.module.css';

function Outcome({ work }: { work: ShowcaseArtwork }) {
  const locale = useLocale();
  const t = useTranslations('landing.artwork');
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<OrbitRecord | null | undefined>(
    () => exhibitWork(work)?.outcome,
  );
  useEffect(() => {
    if (!open || result !== undefined) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    let active = true;
    void loadOutcome(work, controller.signal).then((value) => {
      if (active) setResult(value);
    });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, work, result]);
  return (
    <details
      className={styles.outcome}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (event.currentTarget.open) milestone('art', 'outcome');
      }}
    >
      <summary className="type-title">
        {t('question')}
        <ChevronDown aria-hidden className="size-4 shrink-0" />
      </summary>
      <div aria-live="polite" className="type-body-md text-muted-foreground">
        {result ? (
          <p>{t(result.kind, { step: formatCount(result.step, locale) })}</p>
        ) : (
          <p>{result === undefined ? t('checking') : t('missing')}</p>
        )}
      </div>
      <SiteLink
        kind="crossHost"
        href={localizeCrossHostHref(`${APP_ORIGIN}/detail/${work.TokenId}`, locale)}
        className="link-quiet inline-flex min-h-11 items-center gap-1.5 text-primary type-label"
      >
        {t('record')}
        <ArrowUpRight aria-hidden className="size-4" />
      </SiteLink>
    </details>
  );
}

export function OrbitOutcome() {
  const work = useSelectedWork();
  return <Outcome key={work.TokenId} work={work} />;
}
