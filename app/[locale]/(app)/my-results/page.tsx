import type { Metadata, ResolvingMetadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { createPageMetadata } from '@/utils/seo';
import { PageMessages } from '@/components/i18n/PageMessages';
import { WalletResultsPage } from '@/components/cycle-history/results/WalletResultsPage';

import { PublicDataQuerySeed } from '../PublicDataQuerySeed';

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ address?: string | string[]; cycle?: string | string[] }>;
}

export async function generateMetadata(
  { params }: PageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return createPageMetadata(
    parent,
    t('myResults.title'),
    t('myResults.description'),
    undefined,
    '/my-results',
    { index: false, locale },
  );
}

export default async function Page({ params, searchParams }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { cycle, address } = await searchParams;
  return (
    <PageMessages namespaces={['allocation', 'detail', 'myPages', 'tables']}>
      <PublicDataQuerySeed route="allocation">
        <WalletResultsPage
          key={Array.isArray(address) ? '' : address}
          cycleParam={Array.isArray(cycle) ? '' : cycle}
          addressParam={Array.isArray(address) ? '' : address}
        />
      </PublicDataQuerySeed>
    </PageMessages>
  );
}
