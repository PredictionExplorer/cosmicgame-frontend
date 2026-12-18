'use client';

import { useTranslations } from 'next-intl';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { AddressChip } from '@/components/ui/address-chip';
import { Amount } from '@/components/ui/amount';
import { Duration } from '@/components/ui/duration';
import { useFormat } from '@/hooks/useFormat';
import {
  ChronoWarriorIcon,
  EnduranceChampionIcon,
  SignatureAllocationIcon,
  FinalCstGestureIcon,
} from '@/lib/conceptIcons';
import { participantHref, roleHref } from '@/lib/cycle-history/summary';
import type { CycleTimeline } from '@/lib/cycle-history/timeline';
import type { CycleRole } from '@/components/winnings/cycleRoles';
import type { SignatureArtState } from '@/components/winnings/useSignatureIndex';
import { formatId, sameAddress } from '@/utils/format';

import { TokenArt } from './Artwork';
import styles from './History.module.css';

export const roleStyle = {
  signature: { Icon: SignatureAllocationIcon, color: 'text-track-signature' },
  chrono: { Icon: ChronoWarriorIcon, color: 'text-track-chrono' },
  endurance: { Icon: EnduranceChampionIcon, color: 'text-track-endurance' },
  finalCst: { Icon: FinalCstGestureIcon, color: 'text-track-stellar-eth' },
};

export function RoleSummary({
  roles,
  cycle,
  model,
  seed,
  artState,
  publicAddress,
}: {
  publicAddress?: string;
  roles: readonly CycleRole[];
  cycle: number;
  model?: CycleTimeline;
  seed: (id: number) => string | number | undefined;
  artState: (id: number) => SignatureArtState;
}) {
  const t = useTranslations('allocation'),
    stats = useTranslations('statistics'),
    format = useFormat();
  return (
    <ul>
      {roles.map((role) => {
        const { Icon, color } = roleStyle[role.id];
        const ids = (role.tokenIds ?? [role.tokenId]).filter((id) => id >= 0);
        const count = model?.counts.get(role.address.toLowerCase()) ?? 0;
        const time =
          role.id === 'chrono'
            ? model?.chrono.duration
            : role.id === 'endurance'
              ? model?.endurance.hold
              : null;
        const gesture =
          model &&
          {
            signature: sameAddress(model.last.BidderAddr, role.address) ? model.last : undefined,
            chrono: model.chrono.gesture,
            endurance: model.endurance.gesture,
            finalCst: model.finalCst,
          }[role.id];
        const title = t(`details.recipientSection.cards.${role.id}.title`);
        return (
          <li className={styles.role} key={role.id} data-testid={`recipient-card-${role.id}`}>
            <div className="flex min-w-0 items-start gap-3">
              <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${color}`} />
              <div className="min-w-0">
                <h3 className="type-title">
                  {ids.length ? (
                    <Link className="link-quiet" href={`/detail/${role.tokenId}`}>
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </h3>
                <Link
                  href={roleHref(cycle, role.id, publicAddress)}
                  className="link-quiet mt-1 inline-flex min-h-8 flex-wrap items-center gap-1.5 type-caption text-muted-foreground"
                  aria-label={t('history.inspect', { role: title })}
                >
                  {time != null ? (
                    <>
                      <Duration seconds={time} maxUnits={3} />
                      {gesture?.BidPosition != null && <span aria-hidden>·</span>}
                    </>
                  ) : null}
                  {gesture?.BidPosition != null ? (
                    <span>{t('history.gesture', { n: format.count(gesture.BidPosition) })}</span>
                  ) : time == null ? (
                    t('history.explore')
                  ) : null}
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </div>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <AddressChip address={role.address} wrapLabel variant="plain" />
              <Link
                href={participantHref(role.address, cycle)}
                className="link-quiet inline-flex min-h-8 items-center gap-1 type-caption text-muted-foreground"
              >
                {model ? stats('hub.figures.gestures', { count }) : t('history.activity')}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </Link>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 type-body-sm sm:flex-col">
              {role.eth != null && role.eth > 0 ? (
                <Amount className="font-medium" value={role.eth} unit="ETH" />
              ) : null}
              {role.cst != null && role.cst > 0 ? <Amount value={role.cst} unit="CST" /> : null}
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {ids.length > 0 ? (
                <Link
                  href={`/detail/${role.tokenId}`}
                  className="grid min-h-11 w-18 shrink-0 grid-cols-1 items-center sm:w-20"
                >
                  <span className="sr-only">{title + ' ' + formatId(role.tokenId)}</span>
                  <TokenArt
                    showStatus="below"
                    id={role.tokenId}
                    seed={seed(role.tokenId)}
                    loading={artState(role.tokenId) === 'loading'}
                  />
                </Link>
              ) : null}
              <div className="flex flex-wrap gap-x-2 type-mono text-subtle">
                {ids.map((id) =>
                  ids.length > 1 ? (
                    <Link href={`/detail/${id}`} key={id} className="link-quiet">
                      {formatId(id)}
                    </Link>
                  ) : (
                    <span key={id}>{formatId(id)}</span>
                  ),
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
