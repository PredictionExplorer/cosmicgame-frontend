'use client';

import { Suspense, useEffect, useEffectEvent, useMemo, useState, type CSSProperties } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { DateTime } from '@/components/ui/date-time';
import { Duration } from '@/components/ui/duration';
import { ErrorState } from '@/components/ui/error-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { useFormat } from '@/hooks/useFormat';
import { useHistoricalGestures } from '@/hooks/useHistoricalGestures';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import {
  buildTimeline,
  cursorAt,
  standingsAt,
  type CycleTimeline,
  type ReplayCursor,
} from '@/lib/cycle-history/timeline';
import type { GestureInfo, RoundInfo } from '@/services/api/types';
import { sameAddress } from '@/utils/format';

import styles from '../History.module.css';

import { GestureInspector } from './GestureInspector';
import { HistoryPlot, type PlotMode } from './HistoryPlot';
import { ReplayFinale } from './ReplayFinale';

const modes: PlotMode[] = ['timeline', 'portrait', 'wallets'];
const roleLabels = ['lastGesture', 'enduranceChampion', 'chronoWarrior'];
const swatches = ['bg-track-signature', 'bg-track-endurance', 'bg-track-chrono'];
const speeds = [1, 2, 4, 0.5];

function atGesture(model: CycleTimeline, index: number) {
  return { index, time: model.gestures[index]!.TimeStamp };
}

function moments(model: CycleTimeline) {
  const { gestures, endurance, chrono, finalCst } = model;
  return {
    opening: atGesture(model, 0),
    endurance: atGesture(model, endurance.index),
    chrono: cursorAt(model, chrono.cross),
    cst: finalCst && atGesture(model, gestures.indexOf(finalCst)),
    finish: atGesture(model, gestures.length - 1),
  };
}

function initialPosition(model: CycleTimeline, params: URLSearchParams) {
  const jumps = moments(model);
  const selected = params.get('gesture');
  if (selected != null) {
    const index = model.gestures.findIndex((row) => String(row.EvtLogId) === selected);
    if (index >= 0) {
      const start = atGesture(model, index);
      const at = Number(params.get('at'));
      // Preserve a linked crossing between transactions, but only when this
      // gesture really was active at that instant. A same-second step keeps
      // its event identity even when a later gesture shares the timestamp.
      if (
        Number.isSafeInteger(at) &&
        at > start.time &&
        at <= model.end &&
        at < (model.gestures[index + 1]?.TimeStamp ?? Infinity)
      ) {
        return { index, time: at };
      }
      return start;
    }
  }
  const moment = params.get('moment');
  if (moment === 'chrono') return atGesture(model, model.chrono.index);
  if (moment && Object.hasOwn(jumps, moment))
    return jumps[moment as keyof typeof jumps] ?? cursorAt(model, model.end);
  if (params.has('address')) {
    const index = model.gestures.findIndex((row) =>
      sameAddress(row.BidderAddr, params.get('address')),
    );
    if (index >= 0) return atGesture(model, index);
  }
  return params.get('view') === 'replay' ? jumps.opening : cursorAt(model, model.end);
}

/** Ease through the final three gestures and pause briefly at each major event.
 * The visual time axis remains linear and all displayed times are real UTC. */
function usePlayback(model: CycleTimeline, params: URLSearchParams) {
  const reduced = usePrefersReducedMotion();
  const [cursor, setCursor] = useState<ReplayCursor>(() => initialPosition(model, params));
  const [playing, setPlaying] = useState(() => params.get('view') === 'replay' && !reduced);
  const [speed, setSpeed] = useState(1);
  const [completed, setCompleted] = useState(false);
  const { start, end, gestures, chrono, endurance } = model;
  const duration = end - start;
  const hasTime = duration > 0;
  const currentTime = useEffectEvent(() => cursor.time);
  useEffect(() => {
    if (!playing || !hasTime) return;
    let frame = 0;
    const lastFew = gestures.slice(-3).map((item) => item.TimeStamp);
    const close = lastFew[0]!;
    const stops = [chrono.cross, endurance.from + 1, ...lastFew, end]
      .filter((t) => t <= end)
      .sort((a, b) => a - b);
    let last = performance.now();
    let position = currentTime();
    // Switching tabs can suspend animation frames entirely. Pause on the
    // visibility event so a long absence cannot skip an important moment.
    const pauseWhenHidden = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    const tick = (now: number) => {
      const dt = now - last;
      if (dt >= (reduced ? 250 : 50)) {
        last = now;
        const rate = position < close ? (close - start) / 24000 : (end - close) / 6500;
        const next = position + Math.min(dt, 300) * rate * speed;
        const stop = stops.find((t) => t > position && t <= next);
        position = stop ?? next;
        if (stop !== undefined) last += Math.max(500, 700 / speed);
        setCursor(cursorAt(model, position));
        if (position >= end || !rate) {
          setCompleted(position >= end);
          setPlaying(false);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden);
      cancelAnimationFrame(frame);
    };
  }, [playing, speed, reduced, model, start, end, hasTime, gestures, chrono, endurance]);
  const move = (target: ReplayCursor) => {
    setCompleted(false);
    setPlaying(false);
    setCursor(target);
  };
  const toggle = () => {
    setCompleted(false);
    if (!playing && cursor.time >= end) setCursor(atGesture(model, 0));
    setPlaying(!playing);
  };
  const nextSpeed = () => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length]!);
  return { cursor, completed, playing: playing && hasTime, move, toggle, speed, nextSpeed };
}

interface ViewProps {
  cycle: RoundInfo;
  model: CycleTimeline;
  params: URLSearchParams;
}

function Replay({ cycle, model, params }: ViewProps) {
  const t = useTranslations('statistics.historyExplorer');
  const role = useTranslations('tables.specialAllocation');
  const allocation = useTranslations('allocation');
  const format = useFormat();
  const { gestures, start, end } = model;
  const { cursor, completed, playing, move, toggle, speed, nextSpeed } = usePlayback(model, params);
  const [mode, setMode] = useState<PlotMode>(params.has('address') ? 'wallets' : 'timeline');
  const jumps = useMemo(() => moments(model), [model]);
  const inspect = (index: number) => move(atGesture(model, index));
  const seek = (time: number) => move(cursorAt(model, time));
  const elapsed = cursor.time - start;
  const done = cursor.time === end && cursor.index === gestures.length - 1;
  const unknown = useMemo(
    () =>
      (params.has('gesture') &&
        !gestures.some((row) => String(row.EvtLogId) === params.get('gesture'))) ||
      (params.get('moment') === 'cst' && !model.finalCst),
    [params, gestures, model.finalCst],
  );
  return (
    <div className="min-w-0">
      <div className={styles.stage + ' flex flex-col'}>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div>
            <h2 className="type-eyebrow text-subtle">
              {t('title')} · {allocation('formats.cycle', { cycle: cycle.RoundNum })}
              {done && ' · ' + allocation('finalized.result.finalized')}
            </h2>
            <DateTime
              timestamp={cursor.time}
              seconds
              showZone
              className={styles.display + ' mt-1 block whitespace-normal tabular-nums'}
              style={{ fontSize: 'clamp(1.5rem,4cqw,2.75rem)' }}
            />
          </div>
          {completed ? (
            <Button type="button" variant="outline" size="sm" onClick={() => move(cursor)}>
              {allocation('history.explore')}
            </Button>
          ) : (
            <SegmentedControl
              label={t('title')}
              hideLabel
              className="max-sm:[&_label]:px-2 max-sm:[&_label]:type-caption"
              value={mode}
              onValueChange={setMode}
              options={modes.map((value) => ({ value, label: t(value) }))}
            />
          )}
        </div>
        <div className="mt-2 flex items-center gap-x-2 border-b border-rule pb-2 sm:order-last sm:mt-5 sm:gap-x-3 sm:border-t sm:border-b-0 sm:pt-3 sm:pb-0">
          <button
            type="button"
            className={styles.play}
            disabled={start === end}
            onClick={toggle}
            aria-label={t(playing ? 'pause' : 'play')}
          >
            {playing ? (
              <Pause aria-hidden className="size-4" fill="currentColor" />
            ) : (
              <Play aria-hidden className="size-4" fill="currentColor" />
            )}
          </button>
          <div className="hidden min-w-24 sm:block">
            <div className="type-caption text-subtle">{t('elapsed')}</div>
            <span className="type-label tabular-nums">
              {format.duration(elapsed, { style: 'clock' })}
            </span>
          </div>
          <div className="flex min-w-0 flex-1">
            <input
              type="range"
              className={styles.timeline + ' w-full !min-w-0'}
              style={
                { '--playhead': (elapsed / Math.max(1, end - start)) * 100 + '%' } as CSSProperties
              }
              min={0}
              max={end - start}
              step={1}
              value={elapsed}
              disabled={start === end}
              aria-label={t('elapsed')}
              aria-valuetext={format.duration(elapsed)}
              onChange={(e) => seek(start + Number(e.currentTarget.value))}
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-full tabular-nums max-sm:px-2"
            title={t('speed', { speed: format.number(speed) })}
            aria-label={t('speed', { speed: format.number(speed) })}
            onClick={nextSpeed}
          >
            {format.number(speed)}×
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={t('restart')}
            title={t('restart')}
            onClick={() => inspect(0)}
          >
            <RotateCcw aria-hidden />
          </Button>
        </div>
        {unknown && (
          <p role="status" className="my-3 type-body-sm text-muted-foreground">
            {t('unknown')}
          </p>
        )}
        {completed ? (
          <ReplayFinale cycle={cycle} wallet={params.get('wallet')} />
        ) : (
          <HistoryPlot
            model={model}
            cursor={cursor}
            mode={mode}
            playing={playing}
            inspect={inspect}
            seek={seek}
          />
        )}
        <div className="grid min-w-0 divide-y divide-rule sm:grid-cols-3 sm:gap-4 sm:divide-x sm:divide-y-0">
          {standingsAt(model, cursor).map(({ index, seconds }, k) => (
            <button
              type="button"
              key={k}
              onClick={() => inspect(index)}
              className="group grid min-h-11 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-start sm:grid-cols-1 sm:ps-4 sm:first:ps-0"
            >
              <span className="flex min-w-0 flex-col gap-x-3 type-caption text-muted-foreground lg:flex-row lg:flex-wrap">
                <span className="flex items-center gap-2">
                  <span className={'size-2 shrink-0 rounded-full ' + swatches[k]} />
                  {role(roleLabels[k]!)}
                </span>
                <span className="ps-4 tabular-nums text-subtle lg:ps-0">
                  {allocation('history.gesture', { n: format.count(index + 1) })}
                </span>
              </span>
              <span className="flex flex-col items-end gap-x-3 sm:flex-row sm:flex-wrap sm:items-baseline">
                <span className="type-hash group-hover:underline">
                  {format.address(gestures[index]!.BidderAddr)}
                </span>
                <Duration
                  seconds={seconds}
                  maxUnits={2}
                  title={format.duration(seconds)}
                  className="type-caption text-subtle sm:type-label"
                />
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="type-title">{t('moments')}</h3>
        <div className="flex flex-wrap gap-1">
          {Object.entries(jumps).map(
            ([key, target]) =>
              target && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="max-w-full whitespace-normal max-sm:px-2"
                  key={key}
                  onClick={() => move(target)}
                  aria-pressed={target.time === cursor.time && target.index === cursor.index}
                >
                  {key === 'cst' ? role('finalCstGesture') : t(key)}
                </Button>
              ),
          )}
        </div>
      </div>
      <GestureInspector
        cycle={cycle}
        model={model}
        cursor={cursor}
        playing={playing}
        inspect={inspect}
        pause={() => {
          if (playing) move(cursor);
        }}
        seek={seek}
      />
    </div>
  );
}

function Ready({ cycle, gestures }: { cycle: RoundInfo; gestures: GestureInfo[] }) {
  const params = useSearchParams();
  const model = useMemo(
    () => buildTimeline(gestures, cycle.TimeStamp),
    [gestures, cycle.TimeStamp],
  );
  return (
    <Replay
      key={cycle.RoundNum + '-' + params.toString()}
      cycle={cycle}
      model={model}
      params={params}
    />
  );
}

export function CycleExplorer({ cycle }: { cycle: RoundInfo }) {
  const query = useHistoricalGestures(cycle);
  const t = useTranslations('statistics.historyExplorer');
  const placeholder = <Skeleton className="h-[35rem] w-full" />;
  if (query.isLoading) return placeholder;
  if (query.isError || !query.data?.length) {
    return (
      <ErrorState
        headingLevel={2}
        title={t('title')}
        message={t('error')}
        onRetry={
          cycle.TimeStamp > 0 && cycle.RoundStats.TotalBids > 0
            ? () => void query.refetch()
            : undefined
        }
      />
    );
  }
  return (
    <Suspense fallback={placeholder}>
      <Ready cycle={cycle} gestures={query.data} />
    </Suspense>
  );
}
