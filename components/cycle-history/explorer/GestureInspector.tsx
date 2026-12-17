import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useFormat } from '@/hooks/useFormat';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';
import { useGestureInfo } from '@/hooks/useApiQuery';
import { Link } from '@/i18n/navigation';
import { Amount } from '@/components/ui/amount';
import { AddressChip } from '@/components/ui/address-chip';
import { Button } from '@/components/ui/button';
import { Duration } from '@/components/ui/duration';
import { DateTime } from '@/components/ui/date-time';
import { participantHref } from '@/lib/cycle-history/summary';
import { holdAt, type CycleTimeline, type ReplayCursor } from '@/lib/cycle-history/timeline';
import type { GestureInfo, RoundInfo } from '@/services/api/types';
import { sameAddress } from '@/utils/format';

interface Props {
  cycle: RoundInfo;
  model: CycleTimeline;
  cursor: ReplayCursor;
  playing: boolean;
  pause: () => void;
  inspect: (index: number) => void;
  seek: (time: number) => void;
}

/** Compact history has no cost or transaction. Resolve just the paused row,
 * leaving the full message and its moderation to the gesture detail page. */
function useDetail(gesture: GestureInfo, playing: boolean) {
  const [event, setEvent] = useState(-1);
  const wanted = !playing && !gesture.TxHash ? gesture.EvtLogId : -1;
  useEffect(() => {
    if (wanted < 0) return;
    const timer = setTimeout(() => setEvent(wanted), 300);
    return () => clearTimeout(timer);
  }, [wanted]);
  const query = useGestureInfo(event === wanted ? event : -1);
  const detail = query.data;
  if (
    detail &&
    detail.EvtLogId === gesture.EvtLogId &&
    detail.TimeStamp === gesture.TimeStamp &&
    detail.RoundNum === gesture.RoundNum &&
    detail.GestureType === gesture.GestureType &&
    sameAddress(detail.BidderAddr, gesture.BidderAddr)
  ) {
    return { row: detail, loading: false };
  }
  return { row: gesture, loading: wanted >= 0 && (event !== wanted || query.isLoading) };
}

function cost(row: GestureInfo) {
  const cst = row.GestureType === 2;
  const raw = cst ? row.CstPrice : row.EthPrice;
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return BigInt(raw);
  const value = cst ? row.CstCost : row.GestureCostEth;
  return typeof value === 'number' && value >= 0 ? value : null;
}

function CopyGesture({
  gesture,
  time,
  pause,
}: {
  gesture: GestureInfo;
  time: number;
  pause: () => void;
}) {
  const { copied, copy } = useCopyFeedback();
  const t = useTranslations('allocation.details.share');
  const [failed, setFailed] = useState(false);
  const copyLink = async () => {
    pause();
    const link = new URL(window.location.href);
    link.search = '?gesture=' + gesture.EvtLogId;
    if (time !== gesture.TimeStamp) link.searchParams.set('at', String(time));
    link.hash = 'timeline';
    setFailed(!(await copy(link.href)));
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="max-w-full whitespace-normal"
      onClick={() => void copyLink()}
    >
      {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
      <span role="status">{t(failed ? 'failed' : copied ? 'linkCopied' : 'copyLink')}</span>
    </Button>
  );
}

function GestureStepper({
  index,
  total,
  playing,
  pause,
  inspect,
}: Pick<Props, 'playing' | 'pause' | 'inspect'> & { index: number; total: number }) {
  const format = useFormat();
  const g = useTranslations('gesture');
  const t = useTranslations('statistics.historyExplorer');
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    }
  }, [editing]);
  const close = () => {
    setEditing(false);
    trigger.current?.focus();
  };
  return (
    <div>
      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1"
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const target =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? total - 1
                : event.key === 'ArrowLeft'
                  ? index - 1
                  : event.key === 'ArrowRight'
                    ? index + 1
                    : undefined;
          if (target == null) return;
          event.preventDefault();
          if (target >= 0 && target < total) {
            // Keep focus usable when reaching an endpoint disables a step button.
            if (target === 0 || target === total - 1)
              trigger.current?.focus({ preventScroll: true });
            inspect(target);
          }
        }}
      >
        <div className="flex gap-1">
          <Button
            type="button"
            className="rounded-full"
            variant="outline"
            size="icon"
            aria-label={g('nav.previous')}
            onClick={() => inspect(index - 1)}
            disabled={!index}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            type="button"
            className="rounded-full"
            variant="outline"
            size="icon"
            aria-label={g('nav.next')}
            onClick={() => inspect(index + 1)}
            disabled={index === total - 1}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <h3 className="type-title tabular-nums" aria-live={playing ? 'off' : 'polite'}>
          <button
            ref={trigger}
            type="button"
            title={t('jump')}
            aria-expanded={editing}
            aria-keyshortcuts="ArrowLeft ArrowRight Home End"
            onClick={() => {
              pause();
              setEditing(!editing);
            }}
            className="inline-flex min-h-11 items-center gap-1 text-start hover:text-primary"
          >
            <span>
              {g('rail.position', {
                position: format.count(index + 1),
                total: format.count(total),
              })}
            </span>
            <ChevronDown aria-hidden className={editing ? 'size-4 rotate-180' : 'size-4'} />
          </button>
        </h3>
      </div>
      {editing && (
        <form
          className="my-2 flex flex-wrap items-center gap-2 type-label"
          onSubmit={(event) => {
            event.preventDefault();
            const value = input.current?.valueAsNumber;
            if (value != null && Number.isInteger(value) && value >= 1 && value <= total) {
              inspect(value - 1);
              close();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              close();
            }
          }}
        >
          <label className="flex flex-wrap items-center gap-2">
            {t('jump')}
            <input
              ref={input}
              type="number"
              className="h-11 w-24 rounded-control border border-input bg-surface px-2 text-base tabular-nums"
              min={1}
              max={total}
              step={1}
              defaultValue={index + 1}
              inputMode="numeric"
              required
            />
          </label>
          <Button aria-label={t('jump')} type="submit" size="icon" variant="outline">
            <ArrowRight aria-hidden />
          </Button>
        </form>
      )}
    </div>
  );
}

export function GestureInspector({ cycle, model, cursor, playing, inspect, seek, pause }: Props) {
  const { gestures, end, records } = model;
  const { index, time } = cursor;
  const gesture = gestures[index]!;
  const { row, loading } = useDetail(gesture, playing);
  const previous = gestures[index - 1];
  const t = useTranslations('statistics.historyExplorer');
  const common = useTranslations('common');
  const g = useTranslations('gesture');
  const table = useTranslations('tables.specialAllocation');
  const format = useFormat();
  const left = (gestureIndex: number) => {
    if (!gestureIndex) return t('opening');
    const deadline = gestures[gestureIndex - 1]?.PrizeTime;
    if (!deadline || deadline < 0) return common('status.unavailable');
    const diff = deadline - gestures[gestureIndex]!.TimeStamp;
    return t(diff < 0 ? 'after' : 'before', { duration: format.duration(Math.abs(diff)) });
  };
  const finish = index >= gestures.length - 3 && index > 0;
  const simultaneous =
    previous?.TimeStamp === gesture.TimeStamp ||
    gestures[index + 1]?.TimeStamp === gesture.TimeStamp;
  const crossed = records.find((r) => r.cross === time && r.index > 0);
  const record = crossed ?? records.find((r) => r.index === index);
  // The record changes only when the previous duration is exceeded.
  // A crossing can occur while a different wallet is the Last Signer.
  const prior =
    record && record.index > 0
      ? crossed
        ? time - record.from - 1
        : record.from - record.gesture.TimeStamp
      : null;
  const method = ['eth', 'ethRandomWalk', 'cst'][row.GestureType];
  const link = participantHref(row.BidderAddr, cycle.RoundNum);
  const value = cost(row);
  const hold = holdAt(gestures, index, end);
  const sameTransaction =
    index === gestures.length - 1 && row.TxHash && row.TxHash === cycle.TxHash;
  const deadline = gesture.PrizeTime;
  const extension = previous?.PrizeTime && deadline ? deadline - previous.PrizeTime : 0;
  const fields = [
    [table('method'), method ? g('method.' + method) : common('status.unavailable')],
    [
      g('figures.cost'),
      value != null && method ? (
        <Amount
          key="amount"
          value={value}
          unit={row.GestureType === 2 ? 'CST' : 'ETH'}
          context="card"
        />
      ) : playing ? (
        '—'
      ) : (
        common(loading ? 'status.loadingEllipsis' : 'status.unavailable')
      ),
    ],
    [t('clock'), left(index)],
    [g('figures.held'), <Duration key="held" seconds={hold} />],
  ] as const;
  return (
    <div className="mt-4 border-t border-rule pt-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <GestureStepper
            index={index}
            total={gestures.length}
            playing={playing}
            pause={pause}
            inspect={inspect}
          />
          <AddressChip address={row.BidderAddr} href={link} variant="plain" />
        </div>
        <span className="flex flex-wrap gap-x-2 type-caption text-subtle">
          {table('gestureTime')} <DateTime timestamp={row.TimeStamp} seconds showZone />
        </span>
      </div>
      <dl className="my-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        {fields.map(([label, content]) => (
          <div key={label}>
            <dt className="type-caption text-subtle">{label}</dt>
            <dd className="mt-1 type-body-sm font-medium tabular-nums [overflow-wrap:anywhere]">
              {content}
            </dd>
          </div>
        ))}
      </dl>
      {simultaneous && <p className="my-2 type-label text-muted-foreground">{t('sameSecond')}</p>}
      {finish && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {gestures.slice(-3).map((item, k) => {
            const i = Math.max(0, gestures.length - 3) + k;
            return (
              <button
                type="button"
                key={item.EvtLogId}
                onClick={() => inspect(i)}
                aria-pressed={i === index}
                className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-rule pt-2 text-start type-label hover:border-primary aria-pressed:border-foreground sm:flex-col sm:items-start"
              >
                <span className="text-subtle">
                  {g('header.title', { position: format.count(i + 1) })}
                </span>
                <span className="type-hash">{format.address(item.BidderAddr)}</span>
                <span className="font-semibold">{left(i)}</span>
              </button>
            );
          })}
        </div>
      )}
      {record && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 rounded-control bg-surface-raised px-3 py-2 type-label">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={crossed ? 'text-track-chrono' : 'text-track-endurance'}>
              {crossed ? t('calculated') : t('newRecord')}
            </span>
            <DateTime
              timestamp={crossed ? time : record.from + (record.index === 0 ? 0 : 1)}
              seconds
              showZone
            />
            <span className="type-hash">{format.address(record.gesture.BidderAddr)}</span>
            {record.index === model.chrono.index && (
              <span className="inline-flex flex-wrap gap-x-2 text-track-chrono">
                {t('reign')} <Duration seconds={record.duration} />
              </span>
            )}
          </div>
          {prior != null && (
            <p className="w-full mt-1 type-body-sm text-muted-foreground [overflow-wrap:anywhere]">
              {t(crossed ? 'reignPassed' : 'holdPassed', {
                n: format.count(record.index + 1),
                duration: format.duration(prior),
              })}
              {crossed && time !== gesture.TimeStamp && <> {t('between')}</>}
            </p>
          )}
          {crossed ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0 max-w-full whitespace-normal"
              onClick={() => inspect(record.index)}
            >
              {g('header.title', { position: format.count(record.index + 1) })}
              <ArrowRight aria-hidden />
            </Button>
          ) : record.index > 0 && record.cross != null ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0 max-w-full whitespace-normal"
              onClick={() => seek(record.cross!)}
            >
              {t('showMoment')}
              <ArrowRight aria-hidden />
            </Button>
          ) : null}
        </div>
      )}
      {sameTransaction && (
        <p className="mt-2 type-label text-muted-foreground">{t('sameTransaction')}</p>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        <details
          className="group min-w-0 max-w-full type-label"
          onToggle={(event) => {
            if (event.currentTarget.open) pause();
          }}
        >
          <summary className="min-h-11 cursor-pointer content-center text-muted-foreground hover:text-foreground">
            {t('details')}
          </summary>
          <div className="mb-2 grid gap-1.5 text-muted-foreground">
            <span className="type-hash break-all">
              {format.address(row.BidderAddr, { variant: 'full' })}
            </span>
            {value !== null && method && (
              <Amount
                value={value}
                unit={row.GestureType === 2 ? 'CST' : 'ETH'}
                context="exact"
                className="whitespace-normal break-all"
              />
            )}
            {deadline && deadline > 0 ? (
              <span>
                {g('rows.finalizationTime')} · <DateTime timestamp={deadline} showZone seconds />
              </span>
            ) : null}
            {extension > 0 && (
              <span>{g('rows.clockExtended', { duration: format.duration(extension) })}</span>
            )}

            <Link
              href={'/gesture/' + row.EvtLogId}
              prefetch={false}
              className="flex min-h-11 items-center gap-2 text-primary hover:underline"
            >
              {g('header.fallback', { id: row.EvtLogId })}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </details>
        <div className="flex flex-wrap items-center gap-x-3">
          <CopyGesture key={row.EvtLogId} gesture={row} time={time} pause={pause} />
          <Link
            href={link}
            prefetch={false}
            className="flex min-h-11 items-center gap-1 type-label text-primary hover:underline"
          >
            {t('trace')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
