'use client';

import Image from 'next/image';
import { useId, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronDown,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatEther } from 'viem';
import { useConnection } from 'wagmi';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TxExplorerLink } from '@/components/ui/tx-status';
import { useWalletUi } from '@/contexts/WalletUiContext';
import type { useCstPrice } from '@/hooks/useCstPrice';
import { useCstSwap } from '@/hooks/useCstSwap';
import { formatCstUsd, type CstPrice } from '@/lib/cstPrice';
import { minimumOutput, type SwapAsset } from '@/lib/cstSwap';
import { IMPACT_LIMIT, PERMIT_MINUTES, SLIPPAGE_OPTIONS } from '@/lib/swapReview';
import { cn } from '@/lib/utils';
import { formatAddress, formatNumber } from '@/utils/format';

type Swap = ReturnType<typeof useCstSwap>;

function amount(value: bigint, locale: string) {
  return formatNumber(Number(formatEther(value)), locale, { maximumSignificantDigits: 7 });
}

function percent(value: number, locale: string) {
  return formatNumber(value, locale, { style: 'percent', maximumFractionDigits: 4 });
}

function Token({ asset }: { asset: SwapAsset }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 type-title">
      <Image
        src={asset === 'CST' ? '/images/cst.png' : '/images/Ethereum.png'}
        width={28}
        height={28}
        alt=""
        className="size-7 rounded-full object-contain"
      />
      {asset}
    </span>
  );
}

function AmountRow({ swap, pay, price }: { swap: Swap; pay: boolean; price?: CstPrice }) {
  const t = useTranslations('home.swap');
  const locale = useLocale();
  const label = useId();
  const { input, output, current, amountIn, raw, edit, review, balances } = swap;
  const asset = pay ? input : output;
  const balance = balances.data?.[asset];
  const value = pay ? amountIn : current?.amountOut;
  const usd =
    price && value
      ? Number(formatEther(value)) * (asset === 'ETH' ? price.ethUsd : price.cstUsd)
      : null;
  const editable = pay && !review;
  const display = value ? amount(value, locale) : '0';
  return (
    <div
      className={cn(
        'min-w-0 rounded-surface bg-surface-sunken px-4 py-3',
        editable && 'focus-within:ring-1 focus-within:ring-primary',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 type-caption text-subtle">
        <span id={label} className="type-label text-muted-foreground">
          {pay ? t('pay') : t('receive')}
        </span>
        {balance !== undefined && (
          <span className="tabular-nums">
            {t('balance')} {amount(balance, locale)}
            {editable && balance > 0n && (
              <button
                type="button"
                className="relative ms-2 font-semibold text-primary before:absolute before:-inset-y-3 before:-inset-x-1"
                onClick={() => edit(formatEther(asset === 'ETH' ? balance / 2n : balance))}
              >
                {asset === 'ETH' ? percent(0.5, locale) : t('max')}
              </button>
            )}
          </span>
        )}
      </div>
      <div className="my-1 flex min-h-10 min-w-0 items-center justify-between gap-3">
        {editable ? (
          <input
            aria-labelledby={label}
            aria-invalid={!!raw && !amountIn}
            type="text"
            autoComplete="off"
            inputMode="decimal"
            spellCheck={false}
            placeholder="0"
            value={raw}
            onChange={(event) => edit(event.target.value)}
            className={cn(
              'w-0 min-w-0 flex-1 bg-transparent text-foreground placeholder:text-subtle',
              raw.length > 10 ? 'type-figure-md' : 'type-figure-lg',
            )}
          />
        ) : (
          <output
            aria-labelledby={label}
            title={value ? formatEther(value) : undefined}
            className={cn(
              'min-w-0 break-all',
              display.length > 10 || (pay && raw.length > 10) ? 'type-figure-md' : 'type-figure-lg',
              !value && 'text-subtle',
            )}
          >
            {pay && value ? formatEther(value) : !value && swap.quoting ? '…' : display}
          </output>
        )}
        <Token asset={asset} />
      </div>
      <div className="min-h-5 type-caption tabular-nums text-subtle">
        {usd !== null && <>≈ {formatCstUsd(usd, locale)}</>}
      </div>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 type-body-sm">
      <dt className="text-subtle">{label}</dt>
      <dd className="max-w-[62%] text-end tabular-nums [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function QuoteDetails({ swap }: { swap: Swap }) {
  const t = useTranslations('home.swap');
  const locale = useLocale();
  const { current, slippage, review, step, input, output } = swap;
  if (!current) return null;
  const { amountOut, amountIn, impact, feePpm } = current;
  const min = minimumOutput(amountOut, slippage);
  const rate = formatNumber(Number(amountOut) / Number(amountIn), locale, {
    maximumSignificantDigits: 7,
  });
  const rows = (
    <dl className="grid gap-1.5">
      <Fact label={t('min')}>
        <span title={formatEther(min)}>
          {review ? formatEther(min) : amount(min, locale)} {output}
        </span>
      </Fact>
      <Fact label={t('impact')}>
        <span className={impact >= 0.03 ? 'text-attention' : undefined}>
          {percent(impact, locale)}
        </span>
      </Fact>
      <Fact label={t('fee')}>{percent(feePpm / 1e6, locale)}</Fact>
      {review && <Fact label={t('slippage')}>{percent(slippage / 10_000, locale)}</Fact>}
      {review && step.data && <Fact label={t('gas')}>{amount(step.data.gasCost, locale)} ETH</Fact>}
    </dl>
  );
  const exchange = (
    <span className="tabular-nums">
      1 {input} ≈ {rate} {output}
    </span>
  );
  return review ? (
    <div className="grid gap-1.5">
      <dl>
        <Fact label={t('rate')}>{exchange}</Fact>
      </dl>
      {rows}
    </div>
  ) : (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none sm:min-h-9 flex-wrap items-center justify-between gap-x-2 type-body-sm">
        {exchange}
        <span className="inline-flex items-center gap-1 type-caption text-primary">
          {t('details')}
          <ChevronDown className="size-3.5 group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="pt-2">{rows}</div>
    </details>
  );
}

function SwapActions({ swap, connect }: { swap: Swap; connect: () => void }) {
  const t = useTranslations('home.swap');
  const locale = useLocale();
  const { warmConnectModal } = useWalletUi();
  const {
    preview,
    network,
    account,
    balances,
    amountIn,
    input,
    raw,
    review,
    current,
    step,
    tx,
    busy,
  } = swap;
  const funds = balances.data;
  const approval = step.data?.approval;
  const insufficient = !!amountIn && funds && funds[input] < amountIn;
  const needGas =
    !!funds && funds.ETH <= (input === 'ETH' ? (amountIn ?? 0n) : 0n) + (step.data?.gasCost ?? 0n);
  const blocked = !!current && current.impact >= IMPACT_LIMIT;
  const needsRefresh =
    swap.expired ||
    swap.quoteFailed ||
    step.isError ||
    balances.isError ||
    tx.status === 'failed' ||
    tx.status === 'expired';
  function notice() {
    if (busy) return null;
    if (swap.changed || tx.status === 'accountChanged') return t('accountChanged');
    if (swap.expired || tx.status === 'expired') return t('expired');
    if (tx.status === 'failed' || step.isError) return t('failed');
    if (raw && !amountIn) return t('invalid');
    if (swap.quoteFailed) return t('unavailable');
    if (blocked) return t('blocked', { limit: percent(IMPACT_LIMIT, locale) });
    if (balances.isError) return t('walletError');
    if (insufficient) return t('funds', { symbol: input });
    if (needGas) return t('reserve');
    if (tx.status === 'cancelled') return t('cancelled');
    if (current && current.impact >= 0.03) return t('highImpact');
    return null;
  }
  const message = notice();
  const waiting = swap.quoting || balances.isLoading || step.isFetching;
  const disabled =
    !current || !amountIn || blocked || insufficient || needGas || !!(account && !funds);
  const buttonClass = 'h-auto min-h-12 w-full whitespace-normal py-3 sm:h-auto sm:min-h-12';
  function action() {
    if (busy) {
      return (
        <Button loading className={buttonClass}>
          {tx.status === 'sign' ? t('sign') : t('pending')}
        </Button>
      );
    }
    if (swap.changed || tx.status === 'accountChanged') return null;
    if (needsRefresh) {
      return (
        <Button onClick={swap.refresh} className={buttonClass} loading={waiting}>
          <RefreshCw aria-hidden />
          {t('refresh')}
        </Button>
      );
    }
    if (!preview && !account) {
      return (
        <Button
          variant="commit"
          className={buttonClass}
          onClick={connect}
          onPointerEnter={warmConnectModal}
          onFocus={warmConnectModal}
        >
          <Wallet aria-hidden />
          {t('connect')}
        </Button>
      );
    }
    if (!preview && network.isWrongChain) {
      return (
        <Button
          className={buttonClass}
          loading={network.isSwitching}
          onClick={() => void network.switchToRequiredChain()}
        >
          {t('switch')}
        </Button>
      );
    }
    if (!review) {
      return (
        <Button
          variant="commit"
          className={buttonClass}
          loading={waiting}
          disabled={!!disabled}
          onClick={swap.startReview}
        >
          {!raw ? t('enter') : swap.quoting && !current ? t('loading') : t('review')}
        </Button>
      );
    }
    if (preview) return null;
    return (
      <Button
        className={buttonClass}
        variant="commit"
        disabled={!!disabled || !step.data}
        loading={waiting}
        onClick={() => void swap.submit()}
      >
        {approval === 'token' ? t('approve') : approval === 'permit2' ? t('permit') : t('confirm')}
      </Button>
    );
  }
  return (
    <div className="grid min-w-0 gap-2">
      <div role="status" className="grid gap-1 type-caption text-muted-foreground empty:hidden">
        {message && <span className="text-attention">{message}</span>}
        {preview && <span>{t('preview')}</span>}
        {review && approval && !swap.expired && (
          <span>{t('permission', { minutes: PERMIT_MINUTES })}</span>
        )}
        {tx.status === 'approved' && <span className="text-positive">{t('approved')}</span>}
        {tx.hash && <TxExplorerLink hash={tx.hash} label={t('view')} className="w-fit" />}
      </div>
      {action()}
      {review && !busy && (
        <Button variant="ghost" type="button" onClick={() => swap.edit(raw)}>
          {t('edit')}
        </Button>
      )}
    </div>
  );
}

/** Mounted on first intent and kept alive while a receipt or wallet connection is pending. */
export default function SwapDialog({
  market,
  open,
  connecting,
  onConnect,
  close,
  restoreFocus,
}: {
  market: ReturnType<typeof useCstPrice>;
  open: boolean;
  connecting: boolean;
  onConnect: () => void;
  close: () => void;
  restoreFocus: () => void;
}) {
  const t = useTranslations('home.swap');
  const locale = useLocale();
  const { data: price, isError } = market;
  const { requestConnectModal } = useWalletUi();
  const { isConnected } = useConnection();
  const visible = open || (connecting && isConnected);
  const swap = useCstSwap(visible);
  const { current, review, tx, complete, account, slippage, setSlippage } = swap;
  const recipient = review?.account ?? account;
  // Release Radix's focus trap while the wallet chooser owns the screen.
  function connect() {
    onConnect();
    requestConnectModal();
  }
  return (
    <Dialog
      open={visible}
      onOpenChange={(next) => {
        if (!next) {
          if (review && !swap.busy && !complete) swap.edit(swap.raw);
          close();
        }
      }}
    >
      <DialogContent
        className="max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-[29rem] grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto overscroll-contain p-4 sm:p-6"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!connecting || account) restoreFocus();
        }}
      >
        <div className="space-y-1 pe-8">
          <DialogTitle className="type-heading-2">
            {complete
              ? tx.status === 'success'
                ? t('success')
                : t('pending')
              : review
                ? t('review')
                : t('title')}
          </DialogTitle>
          <DialogDescription className="inline-flex flex-wrap items-center gap-x-2 type-caption">
            <span>Uniswap v4</span>
            <span aria-hidden>·</span>Arbitrum One
            {recipient && (
              <>
                <span aria-hidden>·</span>
                {formatAddress(recipient)}
              </>
            )}
          </DialogDescription>
        </div>
        {complete ? (
          <div className="grid justify-items-center gap-4 py-3">
            {tx.status === 'success' ? (
              <Check
                aria-hidden
                className="size-12 rounded-full bg-positive-surface p-3 text-positive"
              />
            ) : (
              <span role="status" className="type-body-sm text-attention">
                {t('unknown')}
              </span>
            )}
            {tx.amounts && (
              <div className="flex flex-wrap items-center justify-center gap-3 type-figure-md">
                <span title={formatEther(tx.amounts.amountIn)}>
                  {amount(tx.amounts.amountIn, locale)} {swap.input}
                </span>
                <ArrowRight aria-hidden className="size-4 text-subtle" />
                <span title={formatEther(tx.amounts.amountOut)}>
                  {amount(tx.amounts.amountOut, locale)} {swap.output}
                </span>
              </div>
            )}
            {tx.hash && <TxExplorerLink hash={tx.hash} label={t('view')} />}
            <Button className="mt-3 w-full" onClick={() => swap.edit('')}>
              {t('another')}
            </Button>
          </div>
        ) : (
          <>
            <div className="relative grid min-w-0 gap-1">
              <AmountRow swap={swap} pay price={price} />
              <div className="relative z-10 flex h-0 items-center justify-center">
                {review ? (
                  <ArrowDown
                    aria-hidden
                    className="size-8 rounded-full bg-surface-raised p-2 text-primary"
                  />
                ) : (
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label={t('reverse')}
                    className="rounded-full border-rule bg-surface-raised p-0 text-primary hover:bg-surface"
                    onClick={() =>
                      swap.edit(
                        current && !swap.expired ? formatEther(current.amountOut) : '',
                        swap.output,
                      )
                    }
                  >
                    <ArrowDownUp aria-hidden />
                  </Button>
                )}
              </div>
              <AmountRow swap={swap} pay={false} price={price} />
            </div>
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 type-body-sm">
                {price ? (
                  <span title={t('source')} className="inline-flex items-center gap-2 tabular-nums">
                    <span className="text-subtle">CST / USD</span>
                    {formatCstUsd(price.cstUsd, locale)}
                    <span className="sr-only">{t('source')}</span>
                  </span>
                ) : (
                  <span className="text-subtle">{isError ? t('priceUnavailable') : '…'}</span>
                )}
                {review && !swap.busy && !swap.expired && (
                  <button
                    type="button"
                    aria-label={t('refresh')}
                    title={t('refresh')}
                    className="flex min-h-11 items-center gap-1.5 rounded-control px-1 type-caption tabular-nums text-primary hover:bg-surface sm:min-h-8"
                    onClick={swap.refresh}
                  >
                    <RefreshCw aria-hidden className="size-3.5" />
                    {formatNumber(Math.ceil(swap.remainingMs / 1000), locale, {
                      style: 'unit',
                      unit: 'second',
                      unitDisplay: 'short',
                    })}
                  </button>
                )}
                {!review && (
                  <div role="group" aria-label={t('slippage')} className="flex items-center gap-1">
                    <span className="me-1 type-caption text-subtle">{t('slippage')}</span>
                    {SLIPPAGE_OPTIONS.map((bps) => (
                      <button
                        key={bps}
                        type="button"
                        aria-pressed={slippage === bps}
                        className="min-h-11 min-w-11 rounded-control px-1.5 type-caption tabular-nums text-muted-foreground hover:bg-surface aria-pressed:bg-primary/10 aria-pressed:text-primary sm:min-h-8 sm:min-w-9"
                        onClick={() => setSlippage(bps)}
                      >
                        {percent(bps / 10_000, locale)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <QuoteDetails swap={swap} />
            </div>
            <SwapActions swap={swap} connect={connect} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
