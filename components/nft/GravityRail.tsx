'use client';

import { type RefObject } from 'react';
import { ArrowUpRight, Camera, ChevronDown, Film, Pause } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';
import type { GravitySet, GravityView, GravityPhoto } from '@/lib/nftMetadata/gravity';
import { formatCount, formatNumber, formatPercent } from '@/utils/format';
import { ArtFrame } from '@/components/ui/art-frame';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface RailProps {
  set: GravitySet;
  selected: GravityPhoto;
  moving: boolean;
  select: (next: GravityView) => void;
  player: RefObject<HTMLVideoElement | null>;
}

/** Seek inside a frame. A film opened with reduced motion may have no metadata yet. */
export function holdExposure(video: HTMLVideoElement, frame: number) {
  video.pause();
  if (video.readyState === 0) video.preload = 'metadata';
  video.currentTime = (frame + 0.5) / 60;
}

function FileLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="link-quiet inline-flex min-h-11 items-center gap-1 type-caption text-subtle hover:text-foreground"
    >
      {children}
      <ArrowUpRight className="size-3.5" aria-hidden />
    </a>
  );
}

export function GravityRail({ set, selected, moving, select, player }: RailProps) {
  const t = useTranslations('detail.gravity');
  const locale = useLocale();

  const degrees = (n: number) => formatNumber(n, locale, { maximumFractionDigits: 1 }) + '°';
  const reading = [
    [t('step'), formatCount(selected.step, locale)],
    [t('elevation'), degrees(selected.elevation)],
    [t('azimuth'), degrees(selected.yaw)],
    [t('roll'), degrees(selected.roll)],
    ...(selected.coverage.length
      ? [
          [
            t('coverage'),
            selected.coverage.map((p) => formatPercent(p, locale, { scale: 'ratio' })).join(' · '),
          ],
        ]
      : []),
  ];
  const film = set.film;
  const files = [
    [selected.full, 'WebP', '3456 × 2234'],
    [selected.print, 'PNG', '3456 × 2234'],
    [selected.wall, 'PNG', '6912 × 4468'],
  ] as const;
  return (
    <div className="w-full min-w-0 space-y-2" data-testid="gravity-rail">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex flex-wrap items-baseline gap-x-3 type-title" aria-live="polite">
          {moving ? t('film') : t(selected.name)}
          <span className="type-caption tabular-nums text-subtle">
            {moving && film
              ? formatNumber(film.durationSeconds, locale) + ' s · 60 fps'
              : t('step') + ' ' + formatCount(selected.step, locale)}
          </span>
        </p>
        {film ? (
          moving ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (player.current) holdExposure(player.current, film.apexFrame);
              }}
            >
              <Pause aria-hidden />
              {t('freeze')}
            </Button>
          ) : (
            <Button type="button" size="sm" variant="outline" onClick={() => select('film')}>
              <Film aria-hidden />
              {t('film')} · {formatNumber(film.durationSeconds, locale)} s
            </Button>
          )
        ) : (
          <span className="type-caption text-subtle">{t('pending')}</span>
        )}
      </div>
      <div
        role="group"
        aria-label={t('allViews')}
        className="grid grid-cols-3 gap-2 min-[540px]:grid-cols-6"
      >
        {set.photos.map((p) => {
          const current = !moving && p.name === selected.name;
          return (
            <button
              key={p.name}
              type="button"
              aria-label={t(p.name)}
              title={t(p.name)}
              aria-pressed={current}
              onClick={() => select(p.name)}
              className={cn(
                'group min-h-11 min-w-0 cursor-pointer border-b-2 pb-1.5 transition-colors motion-reduce:transition-none',
                current ? 'border-foreground' : 'border-transparent hover:border-rule',
              )}
            >
              <ArtFrame
                sources={[p.card, p.preview]}
                alt=""
                density="compact"
                sizes="9rem"
                loading="eager"
                unavailableLabel={t(p.name)}
                className="w-full rounded-none shadow-none after:hidden data-[status=loading]:[&_img]:opacity-0"
              />
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        {moving && film ? (
          <div className="flex flex-wrap gap-x-4">
            <FileLink href={film.url}>{t('film') + ' · 3456 × 2234'}</FileLink>
            <FileLink href={film.master}>{t('master') + ' · HEVC'}</FileLink>
          </div>
        ) : (
          <>
            <details className="group max-w-full flex-none open:basis-full">
              <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 type-caption text-subtle hover:text-foreground">
                <Camera className="size-4" aria-hidden />
                {t('camera')}
                <ChevronDown className="size-3.5 group-open:rotate-180" aria-hidden />
              </summary>
              <dl className="mb-2 flex flex-wrap gap-x-5 gap-y-2">
                {reading.map(([key, value]) => (
                  <div key={key}>
                    <dt className="type-caption text-subtle">{key}</dt>
                    <dd className="type-label tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="quiet"
                  size="sm"
                  className="ms-auto min-h-11 font-normal text-subtle"
                >
                  {t('files')}
                  <ChevronDown aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {files.map(([url, format, size]) => (
                  <DropdownMenuItem key={url} asChild>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 min-w-52 items-center gap-x-5"
                    >
                      <span>{format}</span>
                      <span className="ms-auto tabular-nums text-subtle">{size}</span>
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
      <p className="type-caption text-subtle">{t('description')}</p>
    </div>
  );
}
