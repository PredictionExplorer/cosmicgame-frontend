'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ValuePending } from '@/components/home/observatory/ValuePending';
import type { useCstPrice } from '@/hooks/useCstPrice';
import { formatCstUsd } from '@/lib/cstPrice';

const loadSwap = () => import('./SwapDialog');
const SwapDialog = dynamic(loadSwap, { ssr: false });

/** All Observatory entry points share one draft and one in-flight transaction. */
export function useSwapDialog(market: ReturnType<typeof useCstPrice>) {
  const [state, setState] = useState<'initial' | 'open' | 'closed' | 'connecting'>('initial');
  const opener = useRef<HTMLElement | null>(null);
  const openSwap = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setState('open');
  }, []);
  useEffect(() => {
    const openFromLink = () => {
      if (window.location.hash === '#swap') openSwap();
    };
    openFromLink();
    window.addEventListener('hashchange', openFromLink);
    return () => window.removeEventListener('hashchange', openFromLink);
  }, [openSwap]);

  const close = useCallback(() => {
    setState('closed');
    if (window.location.hash === '#swap') {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );
    }
  }, []);
  const restoreFocus = useCallback(() => {
    const target = opener.current;
    if (target?.isConnected && target !== document.body) target.focus();
    else document.getElementById('cst-market')?.focus();
  }, []);
  return {
    openSwap,
    dialog: state !== 'initial' && (
      <SwapDialog
        market={market}
        open={state === 'open'}
        connecting={state === 'connecting'}
        onConnect={() => setState('connecting')}
        close={close}
        restoreFocus={restoreFocus}
      />
    ),
  };
}

export function CstMarket({
  onOpen,
  market,
}: {
  onOpen: () => void;
  market: ReturnType<typeof useCstPrice>;
}) {
  const t = useTranslations('home.swap');
  const locale = useLocale();
  const { data, isLoading } = market;
  return (
    <button
      id="cst-market"
      type="button"
      aria-haspopup="dialog"
      title={t('title')}
      onClick={onOpen}
      onPointerEnter={() => void loadSwap()}
      onFocus={() => void loadSwap()}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule bg-surface-raised ps-2 pe-3 type-label text-foreground transition-colors hover:border-primary/60 sm:min-h-9"
    >
      <Image alt="" src="/images/cst.png" width={20} height={20} className="rounded-full" />
      <span aria-hidden>CST</span>
      <span className="sr-only">{t('price')}</span>
      <span className="tabular-nums text-muted-foreground" data-testid="cst-price">
        {data ? (
          formatCstUsd(data.cstUsd, locale)
        ) : isLoading ? (
          <ValuePending ch={7} />
        ) : (
          <>
            <span aria-hidden>—</span>
            <span className="sr-only">{t('priceUnavailable')}</span>
          </>
        )}
      </span>
      <span className="flex items-center gap-1.5 border-s border-rule ps-2.5 font-semibold text-primary">
        <ArrowLeftRight aria-hidden className="size-3.5" />
        {t('open')}
      </span>
    </button>
  );
}
