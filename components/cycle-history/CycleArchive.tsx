'use client';

import { memo, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  X,
  Search,
  BookOpen,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/services/api';
import { isZeroAddress } from '@/utils/format';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { cycleHref, participantHref, roleHref, roleOrder } from '@/lib/cycle-history/summary';
import { buildTimeline, type CycleTimeline } from '@/lib/cycle-history/timeline';
import { useFormat } from '@/hooks/useFormat';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { historicalGestureOptions } from '@/hooks/useHistoricalGestures';
import type { RoundInfo } from '@/services/api/types';
import { AddressChip } from '@/components/ui/address-chip';
import { Amount } from '@/components/ui/amount';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { DateTime } from '@/components/ui/date-time';
import { Duration } from '@/components/ui/duration';
import { OrbitMark } from '@/components/ui/orbit-mark';
import { isPublicationPending, type ArtStatus } from '@/components/ui/art-frame';
import { UnknownValue } from '@/components/ui/unknown-value';
import { cycleRoles } from '@/components/winnings/cycleRoles';
import { participantAddress } from '@/components/winnings/participantAddress';

import { CyclePortrait } from './explorer/CyclePortrait';
import { WalletResultStrip } from './results/WalletResultStrip';
import { roleStyle } from './RoleSummary';
import { TokenArt } from './Artwork';
import styles from './History.module.css';

const GROUP = 4;
const windows = [3600, 86400, 604800];
type RecordView = { cycle: RoundInfo; model?: CycleTimeline; failed: boolean; retry: () => void };

function CompareRow({ cycle, model, failed }: RecordView) {
  const [art, setArt] = useState<ArtStatus>('loading');
  const progress = useTranslations('common.artworkProgress');
  const t = useTranslations('allocation'),
    stats = useTranslations('statistics'),
    fmt = useFormat();
  const common = useTranslations('common');
  const roles = cycleRoles(cycle);
  return (
    <li className={styles.rows}>
      <Link
        href={`/allocation/${cycle.RoundNum}`}
        className="link-quiet flex flex-wrap items-center gap-3"
        prefetch={false}
      >
        <span className="w-14">
          <TokenArt id={cycle.TokenId} seed={cycle.TokenSeed} onStatusChange={setArt} />
        </span>
        <span className="flex flex-wrap gap-x-2 lg:flex-col">
          <strong className="type-title">{t('formats.cycle', { cycle: cycle.RoundNum })}</strong>
          <DateTime className="type-caption text-subtle" timestamp={cycle.TimeStamp} />
          {isPublicationPending(art) && (
            <span className="type-caption text-muted-foreground">{progress(art)}</span>
          )}
        </span>
      </Link>
      {roleOrder.map((id) => {
        const role = roles.find((r) => r.id === id);
        const finalCst = model?.finalCst;
        // Some list responses omit the Last CST Signer. A verified gesture is a
        // source for its address, never for a token id or allocation amount.
        const address = role?.address || (id === 'finalCst' ? finalCst?.BidderAddr : undefined);
        const count = address && model ? (model.counts.get(address.toLowerCase()) ?? 0) : null;
        const hasAmount = id === 'signature' && role?.eth != null;
        const hasMetric =
          hasAmount ||
          (model && (id === 'chrono' || id === 'endurance')) ||
          (id === 'finalCst' && !!finalCst?.BidPosition);
        return (
          <div key={id} className={styles.cell}>
            <span className="type-caption text-subtle min-[961px]:sr-only">
              {t(`details.recipientSection.cards.${id}.title`)}
            </span>
            {address ? (
              <>
                <AddressChip
                  address={address}
                  variant="plain"
                  href={participantHref(address, cycle.RoundNum)}
                  showCopy={false}
                  wrapLabel
                />
                {count !== null || hasAmount ? (
                  <Link
                    href={roleHref(cycle.RoundNum, id)}
                    className="link-quiet flex min-h-7 flex-wrap items-baseline gap-x-1.5 type-caption text-muted-foreground"
                  >
                    <span className="sr-only">
                      {t('formats.cycle', { cycle: cycle.RoundNum })} ·{' '}
                      {t(`details.recipientSection.cards.${id}.title`)}
                    </span>
                    {hasAmount ? <Amount unit="ETH" value={role.eth} /> : null}
                    {model && (id === 'chrono' || id === 'endurance') ? (
                      <Duration
                        seconds={id === 'chrono' ? model.chrono.duration : model.endurance.hold}
                        maxUnits={2}
                      />
                    ) : null}
                    {id === 'finalCst' && finalCst?.BidPosition
                      ? t('history.gesture', { n: fmt.count(finalCst.BidPosition) })
                      : null}
                    {count !== null ? (
                      <span>
                        {hasMetric && <span aria-hidden>· </span>}
                        {stats('hub.figures.gestures', { count })}
                      </span>
                    ) : null}
                  </Link>
                ) : (
                  <UnknownValue
                    className="min-h-7 type-caption"
                    label={common(
                      failed || !cycle.RoundStats.TotalBids
                        ? 'status.unavailable'
                        : 'status.loadingEllipsis',
                    )}
                  />
                )}
              </>
            ) : (
              <UnknownValue label={common('status.unavailable')} />
            )}
          </div>
        );
      })}
    </li>
  );
}

// Give the beginning room on a weeks-long scale. Presets and the playback
// cursor still represent the same exact elapsed seconds on every portrait.
export function timeAt(progress: number, duration: number) {
  const stops = [0, ...windows.filter((t) => t < duration), duration];
  const fraction = Math.min(1, Math.max(0, progress)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(fraction));
  return Math.round(stops[i]! + (fraction - i) * (stops[i + 1]! - stops[i]!));
}

// Wait for an explicit request before reading auxiliary ledgers, and
// confine the reads to the visible group. A recipient may have no gestures.
const WalletTrace = memo(function WalletTrace({
  views,
  wallet,
  onSelect,
}: {
  views: RecordView[];
  wallet: string;
  onSelect: (wallet: string) => void;
}) {
  const t = useTranslations('allocation.history');
  const lookup = useTranslations('myPages.allocations.lookup');
  const fmt = useFormat();
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const details = useQueries({
    queries: views.map(({ cycle }) => ({
      queryKey: ['roundInfo', cycle.RoundNum],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.get_round_info(cycle.RoundNum, { signal }),
      enabled: open && !cycle.AllPrizes?.length,
      staleTime: 30_000,
    })),
  });
  const shares = useQueries({
    queries: views.map(({ cycle }) => ({
      queryKey: ['stakingCSTRewardsByRound', cycle.RoundNum],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.get_staking_cst_rewards_by_round(cycle.RoundNum, { signal }),
      enabled: open && cycle.StakingDepositAmountEth !== 0,
      staleTime: 30_000,
    })),
  });
  const addresses = new Set<string>();
  function include(value: string | null | undefined) {
    const address = participantAddress(value);
    if (address && !isZeroAddress(address)) addresses.add(address.toLowerCase());
  }
  if (open)
    views.forEach(({ model, cycle }, i) => {
      model?.counts.forEach((_, key) => include(key));
      for (const role of cycleRoles(cycle)) include(role.address);
      for (const row of (details[i]?.data ?? cycle).AllPrizes ?? [])
        if (row.RecordType != null && row.RecordType < 15) include(row.WinnerAddr);
      for (const row of shares[i]?.data ?? []) include(row.StakerAddr);
    });
  if (wallet) addresses.add(wallet);
  function select(value: string) {
    setInvalid(false);
    onSelect(value);
    setOpen(false);
  }
  return (
    <>
      <div className="flex max-w-full items-center gap-2">
        <button
          type="button"
          className={styles.stageLink}
          aria-expanded={open}
          onClick={() => {
            setInvalid(false);
            setOpen(!open);
          }}
        >
          <Search aria-hidden className="size-4" />
          {wallet ? fmt.address(wallet) : t('trace')}
        </button>
        {wallet ? (
          <button
            type="button"
            className={styles.stageLink}
            onClick={() => select('')}
            aria-label={t('clear')}
          >
            <X aria-hidden className="size-4" />
          </button>
        ) : null}
      </div>
      {open ? (
        <form
          className="grid w-full items-start gap-4 border-y border-rule py-4 sm:grid-cols-[auto_1fr]"
          onSubmit={(e) => {
            e.preventDefault();
            const address = participantAddress(
              String(new FormData(e.currentTarget).get('address') ?? ''),
            );
            if (!address || isZeroAddress(address)) {
              setInvalid(true);
              return;
            }
            select(address.toLowerCase());
          }}
        >
          <FormField label={t('trace')}>
            {(control) => (
              <select
                {...control}
                className="min-h-11 max-w-full rounded-control border border-rule bg-surface px-3 type-label text-foreground"
                value={wallet}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">{t('trace')}</option>
                {[...addresses].sort().map((a) => (
                  <option key={a} value={a}>
                    {fmt.address(a)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label={lookup('label')} error={invalid ? lookup('invalid') : null}>
            {(control) => (
              <div className="flex flex-wrap gap-2">
                <Input
                  {...control}
                  className="min-h-11 min-w-0 flex-1 basis-44 font-mono"
                  name="address"
                  placeholder="0x…"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  onChange={() => setInvalid(false)}
                />
                <Button type="submit" variant="outline">
                  {lookup('submit')}
                  <ArrowRight aria-hidden />
                </Button>
              </div>
            )}
          </FormField>
        </form>
      ) : null}
    </>
  );
});

function PortraitPlayer({
  views,
  wallet,
  trace,
}: {
  views: RecordView[];
  wallet: string;
  trace: (value: string) => void;
}) {
  const t = useTranslations('allocation'),
    stats = useTranslations('statistics'),
    tables = useTranslations('tables');
  const format = useFormat(),
    reduce = usePrefersReducedMotion();
  const [progress, seek] = useState(1);
  const [playing, setPlaying] = useState(false);
  const selectWallet = useCallback(
    (value: string) => {
      trace(value);
      seek(1);
      setPlaying(false);
    },
    [trace],
  );
  const duration = Math.max(1, ...views.map(({ model }) => (model ? model.end - model.start : 0)));
  const elapsed = timeAt(progress, duration);
  const ready = views.some((v) => v.model);
  useEffect(() => {
    if (!playing) return;
    const origin = performance.now();
    const start = progress >= 1 ? 0 : progress;
    let last = origin,
      frame = 0;
    function advance(now: number) {
      if (now - last >= (reduce ? 250 : 50)) {
        last = now;
        const next = Math.min(1, start + (now - origin) / 16000);
        seek(next);
        if (next >= 1) {
          setPlaying(false);
          return;
        }
      }
      frame = requestAnimationFrame(advance);
    }
    function pause() {
      if (document.hidden) setPlaying(false);
    }
    frame = requestAnimationFrame(advance);
    document.addEventListener('visibilitychange', pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pause);
    };
    // The start time is captured once per play, not at each frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, reduce]);
  const presets = [...windows.filter((t) => t < duration), duration];
  const address = participantAddress(wallet);

  const cursorLabel = progress === 1 ? t('history.end') : format.duration(elapsed, { maxUnits: 3 });
  return (
    <section className={cn(styles.stage, styles.archive)} aria-labelledby="portraits-title">
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:contents">
        <h2 className={styles.display} id="portraits-title">
          {t.rich('history.shape', { em: (chunks) => <em>{chunks}</em> })}
        </h2>
        <WalletTrace views={views} wallet={wallet} onSelect={selectWallet} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 max-sm:contents">
        <p className="hidden max-w-2xl type-body-sm text-muted-foreground sm:block">
          {t('history.reading')}
        </p>
        <details className="group min-w-0 open:w-full max-sm:ms-auto">
          <summary
            title={t('history.guide')}
            className="flex w-fit min-h-11 min-w-11 justify-center cursor-pointer list-none items-center gap-2 type-label text-subtle hover:text-foreground [&::-webkit-details-marker]:hidden"
          >
            <BookOpen className="size-4" aria-hidden />
            <span className="max-sm:sr-only max-sm:group-open:not-sr-only">
              {t('history.guide')}
            </span>
          </summary>
          <div className="grid gap-5 border-y border-rule py-5 type-body-sm text-muted-foreground lg:grid-cols-3">
            <p>
              <strong className="mb-1 block text-foreground">
                {stats('historyExplorer.portrait')}
              </strong>
              <span className="sm:hidden">{t('history.reading')} </span>
              {t('history.artNote')}
            </p>
            <p>
              <strong className="mb-1 block text-foreground">
                {stats('historyExplorer.title')}
              </strong>
              {stats('historyExplorer.timelineHelp')} {stats('historyExplorer.walletsHelp')}
            </p>
            <p>
              <strong className="mb-1 block text-foreground">
                {t('details.recipientSection.title')}
              </strong>
              {t('details.recipientSection.rolesInfo')}
            </p>
          </div>
        </details>
      </div>
      {address ? (
        <Link
          className="link-quiet mt-3 inline-flex min-h-11 items-center gap-2 type-label max-sm:w-full"
          href={`/allocation?address=${address}#participant`}
        >
          {t('history.activity')} · {format.address(address)}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      ) : null}
      <div
        className={styles.portraits}
        style={{ '--history-columns': Math.min(4, views.length) } as CSSProperties}
      >
        {views.map(({ cycle, model, failed, retry }) => {
          const cycleId = cycle.RoundNum;
          const count = model
            ? model.gestures.filter(
                (g) =>
                  g.TimeStamp - model.start <= elapsed &&
                  (!wallet || g.BidderAddr.toLowerCase() === wallet),
              ).length
            : !wallet && progress === 1
              ? cycle.RoundStats.TotalBids
              : null;
          return (
            <div key={cycleId} className="flex min-w-0 flex-col items-center gap-1.5">
              <Link
                href={cycleHref(cycleId, address ?? undefined)}
                className={styles.portrait}
                prefetch={false}
              >
                {model ? (
                  <CyclePortrait
                    cycle={cycleId}
                    gestures={model.gestures}
                    endTime={model.end}
                    elapsedSeconds={elapsed}
                    address={wallet || undefined}
                  />
                ) : (
                  <div className="grid aspect-square place-items-center" aria-hidden>
                    <OrbitMark className="w-2/5" />
                  </div>
                )}
                <span className="inline-flex items-center gap-2 type-title">
                  {t('formats.cycle', { cycle: cycleId })}
                  <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden />
                </span>
                <span className="mt-0.5 block type-caption text-muted-foreground">
                  {count != null ? stats('hub.figures.gestures', { count }) : '—'}
                </span>
              </Link>
              {failed ? (
                <button
                  type="button"
                  onClick={retry}
                  className="min-h-11 type-caption hover:underline"
                >
                  {t('history.retry')}
                </button>
              ) : null}
              <WalletResultStrip compact cycle={cycleId} publicAddress={address ?? undefined} />
            </div>
          );
        })}
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-rule pt-2 sm:gap-x-4 sm:pt-3">
        <button
          type="button"
          aria-label={playing ? t('history.pause') : t('history.play')}
          className={styles.play}
          disabled={!ready}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? (
            <Pause className="size-4" aria-hidden />
          ) : (
            <Play className="size-4" aria-hidden />
          )}
        </button>
        <div className="min-w-20 max-sm:max-w-28">
          <div className="type-caption text-subtle">{stats('charts.endurance.timeIntoCycle')}</div>
          <span className="type-label tabular-nums">{cursorLabel}</span>
        </div>
        <input
          type="range"
          min={0}
          max={10000}
          value={Math.round(progress * 10000)}
          disabled={!ready}
          aria-label={stats('charts.endurance.timeIntoCycle')}
          aria-valuetext={cursorLabel}
          className={styles.timeline}
          style={{ '--playhead': progress * 100 + '%' } as CSSProperties}
          onChange={(e) => {
            setPlaying(false);
            seek(Number(e.target.value) / 10000);
          }}
        />
        <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:justify-between">
          {presets.map((s, i) => (
            <button
              key={s}
              className={cn(
                'min-h-11 min-w-11 rounded-full px-3 type-label text-subtle hover:text-foreground',
                elapsed === s && 'bg-surface text-foreground',
              )}
              disabled={!ready}
              aria-pressed={elapsed === s}
              onClick={() => {
                setPlaying(false);
                seek((i + 1) / presets.length);
              }}
            >
              {s === duration ? t('history.end') : format.duration(s, { maxUnits: 1 })}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-3 type-caption text-subtle">
        <span>
          {tables('columns.cycle')} {views[0]!.cycle.RoundNum}
          {views.length > 1 ? ` – ${views.at(-1)!.cycle.RoundNum}` : ''}
        </span>
        <span>{t('history.elapsedNote')}</span>
      </div>
    </section>
  );
}

export function CycleArchive({ cycles }: { cycles: RoundInfo[] }) {
  const [offset, move] = useState(0);
  const [wallet, trace] = useState('');
  const [mode, setMode] = useState<'recipients' | 'moments'>('recipients');
  const t = useTranslations('allocation'),
    tables = useTranslations('tables');
  const start = Math.min(offset, Math.max(0, Math.floor((cycles.length - 1) / GROUP) * GROUP));
  const selected = cycles.slice(start, start + GROUP).reverse();
  const reads = useQueries({ queries: selected.map((c) => historicalGestureOptions(c)) });
  const views = selected.map((cycle, i) => {
    const read = reads[i]!;
    return {
      cycle,
      model: read.data?.length ? buildTimeline(read.data, cycle.TimeStamp) : undefined,
      failed: read.isError,
      retry: () => void read.refetch(),
    };
  });
  if (!selected.length) return null;
  return (
    <div className="mb-[var(--block-gap)]">
      {cycles.length > GROUP ? (
        <div className="mb-4 flex flex-wrap justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={start + GROUP >= cycles.length}
            onClick={() => move(start + GROUP)}
          >
            <ArrowLeft aria-hidden />
            {tables('pagination.previous')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={start === 0}
            onClick={() => move(start - GROUP)}
          >
            {tables('pagination.next')}
            <ArrowRight aria-hidden />
          </Button>
        </div>
      ) : null}
      <PortraitPlayer
        key={selected.map((v) => v.RoundNum).join(',')}
        views={views}
        wallet={wallet}
        trace={trace}
      />
      <SectionHeader
        className="mt-8 mb-2 sm:mb-3"
        title={mode === 'recipients' ? t('details.recipientSection.title') : t('history.moments')}
        actions={
          <SegmentedControl
            hideLabel
            label={t('recipients.header.title')}
            options={[
              { value: 'recipients', label: t('history.results') },
              { value: 'moments', label: t('history.moments') },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        }
      />
      {mode === 'recipients' ? (
        <>
          <div aria-hidden className={cn(styles.rows, styles.cols, 'type-caption text-subtle')}>
            <span>{tables('allocation.columns.finalized')}</span>
            {roleOrder.map((id) => {
              const { Icon, color } = roleStyle[id];
              return (
                <span key={id} className="flex items-center gap-1.5">
                  <Icon aria-hidden className={cn('size-4 shrink-0', color)} />
                  {t(`details.recipientSection.cards.${id}.title`)}
                </span>
              );
            })}
          </div>
          <ul>
            {views
              .slice()
              .reverse()
              .map((view) => (
                <CompareRow {...view} key={view.cycle.RoundNum} />
              ))}
          </ul>
        </>
      ) : (
        <ul>
          {views
            .slice()
            .reverse()
            .map(({ cycle, model }) => (
              <li
                key={cycle.RoundNum}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-rule-faint py-4"
              >
                <Link href={`/allocation/${cycle.RoundNum}`} className="link-quiet type-title">
                  {t('formats.cycle', { cycle: cycle.RoundNum })}
                </Link>
                {model ? (
                  <CycleMoments cycle={cycle} model={model} />
                ) : (
                  <Link href={roleHref(cycle.RoundNum, 'signature')} className="link-quiet">
                    {t('history.explore')}
                  </Link>
                )}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

export function CycleMoments({
  cycle,
  model,
  publicAddress,
}: {
  cycle: RoundInfo;
  model: CycleTimeline;
  publicAddress?: string;
}) {
  const t = useTranslations('allocation.history'),
    format = useFormat();
  const highlights = useMemo(() => {
    const { gestures, chrono, endurance } = model;
    const prior = gestures.at(-2)?.PrizeTime;
    const remaining = prior != null && prior > 0 ? prior - model.last.TimeStamp : null;
    const items = [
      {
        href: roleHref(cycle.RoundNum, 'chrono', publicAddress),
        text: t('reign', {
          n: format.count(chrono.index + 1),
          duration: format.duration(chrono.duration, { maxUnits: 2 }),
        }),
      },
      {
        href: roleHref(cycle.RoundNum, 'endurance', publicAddress),
        text: t('hold', {
          n: format.count(endurance.index + 1),
          duration: format.duration(endurance.hold, { maxUnits: 2 }),
        }),
      },
    ];
    if (remaining !== null)
      items.push({
        href: roleHref(cycle.RoundNum, 'signature', publicAddress),
        text: t(remaining >= 0 ? 'before' : 'after', {
          duration: format.duration(Math.abs(remaining)),
        }),
      });
    return items;
  }, [cycle, model, format, t, publicAddress]);
  return (
    <div className="grid min-w-0 flex-1 basis-full gap-2 sm:grid-cols-3 lg:basis-3/4">
      {highlights.map(({ text, href }) => (
        <Link
          href={href}
          className="link-quiet flex items-start justify-between gap-3 py-2 pe-3 type-body-sm text-muted-foreground sm:border-s sm:border-rule sm:ps-4"
          key={href}
        >
          {text}
          <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0" />
        </Link>
      ))}
    </div>
  );
}
