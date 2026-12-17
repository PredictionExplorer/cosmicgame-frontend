import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { TOUCH_TARGET_TEXT_LINK_CLASS } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

/** The cycle is explicit even when the live clock has already advanced. */
export function CycleResultsLink({ cycle, className }: { cycle: number; className?: string }) {
  const t = useTranslations('nav');
  return (
    <Link
      href={`/my-results?cycle=${cycle}`}
      prefetch={false}
      className={cn(
        'link-quiet inline-flex items-center gap-1.5 text-sm font-medium text-primary',
        TOUCH_TARGET_TEXT_LINK_CLASS,
        className,
      )}
    >
      {t('routes.myResults.forCycle', { cycle })}
      <ArrowRight aria-hidden className="size-3.5 shrink-0" />
    </Link>
  );
}
