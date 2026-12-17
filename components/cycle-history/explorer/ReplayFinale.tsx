import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { signatureMedia, signatureSources } from '@/components/nft/signatureMedia';
import { AddressChip } from '@/components/ui/address-chip';
import { Amount } from '@/components/ui/amount';
import { PendingPlate } from '@/components/ui/art-frame';
import { SignatureReveal } from '@/components/winnings/SignatureReveal';
import { participantAddress } from '@/components/winnings/participantAddress';
import { useSignatureIndex } from '@/components/winnings/useSignatureIndex';
import { Link } from '@/i18n/navigation';
import { participantHref } from '@/lib/cycle-history/summary';
import type { RoundInfo } from '@/services/api/types';
import { formatId, isZeroAddress } from '@/utils/format';

import styles from '../History.module.css';

/** At finalization the actual imprints replace the data graphic. Each
 * Signature has its own recorded seed, including the multi-imprint cycles. */
export function ReplayFinale({ cycle, wallet }: { cycle: RoundInfo; wallet: string | null }) {
  const lookup = participantAddress(wallet);
  const resultsHref =
    '/my-results?cycle=' +
    cycle.RoundNum +
    (lookup && !isZeroAddress(lookup) ? '&address=' + lookup : '');
  const t = useTranslations('allocation');
  const nav = useTranslations('nav');
  const detail = useTranslations('detail');
  const ids = (cycle.NftTokenIds?.length ? cycle.NftTokenIds : [cycle.TokenId]).filter(
    (id) => Number.isSafeInteger(id) && id >= 0,
  );
  const index = useSignatureIndex({ enabled: ids.length > 1 || cycle.TokenSeed == null });
  return (
    <div className="my-5 flex min-h-64 flex-col items-center justify-center gap-5 md:flex-row md:justify-between md:gap-8">
      <div className="min-w-0 shrink-0 md:max-w-[40%]">
        <h3 className="type-heading-3" aria-live="polite">
          {t('finalized.result.title', { cycle: cycle.RoundNum })}
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <AddressChip
            address={cycle.WinnerAddr}
            variant="plain"
            href={participantHref(cycle.WinnerAddr, cycle.RoundNum)}
          />
          <span className="inline-flex flex-wrap gap-3 type-label">
            <Amount value={cycle.AmountEth} unit="ETH" />
            <Amount value={cycle.CSTAmountEth} unit="CST" />
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 type-label">
          <Link href={resultsHref} prefetch={false} className={styles.stageLink}>
            {nav('routes.myResults.label')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
          <a
            href="#cycle-collection"
            className="link-quiet inline-flex min-h-11 items-center gap-1"
          >
            {t('history.collection')}
            <ArrowDown aria-hidden className="size-4" />
          </a>
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-wrap justify-center gap-2 sm:gap-4 md:justify-end">
        {ids.map((id) => {
          const seed = (id === cycle.TokenId ? cycle.TokenSeed : undefined) ?? index.get(id)?.seed;
          return (
            <li key={id} className="min-w-0 max-w-xs flex-1 basis-[4rem]">
              <Link href={'/detail/' + id} prefetch={false} className="link-quiet block">
                {seed == null && index.state === 'loading' ? (
                  <PendingPlate busy density="compact" />
                ) : (
                  <SignatureReveal
                    reveal
                    sources={signatureSources(signatureMedia(seed))}
                    alt=""
                    sizes="(max-width: 740px) 45vw, 20rem"
                    unavailableLabel={detail('image.artworkUnavailable')}
                    density="compact"
                  />
                )}
                <span className="mt-2 flex items-center justify-center gap-1 type-hash">
                  {formatId(id)}
                  <ArrowUpRight aria-hidden className="hidden size-3.5 sm:block" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
