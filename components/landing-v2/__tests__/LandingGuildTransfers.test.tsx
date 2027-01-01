import { render, screen } from '@testing-library/react';

import { protocolFacts } from '@/content/protocol-facts';

import { APP_ORIGIN } from '@/lib/hostRouting';
import { VAULT_TRANSFERS_PATH } from '@/services/api/vaultTransfers';

import { LandingGuildTransfers } from '../LandingGuildTransfers';

const transfer = {
  Tx: { TxHash: '0xabc', TimeStamp: 1_798_773_988, EvtLogId: 17 },
  DestinationAddr: protocolFacts.publicGoodsBeneficiary.address.toLowerCase(),
  Amount: '6289380583046606926',
  AmountEth: 6.289380583046607,
};

describe('landing Public Goods total', () => {
  const original = global.fetch;
  const request = jest.fn();

  beforeEach(() => {
    global.fetch = request.mockReset();
  });

  afterEach(() => {
    global.fetch = original;
  });

  it('links an exact, destination-specific total to its app ledger', async () => {
    request.mockResolvedValue({
      ok: true,
      json: async () => ({
        CharityWithdrawals: [
          transfer,
          { ...transfer, DestinationAddr: protocolFacts.contractAddresses.publicGoodsVault },
          { ...transfer, Tx: { ...transfer.Tx, EvtLogId: 18 }, Amount: '1000000000000000001' },
        ],
      }),
    });
    const { container } = render(<LandingGuildTransfers />);
    expect(container.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
    expect(await screen.findByText('2 transfers')).toBeInTheDocument();
    expect(request.mock.calls[0]?.[0]).toMatch(VAULT_TRANSFERS_PATH);
    expect(container.querySelector('data')).toHaveAttribute('value', '7.289380583046606927');
    expect(container.querySelector('time')).toHaveTextContent('Jan 1, 2027');
    expect(screen.getByRole('link', { name: 'View transfers' })).toHaveAttribute(
      'href',
      APP_ORIGIN + '/public-goods-retrievals',
    );
  });

  it('distinguishes an empty ledger from an unavailable history', async () => {
    request.mockResolvedValue({ ok: true, json: async () => ({ CharityWithdrawals: [] }) });
    const { container } = render(<LandingGuildTransfers />);
    expect(await screen.findByText('0 transfers')).toBeInTheDocument();
    expect(container.querySelector('data')).toHaveTextContent('0 ETH');
    expect(container.querySelector('time')).toBeNull();
  });

  it.each([{ ok: false }, { ok: true, json: async () => ({}) }])(
    'keeps the history link without showing a false zero on a failed read (%o)',
    async (response) => {
      request.mockResolvedValue(response);
      const { container } = render(<LandingGuildTransfers />);
      expect(await screen.findByText('Transfer total unavailable')).toBeInTheDocument();
      expect(container.querySelector('data')).toBeNull();
      expect(screen.getByRole('link', { name: 'View transfers' })).toBeInTheDocument();
    },
  );
});
