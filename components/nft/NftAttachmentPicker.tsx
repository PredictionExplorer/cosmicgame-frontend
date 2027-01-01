'use client';

import { useId, useState } from 'react';
import Image from 'next/image';
import { ImageOff, Paperclip, RefreshCw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SiteLink } from '@/components/layout/SiteLink';
import { ArtFrame } from '@/components/ui/art-frame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSignatureIndex } from '@/components/winnings/useSignatureIndex';
import { networkConfig } from '@/config/networks';
import { openSeaItemLink } from '@/config/walletNftCollections';
import { useCSTInfo } from '@/hooks/useApiQuery';
import {
  useWalletNftCollections,
  useWalletNfts,
  type WalletNftCollection,
} from '@/hooks/useWalletNfts';
import { formatAddress } from '@/utils/format';
import { parseNftTokenId, parseOpenSeaNft, validNftAddress } from '@/utils/nftAttachment';
import { randomWalkImageUrl } from '@/utils/urls';

import { signatureMedia, signatureSources } from './signatureMedia';

interface Asset {
  address: string;
  tokenId: string;
}

interface AttachmentForm {
  contributionType: string;
  setContributionType: (value: string) => void;
  nftDonateAddress: string;
  setNftDonateAddress: (value: string) => void;
  nftId: string;
  setNftId: (value: string) => void;
}

interface PickerProps {
  form: AttachmentForm;
  account?: string | null;
  onEdit?: () => void;
}

export function needsNftSelection(form: AttachmentForm) {
  return form.contributionType === 'NFT' && (!form.nftDonateAddress || !form.nftId);
}

function CosmicArtwork({ tokenId }: { tokenId: number }) {
  const t = useTranslations('detail');
  // Use the gallery's cached index. Only a missing record needs a per-token read.
  const index = useSignatureIndex();
  const seed = index.seedFor(tokenId);
  const lookup = useCSTInfo(seed === undefined && index.state !== 'loading' ? tokenId : null);
  if (index.state === 'loading' || lookup.isLoading)
    return <Skeleton as="span" className="aspect-art w-full" />;
  return (
    <ArtFrame
      sources={signatureSources(signatureMedia(seed ?? lookup.data?.Seed))}
      alt=""
      density="compact"
      sizes="(max-width: 640px) 45vw, 180px"
      unavailableLabel={t('image.artworkUnavailable')}
    />
  );
}

function Artwork({ address, tokenId, kind }: Asset & Pick<WalletNftCollection, 'kind'>) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const detail = useTranslations('detail');
  if (kind === 'cosmic' || kind === 'randomWalk') {
    return (
      <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-edge bg-art-ground">
        {kind === 'randomWalk' ? (
          <ArtFrame
            sources={[randomWalkImageUrl(tokenId), randomWalkImageUrl(tokenId, 'black.png')]}
            alt=""
            density="compact"
            sizes="(max-width: 640px) 45vw, 180px"
            unavailableLabel={detail('image.artworkUnavailable')}
          />
        ) : Number.isSafeInteger(Number(tokenId)) ? (
          <CosmicArtwork tokenId={Number(tokenId)} />
        ) : (
          <ImageOff className="size-5 text-subtle" aria-hidden />
        )}
      </div>
    );
  }
  return (
    <span
      className="relative grid w-full place-items-center overflow-hidden rounded-edge bg-art-ground"
      style={{ aspectRatio: kind === 'openSea' ? '1200 / 630' : '1' }}
    >
      {state === 'loading' && <Skeleton as="span" className="absolute inset-0" />}
      {state === 'missing' ? (
        <ImageOff className="size-5 text-subtle" aria-hidden />
      ) : (
        <Image
          src={`/api/wallet-nft/${address}/${tokenId}/image`}
          unoptimized
          referrerPolicy="no-referrer"
          fill
          className="object-contain"
          alt=""
          onLoad={() => setState('ready')}
          onError={() => setState('missing')}
        />
      )}
    </span>
  );
}

function PreviewLink({
  address,
  tokenId,
}: Pick<WalletNftCollection, 'address'> & { tokenId: string }) {
  const t = useTranslations('home.form.advanced.picker');
  return (
    <SiteLink
      kind="external"
      href={openSeaItemLink(address, tokenId)}
      className="link inline-flex min-h-11 items-center gap-1 type-caption sm:min-h-8"
    >
      {t('previewLink')}
    </SiteLink>
  );
}

type SelectAsset = (asset: Asset) => void;

function CollectionItems({
  owner,
  onSelect,
  collections,
}: {
  owner: string;
  onSelect: SelectAsset;
  collections: readonly WalletNftCollection[];
}) {
  const t = useTranslations('home.form.advanced.picker');
  const { items, isLoading, partial, isError, retry, hasMore, loadMore, isLoadingMore } =
    useWalletNfts(owner);
  return (
    <div className="space-y-3">
      <details className="type-caption text-subtle">
        <summary className="min-h-11 cursor-pointer py-3 sm:min-h-0 sm:py-2">
          {t('collections')}
        </summary>
        <p className="pt-1">{collections.map(({ name }) => name).join(' · ')}</p>
      </details>
      <div role="status" className="type-body-sm text-muted-foreground">
        {isLoading ? (
          t('loading')
        ) : isError || partial ? (
          <div className="flex flex-wrap items-center gap-x-3">
            <span>{isError ? t('error') : t('partial')}</span>
            <Button type="button" variant="link" size="sm" onClick={retry}>
              <RefreshCw aria-hidden />
              {t('retry')}
            </Button>
          </div>
        ) : items.length === 0 ? (
          t('empty')
        ) : null}
      </div>
      {items.length > 0 && (
        <div className="@container/nfts">
          <div className="grid grid-cols-2 gap-3 @min-[24rem]/nfts:grid-cols-3 @min-[36rem]/nfts:grid-cols-4">
            {items.map(({ address, tokenId, name, kind }) => (
              <div
                key={address + tokenId}
                className={kind === 'openSea' ? 'col-span-2 min-w-0' : 'min-w-0'}
              >
                <button
                  type="button"
                  onClick={() => onSelect({ address, tokenId })}
                  className="w-full min-w-0 rounded-edge text-start text-foreground hover:text-primary hover:underline"
                >
                  <Artwork address={address} tokenId={tokenId} kind={kind} />
                  <span className="type-label mt-2 block [overflow-wrap:anywhere]">
                    {name} #{tokenId}
                  </span>
                  <span className="type-hash block text-subtle">{formatAddress(address)}</span>
                </button>
                {kind === 'openSea' && <PreviewLink address={address} tokenId={tokenId} />}
              </div>
            ))}
          </div>
        </div>
      )}
      {hasMore && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isLoadingMore}
          onClick={loadMore}
        >
          {t('more')}
        </Button>
      )}
    </div>
  );
}

function NftEntry({ link, onSelect }: { link?: boolean; onSelect: SelectAsset }) {
  const t = useTranslations('home.form.advanced');
  const validation = useTranslations('toasts.gesture.validation');
  const id = useId();
  const [input, setInput] = useState('');
  const [number, setNumber] = useState('');
  const address = input.trim();
  const tokenId = parseNftTokenId(number);
  const asset = link
    ? parseOpenSeaNft(input, networkConfig.chainId)
    : validNftAddress(address) && tokenId !== null
      ? { address, tokenId: tokenId.toString() }
      : null;
  const invalid = !!input && (link ? !asset : !validNftAddress(address));
  const badId = !!number && tokenId === null;
  return (
    <div className="space-y-3 pt-2">
      <div>
        <Label htmlFor={id}>{link ? t('picker.link') : t('nftContractLabel')}</Label>
        <Input
          id={id}
          className="mt-1.5 font-mono"
          inputMode={link ? 'url' : 'text'}
          autoComplete="off"
          spellCheck={false}
          value={input}
          placeholder={link ? 'https://opensea.io/…' : '0x…'}
          onChange={(e) => setInput(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? id + '-error' : undefined}
        />
        {invalid && (
          <p role="alert" id={id + '-error'} className="type-caption mt-1 text-attention">
            {link
              ? t('picker.invalidLink', { network: networkConfig.chainName })
              : validation('invalidContractAddress')}
          </p>
        )}
      </div>
      {!link && (
        <div>
          <Label htmlFor={id + '-id'}>{t('nftIdLabel')}</Label>
          <Input
            id={id + '-id'}
            className="mt-1.5 tabular-nums"
            inputMode="numeric"
            placeholder={t('nftIdPlaceholder')}
            autoComplete="off"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            aria-invalid={badId}
            aria-describedby={badId ? id + '-id-error' : undefined}
          />
          {badId && (
            <p role="alert" id={id + '-id-error'} className="type-caption mt-1 text-attention">
              {validation('invalidNftId')}
            </p>
          )}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={!asset}
        onClick={() => asset && onSelect(asset)}
      >
        {t('picker.choose')}
      </Button>
    </div>
  );
}

/** All input methods commit the same address and exact decimal ID. Only the
 * Gesture's submission flow validates ownership and requests permission. */
export function NftAttachmentPicker({ form, account, onEdit }: PickerProps) {
  const t = useTranslations('home.form.advanced');
  const { chainId } = networkConfig;
  const collections = useWalletNftCollections();
  const showCollections = collections.length > 0 && !!account;
  const showLink = chainId === 42161 || chainId === 421614;
  const select = ({ address, tokenId }: Asset) => {
    form.setNftDonateAddress(address);
    form.setNftId(tokenId);
  };
  if (!needsNftSelection(form)) {
    const address = form.nftDonateAddress;
    const tokenId = form.nftId;
    const collection = collections.find(
      (entry) => entry.address.toLowerCase() === address.toLowerCase(),
    );
    return (
      <div className="min-w-0 space-y-2">
        <div role="status" className="flex min-w-0 flex-wrap items-center gap-3">
          {collection && (
            <div className={collection.kind === 'openSea' ? 'w-48 max-w-full' : 'w-16 shrink-0'}>
              <Artwork address={collection.address} tokenId={tokenId} kind={collection.kind} />
            </div>
          )}
          <div className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
            <p className="type-label">
              {collection ? collection.name : 'NFT'} #{tokenId}
            </p>
            <p className="type-hash text-muted-foreground">
              {formatAddress(address, { variant: 'full' })}
            </p>
            {collection?.kind === 'openSea' && (
              <PreviewLink address={collection.address} tokenId={tokenId} />
            )}
          </div>
        </div>
        <p className="type-body-sm text-attention">
          {collection?.kind === 'randomWalk'
            ? t('picker.randomWalkTransfer')
            : t('picker.transfer')}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              select({ address: '', tokenId: '' });
              onEdit?.();
            }}
          >
            {t('picker.change')}
          </Button>
          <Button
            type="button"
            variant="quiet"
            size="sm"
            onClick={() => form.setContributionType('')}
          >
            <X aria-hidden />
            {t('picker.remove')}
          </Button>
        </div>
      </div>
    );
  }
  if (!showLink && !showCollections) return <NftEntry onSelect={select} />;
  return (
    <Tabs defaultValue={showCollections ? 'wallet' : 'manual'}>
      <TabsList aria-label={t('attachNft')} className="flex-wrap">
        {showCollections && <TabsTrigger value="wallet">{t('picker.wallet')}</TabsTrigger>}
        {showLink && <TabsTrigger value="link">OpenSea</TabsTrigger>}
        <TabsTrigger value="manual">{t('picker.manual')}</TabsTrigger>
      </TabsList>
      {showCollections && (
        <TabsContent value="wallet">
          <CollectionItems owner={account} onSelect={select} collections={collections} />
        </TabsContent>
      )}
      <TabsContent value="link">
        <NftEntry link onSelect={select} />
      </TabsContent>
      <TabsContent value="manual">
        <NftEntry onSelect={select} />
      </TabsContent>
    </Tabs>
  );
}

/** Keep any transfer visible even if Advanced options is closed. */
export function NftShortcut({ form, onOpen }: { form: AttachmentForm; onOpen: () => void }) {
  const t = useTranslations('home.form.advanced');
  if (form.contributionType === 'Token') return null;
  if (form.contributionType === 'NFT' && !needsNftSelection(form)) {
    return <NftAttachmentPicker form={form} onEdit={onOpen} />;
  }
  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className="px-0"
      onClick={() => {
        form.setContributionType('NFT');
        onOpen();
      }}
    >
      <Paperclip aria-hidden />
      {t('attachNft')}
    </Button>
  );
}
