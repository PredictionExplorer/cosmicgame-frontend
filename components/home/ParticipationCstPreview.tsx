import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { ExplainedTerm } from '@/components/ui/explain-popover';
import { Link } from '@/i18n/navigation';
import { TOUCH_TARGET_TEXT_LINK_CLASS } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

interface ParticipationCstPreviewProps {
  previewLabel: string;
  isCstGesture: boolean;
  creditsLastSigner: boolean;
  children: ReactNode;
}

/** Keep the condition with the preview, above the separate cost paid by the sender. */
export function ParticipationCstPreview({
  previewLabel,
  isCstGesture,
  creditsLastSigner,
  children,
}: ParticipationCstPreviewProps) {
  const t = useTranslations('home');
  const definition = isCstGesture
    ? creditsLastSigner
      ? t('form.reward.economicsDescriptionV3')
      : t('form.reward.economicsDescription')
    : creditsLastSigner
      ? t('form.reward.previewDescriptionV3')
      : t('form.reward.previewDescription');

  return (
    <div
      data-testid="panel-cst-metric-reward"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 py-2.5"
    >
      <dt className="type-label min-w-0 text-subtle">
        <ExplainedTerm definition={definition}>
          {isCstGesture && !creditsLastSigner ? t('form.reward.rewardLabel') : previewLabel}
        </ExplainedTerm>
      </dt>
      <dd className="type-figure-sm text-end text-foreground">{children}</dd>
      {creditsLastSigner && (
        <dd
          data-testid="panel-cst-goes-to-outbid"
          className="type-caption col-span-2 min-w-0 text-muted-foreground [overflow-wrap:anywhere]"
        >
          {t('form.reward.goesToOutbid')}{' '}
          <Link
            href="/faq#participation-cst-at-finalization"
            className={cn('link', TOUCH_TARGET_TEXT_LINK_CLASS)}
          >
            {t('form.reward.previewHelp')}
          </Link>
        </dd>
      )}
    </div>
  );
}
