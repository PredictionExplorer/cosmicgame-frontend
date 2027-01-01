'use client';

import { useLocale } from 'next-intl';

import { protocolFacts } from '@/content/protocol-facts';

import { PageHeaderFigures } from '@/components/layout/PageHeader';
import { AddressChip } from '@/components/ui/address-chip';
import { Amount } from '@/components/ui/amount';
import { DateTime } from '@/components/ui/date-time';
import { Skeleton } from '@/components/ui/skeleton';
import { useCharityWithdrawals } from '@/hooks/useApiQuery';
import { formatCount, sameAddress } from '@/utils/format';

import { transferOverview } from './transferOverview';

interface TransferFiguresProps {
  initial: ReturnType<typeof transferOverview>;
  labels: {
    forwarded: string;
    scope: string;
    totalEth: string;
    records: string;
    latest: string;
    beneficiary: string;
    beneficiaryInfo: string;
    none: string;
  };
}

/** The header follows the ledger's seeded query, including after a new transfer. */
export function TransferFigures({ initial, labels }: TransferFiguresProps) {
  const locale = useLocale();
  const { data, isLoading } = useCharityWithdrawals();
  const overview = data ? transferOverview(data) : initial;
  const pending = isLoading ? <Skeleton className="h-6 w-20" /> : null;
  const none = <span className="text-muted-foreground">{labels.none}</span>;
  const { name, address } = protocolFacts.publicGoodsBeneficiary;
  const recipient = overview?.beneficiary;
  const guild = overview?.guild;
  const allGuild = guild && guild.count === overview.count;

  return (
    <PageHeaderFigures
      placement="header"
      figures={[
        {
          id: 'totalEth',
          label: allGuild ? labels.forwarded : labels.totalEth,
          info: allGuild ? labels.scope : undefined,
          value: overview ? (
            <Amount value={allGuild ? guild.totalWei : overview.totalEth} unit="ETH" />
          ) : (
            pending
          ),
          caption:
            guild && !allGuild ? (
              <>
                {labels.forwarded} <Amount value={guild.totalWei} unit="ETH" />
              </>
            ) : undefined,
        },
        {
          id: 'records',
          label: labels.records,
          value: overview ? formatCount(overview.count, locale) : pending,
        },
        {
          id: 'latest',
          label: labels.latest,
          value: !overview ? (
            pending
          ) : overview.latest ? (
            <DateTime timestamp={overview.latest} year="always" />
          ) : (
            none
          ),
          size: 'md',
          date: true,
        },
        {
          id: 'beneficiary',
          label: labels.beneficiary,
          info: labels.beneficiaryInfo,
          value: !overview ? (
            pending
          ) : recipient ? (
            <AddressChip
              address={recipient}
              variant="plain"
              showCopy={false}
              label={sameAddress(recipient, address) ? name : undefined}
              className="type-figure-md"
            />
          ) : (
            none
          ),
          size: 'md',
        },
      ]}
    />
  );
}
