import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';

import type { CycleTimeline, ReplayCursor } from '@/lib/cycle-history/timeline';
import { useFormat } from '@/hooks/useFormat';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { formatUnixTsLabel, sameAddress } from '@/utils/format';
import { cn } from '@/lib/utils';

import { CyclePortrait } from './CyclePortrait';

export type PlotMode = 'timeline' | 'portrait' | 'wallets';

interface PlotProps {
  model: CycleTimeline;
  cursor: ReplayCursor;
  mode: PlotMode;
  playing: boolean;
  seek: (time: number) => void;
  inspect: (index: number) => void;
}

function WalletLanes({ model, cursor, inspect }: Pick<PlotProps, 'model' | 'cursor' | 'inspect'>) {
  const { gestures, start, end } = model;
  const format = useFormat();
  const t = useTranslations('statistics.historyExplorer');
  const duration = Math.max(1, end - start);
  const selected = gestures[cursor.index]!;
  // Keep the entry wallet in view while the rest stay ordered by activity.
  // Playing the timeline must not reshuffle the rows underneath the pointer.
  const [pinned] = useState(selected.BidderAddr.toLowerCase());
  const lanes = useMemo(() => {
    const groups = new Map<string, number[]>();
    for (const [index, gesture] of gestures.entries()) {
      const address = gesture.BidderAddr.toLowerCase();
      const entries = groups.get(address) ?? [];
      entries.push(index);
      groups.set(address, entries);
    }
    return Array.from(groups, ([address, entries]) => ({
      address,
      entries,
      // One SVG path per wallet, irrespective of the number of gestures.
      path: entries
        .map((i) => {
          const x = ((gestures[i]!.TimeStamp - start) / duration) * 1000;
          const y = (((gestures[i + 1]?.TimeStamp ?? end) - start) / duration) * 1000;
          return 'M' + Math.min(x, 999) + ' 0H' + Math.min(1000, Math.max(y, x + 1));
        })
        .join(''),
    })).sort(
      (a, b) =>
        Number(b.address === pinned) - Number(a.address === pinned) ||
        b.entries.length - a.entries.length,
    );
  }, [gestures, start, end, duration, pinned]);
  return (
    <div className="max-h-72 overflow-y-auto py-1 pe-2">
      {lanes.map(({ address, entries, path }) => {
        const active = sameAddress(selected.BidderAddr, address);
        return (
          <button
            key={address}
            type="button"
            className="focus-ring-inset group grid min-h-11 w-full grid-cols-[auto_5ch_minmax(0,1fr)] items-center gap-2 text-start sm:gap-4"
            aria-pressed={active}
            aria-label={t('lane', { address, count: format.count(entries.length) })}
            onClick={(event) => {
              const bar = event.currentTarget.lastElementChild!.getBoundingClientRect();
              if (event.detail === 0 || event.clientX < bar.left) {
                inspect(
                  (active ? entries.find((i) => i > cursor.index) : undefined) ?? entries[0]!,
                );
                return;
              }
              const at = start + ((event.clientX - bar.left) / bar.width) * duration;
              // Hit the interval itself, or the nearest of this wallet's holds.
              const nearest = entries.reduce((best, i) => {
                const distance = (j: number) =>
                  Math.max(
                    gestures[j]!.TimeStamp - at,
                    at - (gestures[j + 1]?.TimeStamp ?? end),
                    0,
                  );
                return distance(i) <= distance(best) ? i : best;
              }, entries[0]!);
              inspect(nearest);
            }}
          >
            <span
              className={cn(
                'type-hash group-hover:underline',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {format.address(address)}
            </span>
            <span className="type-caption tabular-nums text-end text-subtle">
              {format.count(entries.length)}
            </span>
            <span className="relative block h-4 min-w-0 bg-surface-raised">
              <svg
                aria-hidden="true"
                viewBox="0 -8 1000 16"
                preserveAspectRatio="none"
                className={cn('h-full w-full', active ? 'text-primary' : 'text-data-2')}
              >
                <path d={path} stroke="currentColor" strokeWidth={16} fill="none" />
              </svg>
              {active && (
                <span
                  aria-hidden
                  className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-foreground"
                  style={{ left: ((selected.TimeStamp - start) / duration) * 100 + '%' }}
                />
              )}
              <span
                className="absolute inset-y-0 end-0 bg-background/55 border-s border-foreground"
                style={{ width: ((end - cursor.time) / duration) * 100 + '%' }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function HistoryPlot({ model, cursor, mode, playing, seek, inspect }: PlotProps) {
  const { gestures, start, end, records, chrono } = model;
  const format = useFormat();
  const reduced = usePrefersReducedMotion();
  const t = useTranslations('statistics.historyExplorer');
  const duration = Math.max(1, end - start);
  const percent = (seconds: number) => (seconds / duration) * 100 + '%';
  const ring = mode === 'portrait';
  const contact = useRef<{ x: number; y: number } | null>(null);
  const select = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (rect.width <= 12 || !rect.height) return;
    const fraction = Math.max(0, Math.min(1, (x - 6) / (rect.width - 12)));
    if (ring) {
      const angle =
        (Math.atan2(y - rect.height / 2, x - rect.width / 2) / (2 * Math.PI) + 1.25) % 1;
      const distance =
        Math.hypot(x - rect.width / 2, y - rect.height / 2) / Math.min(rect.width, rect.height);
      if (distance > 0.51 || distance < 0.12) return;
      if (distance > 0.37) inspect(Math.floor(angle * gestures.length));
      else seek(start + Math.round(angle * duration));
    } else if (y < rect.height / 2) {
      inspect(Math.min(gestures.length - 1, Math.floor(fraction * gestures.length)));
    } else seek(start + Math.round(fraction * duration));
  };
  return (
    <div className="my-2 sm:my-4">
      <p className="mb-1.5 type-caption text-muted-foreground sm:mb-3">
        {ring ? t('portraitHelp') : mode === 'timeline' ? t('timelineHelp') : t('walletsHelp')}
      </p>
      {mode === 'wallets' ? (
        <WalletLanes model={model} cursor={cursor} inspect={inspect} />
      ) : (
        <>
          {!ring && (
            <div className="flex justify-between px-1.5 type-caption text-muted-foreground">
              <span>{format.count(1)}</span>
              {t('order')}
              <span>{format.count(gestures.length)}</span>
            </div>
          )}
          <div
            className="relative cursor-crosshair touch-pan-y"
            onPointerDown={(event) => {
              if (event.button !== 0 || !event.isPrimary) return;
              event.currentTarget.setPointerCapture?.(event.pointerId);
              // A vertical swipe through the chart should scroll the page.
              // Wait for a tap or intentional horizontal drag on touch.
              if (event.pointerType === 'touch')
                contact.current = { x: event.clientX, y: event.clientY };
              else select(event);
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
              if (contact.current) {
                const x = Math.abs(contact.current.x - event.clientX);
                const y = Math.abs(contact.current.y - event.clientY);
                if (x < 8 || y > x) return;
                contact.current = null;
              }
              select(event);
            }}
            onPointerUp={(event) => {
              if (
                event.isPrimary &&
                contact.current &&
                Math.abs(contact.current.y - event.clientY) < 8
              )
                select(event);
              contact.current = null;
            }}
            onPointerCancel={() => {
              contact.current = null;
            }}
          >
            <CyclePortrait
              gestures={gestures}
              endTime={end}
              cycle={gestures[0]!.RoundNum}
              activeIndex={cursor.index}
              elapsedSeconds={cursor.time - start}
              unfolded={!ring}
              animate={!reduced && !playing}
              className={cn('aspect-auto', ring ? 'h-56 sm:h-80' : 'h-32 sm:h-48')}
            />
          </div>
          {!ring && (
            <div className="relative mx-1.5 h-4">
              {records.map((record) => (
                <span
                  key={record.index}
                  className={cn(
                    'absolute top-0 h-1.5 border-e border-background',
                    record.index === chrono.index ? 'bg-track-chrono' : 'bg-subtle/50',
                  )}
                  style={{ left: percent(record.from - start), width: percent(record.duration) }}
                />
              ))}
              <span
                className="pointer-events-none absolute bottom-1 h-8 w-px bg-foreground"
                style={{ left: percent(cursor.time - start) }}
              />
              <button
                type="button"
                aria-label={t('calculated')}
                title={t('chrono')}
                onClick={() => seek(chrono.cross)}
                className="absolute top-[3px] flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: percent(chrono.cross - start) }}
              >
                <span className="size-2 rotate-45 bg-foreground ring-1 ring-background" />
              </button>
            </div>
          )}
        </>
      )}
      <div className="mt-1 flex flex-wrap justify-between gap-x-4 px-1.5 type-caption text-muted-foreground">
        <span>{formatUnixTsLabel(start, false, format.locale)}</span>
        {mode === 'timeline' && (
          <span className="flex items-center gap-2 text-track-chrono max-sm:order-last max-sm:w-full max-sm:justify-center">
            <span className="h-1.5 w-5 bg-track-chrono" />
            {t('reign')}
            <span className="ms-2 size-1.5 rotate-45 bg-foreground" />
            {t('chrono')}
          </span>
        )}
        <span>{formatUnixTsLabel(end, false, format.locale)}</span>
      </div>
    </div>
  );
}
