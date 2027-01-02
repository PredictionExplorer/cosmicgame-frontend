'use client';

import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import type { LandingContent } from '@/content/landing';

import { getSiteRoute, resolveRouteHref } from '@/config/siteNav';
import {
  ChronoWarriorIcon,
  EnduranceChampionIcon,
  FinalCstGestureIcon,
  SignatureAllocationIcon,
  StellarSelectionIcon,
} from '@/lib/conceptIcons';
import { APP_ORIGIN, localizeCrossHostHref } from '@/lib/hostRouting';
import {
  HALL_SIZE,
  METRICS,
  rankRecipients,
  type Metric,
  type Recipient,
  type RecipientReport,
} from '@/lib/landing/recipients';
import { formatId } from '@/utils/format/ids';
import { formatCount } from '@/utils/format/numbers';
import { SiteLink } from '@/components/layout/SiteLink';
import { ArtFrame } from '@/components/ui/art-frame';
import { PhrasedText } from '@/components/ui/phrased-text';
import { tabsListVariants, tabsTriggerVariants } from '@/components/ui/tabs-variants';

import { PORTRAITS } from './featured-art';
import { AllocationValue, RecipientHighlight, RecipientLink } from './Recipient';
import { SectionLink } from './SectionLink';
import { LandingSection } from './SectionHeading';
import { useSignatureLabel } from './signatureLabel';
import { showcaseSources } from './showcase-art';
import { useLandingShowcaseTokens } from './useLandingShowcaseTokens';
import styles from './Recipients.module.css';

const ROLES = [
  ['signature', SignatureAllocationIcon],
  ['chrono', ChronoWarriorIcon],
  ['endurance', EnduranceChampionIcon],
  ['finalCst', FinalCstGestureIcon],
] as const;

/** Only show an NFT this wallet actually received. The collection's current owner can differ. */
function Portrait({ recipient }: { recipient: Recipient }) {
  const locale = useLocale();
  const label = useSignatureLabel();
  const t = useTranslations('landing.artwork');
  const { tokens } = useLandingShowcaseTokens();
  const ids = new Set(recipient.history.flatMap((credit) => credit.tokens));
  const id = PORTRAITS.find((token) => ids.has(token));
  const recent = tokens.find(
    (token) =>
      token.Seed &&
      ids.has(token.TokenId) &&
      recipient.history.some(
        (credit) => credit.cycle === token.RoundNum && credit.tokens.includes(token.TokenId),
      ),
  );
  const tokenId = id ?? recent?.TokenId;
  if (tokenId == null) return null;
  const sources =
    id != null
      ? [
          [
            {
              src: `/images/landing/signature-${id}.webp`,
              width: id === 52 || id === 67 ? 1280 : 640,
            },
          ],
        ]
      : showcaseSources({ TokenId: tokenId, Seed: String(recent!.Seed) });
  return (
    <SiteLink
      href={localizeCrossHostHref(`${APP_ORIGIN}/detail/${tokenId}`, locale)}
      kind="crossHost"
      className="group block rounded-edge"
      aria-label={label.text({ TokenId: tokenId })}
    >
      <ArtFrame
        sources={sources}
        sizes="(min-width: 80rem) 26rem, (min-width: 56rem) 31vw, 100vw"
        alt={label.text({ TokenId: tokenId })}
        unavailableLabel={t('unavailable')}
        className="w-full group-hover:after:shadow-[var(--art-edge-active)]"
      />
      <div className="type-caption mt-2 flex items-center justify-between gap-2 text-subtle group-hover:text-foreground">
        <span>{label.title({ TokenId: tokenId })}</span>
        <ArrowRight className="size-3.5" aria-hidden />
      </div>
    </SiteLink>
  );
}

function Titles({ recipient }: { recipient: Recipient }) {
  const t = useTranslations('landing.hall');
  const locale = useLocale();
  const titles = ROLES.flatMap(([id, Icon]) => {
    const count = recipient.history.filter((entry) => entry.roles.includes(id)).length;
    return count ? [{ id, Icon, count }] : [];
  });
  const selections = recipient.history.reduce((n, credit) => n + credit.selections, 0);
  return (
    <div className={styles.achievements}>
      <p className="type-title">
        <RecipientHighlight recipient={recipient} />
      </p>
      <ul className={`type-label ${styles.titles}`}>
        {titles.map(({ id, Icon, count }) => (
          <li key={id} data-role={id}>
            <Icon aria-hidden />
            {t(id)}
            <span className="font-medium tabular-nums text-foreground">
              ×{formatCount(count, locale)}
            </span>
          </li>
        ))}
        {selections > 0 && (
          <li data-role="stellar">
            <StellarSelectionIcon aria-hidden />
            {t('stellar')}
            <span className="font-medium tabular-nums text-foreground">
              ×{formatCount(selections, locale)}
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}

function CycleBreakdown({ recipient }: { recipient: Recipient }) {
  const locale = useLocale();
  const t = useTranslations('landing.hall');
  const c = useTranslations('common.signature');
  return (
    <details className={styles.breakdown}>
      <summary className="type-body-sm">
        {t('breakdown')}
        <ChevronDown aria-hidden className="size-4" />
      </summary>
      {recipient.history.map(({ cycle, eth, cst, tokens, roles, selections }) => (
        <div key={cycle} className={styles.cycle}>
          <SiteLink
            href={localizeCrossHostHref(
              `${APP_ORIGIN}/allocation/${cycle}?wallet=${recipient.address}`,
              locale,
            )}
            kind="crossHost"
            className="link-quiet type-label inline-flex min-h-11 items-center gap-2 text-primary"
          >
            {c('cycle', { n: cycle })}
            <ArrowRight aria-hidden className="size-3.5" />
          </SiteLink>
          <div className="type-body-sm flex flex-wrap gap-x-4 gap-y-1">
            {METRICS.map((metric) => (
              <AllocationValue
                key={metric}
                metric={metric}
                totals={{ eth: BigInt(eth), cst: BigInt(cst), nfts: tokens.length }}
              />
            ))}
          </div>
          {roles.length || selections ? (
            <p className="type-caption mt-2 text-muted-foreground">
              {[
                ...roles.map((id) => t(id)),
                ...(selections ? [`${t('stellar')} ×${formatCount(selections, locale)}`] : []),
              ].join(' · ')}
            </p>
          ) : null}
          {tokens.length ? (
            <div className="mt-1 flex flex-wrap gap-x-3">
              {tokens.map((id) => (
                <SiteLink
                  key={id}
                  kind="crossHost"
                  href={localizeCrossHostHref(`${APP_ORIGIN}/detail/${id}`, locale)}
                  className="link-quiet type-mono inline-flex min-h-11 items-center text-subtle hover:text-primary"
                >
                  {formatId(id)}
                </SiteLink>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </details>
  );
}

function Profile({
  recipient,
  metric,
  rank,
}: {
  recipient: Recipient;
  metric: Metric;
  rank: number;
}) {
  const t = useTranslations('landing.hall');
  return (
    <li className={styles.profile}>
      <div className={styles.identity}>
        <h3>
          <RecipientLink address={recipient.address} />
        </h3>
        <span className="type-label tabular-nums text-subtle">
          <span aria-hidden>#{String(rank).padStart(2, '0')}</span>
          <span className="sr-only">{t('rank', { rank })}</span>
        </span>
      </div>
      <Portrait recipient={recipient} />
      <div className={styles.total}>
        <AllocationValue
          totals={recipient}
          metric={metric}
          className="type-figure-lg"
          unitClassName="type-heading-2"
        />
        <div className="type-body-md mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {METRICS.filter((key) => key !== metric).map((key) => (
            <AllocationValue key={key} totals={recipient} metric={key} />
          ))}
        </div>
      </div>
      <Titles recipient={recipient} />
      <CycleBreakdown recipient={recipient} />
    </li>
  );
}

export function HallOfFame({
  hall,
  report,
}: {
  hall: LandingContent['hall'];
  report: RecipientReport;
}) {
  const t = useTranslations('landing.hall');
  const locale = useLocale();
  const [metric, setMetric] = useState<Metric>('eth');
  const leaders = rankRecipients(report.recipients, metric).slice(0, HALL_SIZE);
  const all = resolveRouteHref(getSiteRoute('allocationRecipients'), 'landing', locale);
  return (
    <LandingSection id="hall" labelledBy="landing-hall-heading" className={styles.hall}>
      <div className={styles.heading}>
        <div>
          <p className="type-eyebrow text-subtle">
            Arbitrum One · {t('range', { cycle: report.through })}
          </p>
          <h2 id="landing-hall-heading" className="type-display-md mt-3">
            <PhrasedText>{hall.heading}</PhrasedText>
          </h2>
        </div>
        {/* Native radios share the site's segmented styling without shipping
            the app's scrolling rail or tab runtime on the public home. */}
        <div className={styles.sort}>
          <span id="hall-sort" className="type-label text-subtle">
            {t('sort')}
          </span>
          <div className={tabsListVariants()} role="radiogroup" aria-labelledby="hall-sort">
            {METRICS.map((key) => (
              <label
                key={key}
                className={`${tabsTriggerVariants()} focus-ring-within cursor-pointer`}
                data-state={metric === key ? 'active' : 'inactive'}
              >
                <input
                  type="radio"
                  name="hall-sort"
                  value={key}
                  className="sr-only"
                  checked={key === metric}
                  onChange={() => setMetric(key)}
                />
                {key === 'nfts' ? t('nfts') : key.toUpperCase()}
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.invitation}>
        <p className="type-body-md text-muted-foreground">{hall.introduction}</p>
        <SectionLink
          section="cycle"
          className="link-quiet type-label inline-flex min-h-11 items-center gap-2 text-primary"
        >
          {hall.cycleLink} <ArrowRight aria-hidden className="size-4" />
        </SectionLink>
      </div>
      <ol className={styles.profiles} key={metric}>
        {leaders.map((recipient) => (
          <Profile
            key={recipient.address}
            recipient={recipient}
            metric={metric}
            rank={1 + leaders.findIndex((r) => r[metric] === recipient[metric])}
          />
        ))}
      </ol>
      <div className={styles.notes}>
        <div>
          <p className="type-body-md text-muted-foreground">{hall.description}</p>
          <p className="type-body-sm mt-3 text-subtle">{hall.note}</p>
        </div>
        <SiteLink
          href={all.href}
          kind={all.kind}
          className="link-quiet inline-flex min-h-11 shrink-0 items-center gap-2 text-primary"
        >
          {t('viewAll')} <ArrowRight aria-hidden className="size-4" />
        </SiteLink>
      </div>
    </LandingSection>
  );
}
