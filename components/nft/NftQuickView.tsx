'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { getSpectralSweepUrl } from '@/utils/urls';
import { formatCount } from '@/utils/format';
import { formatId } from '@/utils/format/ids';
import type { CollectionTraits } from '@/hooks/useNftTraits';
import type { CategoricalTraitKey } from '@/lib/nftMetadata';
import { AnchoringIcon } from '@/lib/conceptIcons';
import { Link } from '@/i18n/navigation';
import { WallLabelMeta } from '@/components/ui/art-frame';
import { signatureMedia, useSignatureAlt } from '@/components/nft/signatureArt';
import { useSignatureArtLabel } from '@/components/nft/useSignatureArtLabel';
import { SignatureViewer } from '@/components/nft/SignatureViewer';
import { TraitSheet } from '@/components/nft/traits';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

import { viewParameter, type EditionView } from './inkLinks';

/** The list fields the quick view needs for one token. */
export interface NftQuickViewItem {
  TokenId: number;
  Seed?: string | number;
  TokenName?: string;
  /** Anchored right now: a quiet tag in the label. */
  Staked?: boolean;
  /** Imprint time (unix seconds), for the "Rendering" state of a fresh token. */
  TimeStamp?: number;
}

/**
 * Where the arrow keys belong to the focused control rather than to the
 * dialog's previous / next: the media controls, fields, sliders and
 * composite widgets that move their own selection.
 */
const ARROW_OWNING_SELECTOR = [
  'video',
  'audio',
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="slider"]',
  '[role="radiogroup"]',
  '[role="tablist"]',
  '[role="listbox"]',
  '[role="menu"]',
].join(',');

/** Props for {@link NftQuickView}. */
export interface NftQuickViewProps {
  initialView?: EditionView;
  openLightFilm?: boolean;
  /** Token to show; `null` keeps the dialog closed. */
  tokenId: number | null;
  /** Tokens reachable with the previous / next controls (usually the visible page). */
  items: readonly NftQuickViewItem[];
  onOpenChange: (open: boolean) => void;
  onNavigate: (tokenId: number) => void;
  /** `undefined` while the trait index loads, `null` when unavailable. */
  collectionTraits: CollectionTraits | null | undefined;
  /** Filter the gallery by a trait value (the dialog closes itself first). */
  onSelectTrait?: (key: CategoricalTraitKey, value: string) => void;
}

/**
 * Browse the filtered collection without losing the visitor's place on the wall.
 * Navigation stays with the title and above the picture. The plate and notes
 * scroll independently on a desktop and stack on smaller screens.
 */
export function NftQuickView({
  tokenId,
  initialView,
  openLightFilm,
  items,
  onOpenChange,
  onNavigate,
  collectionTraits,
  onSelectTrait,
}: NftQuickViewProps) {
  const t = useTranslations('traits');
  const locale = useLocale();
  const signatureAlt = useSignatureAlt();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const index = useMemo(
    () => items.findIndex((item) => item.TokenId === tokenId),
    [items, tokenId],
  );
  const item = index >= 0 ? items[index] : undefined;
  const previous = index > 0 ? items[index - 1] : undefined;
  const next = index >= 0 && index < items.length - 1 ? items[index + 1] : undefined;

  const open = tokenId !== null && item !== undefined;
  const id = item ? formatId(item.TokenId) : '';
  const name = item?.TokenName?.trim() || null;
  const title = name ?? t('quickView.title', { id });
  // Keep the number in a single text node. On a phone the title is still
  // spoken in full while the numeral leaves room for the navigation.
  const [before, after] = id ? title.split(id) : [];
  const [choice, setChoice] = useState<{ token: number; view: EditionView | null } | null>(null);
  if (choice && choice.token !== tokenId) setChoice(null);
  const activeView = choice && choice.token === tokenId ? choice.view : initialView;
  const seed = item?.Seed ?? '';
  const entry = collectionTraits?.byId.get(item?.TokenId ?? -1) ?? null;
  const rarity = collectionTraits?.rarity.byId.get(item?.TokenId ?? -1) ?? null;
  const rarityTotal = collectionTraits?.rarity.total ?? 0;
  const media = signatureMedia(seed);
  const alt = signatureAlt({ id, name, entry });
  const { label: unavailableLabel, renderPending } = useSignatureArtLabel(item?.TimeStamp);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target;
    if (target instanceof Element && target.closest('[role="dialog"]') !== event.currentTarget)
      return;
    if (target instanceof Element && target.closest(ARROW_OWNING_SELECTOR)) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' && previous) {
      event.preventDefault();
      onNavigate(previous.TokenId);
    } else if (event.key === 'ArrowRight' && next) {
      event.preventDefault();
      onNavigate(next.TokenId);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={() => {
          // This controlled dialog has gallery buttons outside DialogTrigger.
          // Capture their focus before Radix moves it into the quick view.
          returnFocusRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef.current?.isConnected) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
        onKeyDown={handleKeyDown}
        className="flex max-h-[96dvh] w-[calc(100vw-1rem)] max-w-[90rem] flex-col gap-0 overflow-y-auto overscroll-contain border-rule bg-surface-raised p-0 shadow-float sm:w-[calc(100vw-3rem)] sm:rounded-surface lg:grid lg:h-[min(94dvh,62rem)] lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden [&>button:first-child]:right-2.5 [&>button:first-child]:top-2.5 [&>button:first-child]:m-0 [&>button:first-child]:size-11"
        data-testid="nft-quick-view"
      >
        {item ? (
          <>
            <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-rule-faint py-2 ps-4 pe-16 sm:ps-6 sm:pe-16 lg:col-span-full">
              <DialogPrimitive.Title
                aria-label={title}
                className="min-w-0 type-heading-2 [overflow-wrap:anywhere]"
              >
                {name ?? (
                  <>
                    <span className="max-sm:sr-only">{before}</span>
                    {id}
                    {after && <span className="max-sm:sr-only">{after}</span>}
                  </>
                )}
              </DialogPrimitive.Title>
              <DialogDescription className="sr-only">
                {t('quickView.description')}
              </DialogDescription>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  disabled={!previous}
                  onClick={() => previous && onNavigate(previous.TokenId)}
                  aria-label={t('quickView.previous')}
                >
                  <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  disabled={!next}
                  onClick={() => next && onNavigate(next.TokenId)}
                  aria-label={t('quickView.next')}
                >
                  <ArrowRight aria-hidden className="rtl:-scale-x-100" />
                </Button>
              </div>
            </div>
            <div className="flex min-w-0 shrink-0 flex-col justify-center-safe bg-surface p-3 sm:p-5 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-6">
              <SignatureViewer
                key={item.TokenId}
                initialView={initialView}
                onViewChange={(view) => setChoice({ token: item.TokenId, view })}
                openLightFilm={openLightFilm}
                tokenId={item.TokenId}
                seed={seed}
                media={media}
                subject={title}
                alt={alt}
                tokenLabel={id}
                unavailableLabel={unavailableLabel}
                renderPending={renderPending}
                className="mx-auto w-full lg:has-[[data-edition=gravity]]:max-w-[clamp(30rem,calc((94dvh-25rem)*3456/2234),100%)]"
                sizes="(max-width: 1023px) 100vw, (max-width: 1440px) 66vw, 60rem"
                spectralSweepUrl={seed ? getSpectralSweepUrl(seed) : undefined}
              />
            </div>

            <div className="flex flex-col gap-6 p-5 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              <div>
                <WallLabelMeta
                  className="mt-0"
                  items={[
                    // An unnamed Signature already carries its number in the title.
                    name ? <span className="tabular-nums">{id}</span> : null,
                    rarity && rarityTotal > 0 ? (
                      <span className="tabular-nums" data-testid="quick-view-rank">
                        {t('rarity.rankOf', {
                          rank: formatCount(rarity.rank, locale),
                          total: formatCount(rarityTotal, locale),
                        })}
                      </span>
                    ) : null,
                    item.Staked ? (
                      <span className="inline-flex items-center gap-1">
                        <AnchoringIcon aria-hidden className="size-3.5" />
                        {t('card.anchoredState')}
                      </span>
                    ) : null,
                  ]}
                />
                <Link
                  href={`/detail/${item.TokenId}${activeView ? `?${viewParameter(activeView)}=${activeView}` : ''}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-4' })}
                >
                  {t('quickView.openDetail')}
                  <ArrowRight aria-hidden className="rtl:-scale-x-100" />
                </Link>
              </div>

              {collectionTraits === undefined ? (
                <div
                  role="status"
                  className="space-y-3"
                  aria-busy="true"
                  aria-label={t('quickView.loading')}
                >
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : entry?.hasArtTraits ? (
                <TraitSheet
                  entry={entry}
                  facets={collectionTraits?.facets ?? null}
                  total={rarityTotal}
                  dense
                  onSelectTrait={
                    onSelectTrait
                      ? (key, value) => {
                          onOpenChange(false);
                          onSelectTrait(key, value);
                        }
                      : undefined
                  }
                />
              ) : (
                <p className="type-body-sm text-muted-foreground">{t('panel.unavailable')}</p>
              )}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
