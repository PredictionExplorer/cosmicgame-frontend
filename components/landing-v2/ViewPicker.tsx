'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { SiteLink } from '@/components/layout/SiteLink';

import {
  VIEWS,
  viewQuery,
  viewSources,
  type ArtworkView,
  type ShowcaseArtwork,
} from './showcase-art';
import { useHydrated } from './useArtMotion';
import styles from './Landing.module.css';

interface ViewPickerProps {
  artwork: ShowcaseArtwork;
  base: string;
  value: ArtworkView;
  onSelect: (view: ArtworkView) => void;
}

/** The server offers direct links. Once hydrated, the same choices change the plate in place. */
export function ViewPicker({ artwork, base, value, onSelect }: ViewPickerProps) {
  const t = useTranslations('landing.expressions');
  const controls = useTranslations('landing.artwork');
  const hydrated = useHydrated();
  return (
    <div role="group" aria-label={controls('view')} className={styles.viewPicker}>
      {VIEWS.map((view) => {
        const [source] = viewSources(artwork, view);
        const preview = typeof source === 'string' ? source : source?.[0]?.src;
        const title = t(view === 'gravity' ? 'title' : view);
        const content = (
          <>
            {preview ? (
              <Image
                unoptimized={preview.startsWith('http')}
                src={preview}
                width={88}
                height={57}
                alt=""
              />
            ) : null}
            <span>{title}</span>
          </>
        );
        return hydrated ? (
          <button
            key={view}
            type="button"
            aria-pressed={value === view}
            onClick={() => onSelect(view)}
          >
            {content}
          </button>
        ) : (
          <SiteLink key={view} href={base + viewQuery(artwork, view)} kind="crossHost">
            {content}
          </SiteLink>
        );
      })}
    </div>
  );
}
