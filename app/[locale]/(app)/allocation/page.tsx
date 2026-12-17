import type { Metadata, ResolvingMetadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Wallet } from 'lucide-react';

import { createPageMetadata } from '@/utils/seo';
import { PageMessages } from '@/components/i18n/PageMessages';
import { Link } from '@/i18n/navigation';
import { buttonVariants } from '@/components/ui/button';

import { PublicDataQuerySeed } from '../PublicDataQuerySeed';
import { PublicDataRouteSeoSummary } from '../PublicDataRouteSeoSummary';

import AllocationRecipientsPage, { AllocationScopeNote } from './AllocationRecipientsPage';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata(
  { params }: PageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return createPageMetadata(
    parent,
    t('allocations.title'),
    t('allocations.description'),
    undefined,
    '/allocation',
    { locale },
  );
}

export const revalidate = 300;

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'allocation' });
  const nav = await getTranslations({ locale, namespace: 'nav' });

  return (
    <PageMessages
      namespaces={['allocation', 'contracts', 'tables', 'statistics', 'myPages', 'detail']}
    >
      <PublicDataQuerySeed route="allocation">
        <AllocationRecipientsPage
          seoSummary={
            <PublicDataRouteSeoSummary
              route="allocation"
              note={<AllocationScopeNote />}
              overviewLabel={t('history.overview')}
              actions={
                <Link href="/my-results" className={buttonVariants({ variant: 'default' })}>
                  <Wallet aria-hidden />
                  {nav('routes.myResults.label')}
                </Link>
              }
            />
          }
        />
      </PublicDataQuerySeed>
    </PageMessages>
  );
}
